import logging
import socket
import ssl
import threading
import time
import uuid
from collections import defaultdict, deque
from typing import Any, Deque, Dict, List, Optional
from urllib.parse import unquote, urlparse

from app.core.config import settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)

_SLIDING_WINDOW_LUA = """
local key = KEYS[1]
local now_ms = tonumber(ARGV[1])
local window_ms = tonumber(ARGV[2])
local max_req = tonumber(ARGV[3])
local member = ARGV[4]
local cutoff = now_ms - window_ms
redis.call('ZREMRANGEBYSCORE', key, '-inf', cutoff)
local count = redis.call('ZCARD', key)
if count >= max_req then
  return 0
end
redis.call('ZADD', key, now_ms, member)
redis.call('PEXPIRE', key, window_ms)
return 1
""".strip()


class RedisUnavailableError(RuntimeError):
    """Raised when Redis cannot be reached or returns an invalid protocol reply."""


class RespRedisClient:
    """Zero-dependency thread-safe RESP2 TCP/TLS client for atomic Redis Lua commands."""

    def __init__(self, url: str, timeout: float = 0.5) -> None:
        self.url = url
        self.timeout = timeout
        self._lock = threading.Lock()
        self._sock: Optional[socket.socket] = None
        self._buf = bytearray()

        parsed = urlparse(url)
        if parsed.scheme not in ("redis", "rediss") or not parsed.hostname:
            raise ValueError(f"Unsupported REDIS_URL scheme or missing host: {url!r}")
        self.host = parsed.hostname
        self.port = parsed.port or 6379
        self.use_tls = parsed.scheme == "rediss"
        self.username = unquote(parsed.username) if parsed.username else None
        self.password = unquote(parsed.password) if parsed.password else None
        db_str = (parsed.path or "/0").lstrip("/") or "0"
        self.db = int(db_str)

    def _close_locked(self) -> None:
        if self._sock is not None:
            try:
                self._sock.close()
            except OSError:
                pass
            self._sock = None
        self._buf.clear()

    def _connect_locked(self) -> socket.socket:
        raw_sock = socket.create_connection((self.host, self.port), timeout=self.timeout)
        raw_sock.settimeout(self.timeout)
        if self.use_tls:
            ctx = ssl.create_default_context()
            raw_sock = ctx.wrap_socket(raw_sock, server_hostname=self.host)
        self._sock = raw_sock
        self._buf.clear()
        if self.password is not None:
            if self.username:
                self._send_command_locked("AUTH", self.username, self.password)
            else:
                self._send_command_locked("AUTH", self.password)
        if self.db != 0:
            self._send_command_locked("SELECT", str(self.db))
        return raw_sock

    def _readline_locked(self) -> bytes:
        assert self._sock is not None
        while True:
            idx = self._buf.find(b"\r\n")
            if idx != -1:
                line = bytes(self._buf[:idx])
                del self._buf[: idx + 2]
                return line
            chunk = self._sock.recv(4096)
            if not chunk:
                raise RedisUnavailableError("Redis connection closed cleanly by peer")
            self._buf.extend(chunk)

    def _readexact_locked(self, n: int) -> bytes:
        assert self._sock is not None
        while len(self._buf) < n:
            chunk = self._sock.recv(4096)
            if not chunk:
                raise RedisUnavailableError("Redis connection terminated mid-bulk-reply")
            self._buf.extend(chunk)
        data = bytes(self._buf[:n])
        del self._buf[:n]
        return data

    def _read_reply_locked(self) -> Any:
        line = self._readline_locked()
        if not line:
            raise RedisUnavailableError("Empty RESP reply from Redis")
        prefix = line[:1]
        body = line[1:]
        if prefix == b"+":
            return body.decode("utf-8", errors="replace")
        if prefix == b"-":
            raise RedisUnavailableError(body.decode("utf-8", errors="replace"))
        if prefix == b":":
            return int(body)
        if prefix == b"$":
            length = int(body)
            if length == -1:
                return None
            payload = self._readexact_locked(length)
            crlf = self._readexact_locked(2)
            if crlf != b"\r\n":
                raise RedisUnavailableError("Malformed RESP bulk string terminator")
            return payload.decode("utf-8", errors="replace")
        if prefix == b"*":
            count = int(body)
            if count == -1:
                return None
            return [self._read_reply_locked() for _ in range(count)]
        raise RedisUnavailableError(f"Unsupported RESP reply prefix: {prefix!r}")

    def _send_command_locked(self, *args: str) -> Any:
        assert self._sock is not None
        parts: List[bytes] = [f"*{len(args)}\r\n".encode("ascii")]
        for arg in args:
            encoded = str(arg).encode("utf-8")
            parts.append(f"${len(encoded)}\r\n".encode("ascii") + encoded + b"\r\n")
        self._sock.sendall(b"".join(parts))
        return self._read_reply_locked()

    def eval_sliding_window(
        self, key: str, now_ms: int, window_ms: int, max_requests: int, member: str
    ) -> int:
        with self._lock:
            for attempt in range(2):
                try:
                    if self._sock is None:
                        self._connect_locked()
                    res = self._send_command_locked(
                        "EVAL",
                        _SLIDING_WINDOW_LUA,
                        "1",
                        key,
                        str(now_ms),
                        str(window_ms),
                        str(max_requests),
                        member,
                    )
                    return int(res)
                except (OSError, TimeoutError, ValueError, RedisUnavailableError) as exc:
                    self._close_locked()
                    if attempt == 1:
                        raise RedisUnavailableError(f"Redis rate-limit check failed: {exc}") from exc
        raise RedisUnavailableError("Unreachable")

    def close(self) -> None:
        with self._lock:
            self._close_locked()


class InMemoryRateLimitBackend:
    """Process-local thread-safe sliding-window rate limiter backend."""

    def __init__(self, max_requests: int, window_seconds: int, max_buckets: int = 10000):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.max_buckets = max_buckets
        self._lock = threading.Lock()
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def _prune(self, cutoff: float) -> None:
        stale_keys = [k for k, b in self._hits.items() if not b or b[-1] < cutoff]
        for k in stale_keys:
            del self._hits[k]

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            if len(self._hits) > self.max_buckets:
                self._prune(cutoff)
            bucket = self._hits[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                return False
            bucket.append(now)
            return True

    def clear(self) -> None:
        with self._lock:
            self._hits.clear()


class SlidingWindowRateLimiter:
    """Shared rate-limiting abstraction supporting in-memory local and Redis atomic backends."""

    def __init__(
        self,
        max_requests: int = 60,
        window_seconds: int = 60,
        max_buckets: int = 10000,
        name: str = "default",
        redis_url: Optional[str] = None,
        backend: Optional[str] = None,
        fail_open: Optional[bool] = None,
        redis_timeout: Optional[float] = None,
    ):
        self.name = name
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.max_buckets = max_buckets
        self._explicit_redis_url = redis_url
        self._explicit_backend = backend
        self._explicit_fail_open = fail_open
        self._explicit_timeout = redis_timeout
        self._memory = InMemoryRateLimitBackend(
            max_requests=max_requests,
            window_seconds=window_seconds,
            max_buckets=max_buckets,
        )
        self._redis_clients: Dict[str, RespRedisClient] = {}
        self._client_lock = threading.Lock()

    @property
    def _hits(self) -> Dict[str, Deque[float]]:
        return self._memory._hits

    def _prune(self, cutoff: float) -> None:
        self._memory._prune(cutoff)

    def _resolve_redis_url(self) -> Optional[str]:
        mode = (self._explicit_backend or settings.RATE_LIMIT_BACKEND or "auto").lower()
        if mode == "memory":
            return None
        url = self._explicit_redis_url if self._explicit_redis_url is not None else settings.REDIS_URL
        if mode == "redis":
            return url or ""
        return url

    def _get_redis_client(self, url: str) -> RespRedisClient:
        timeout = (
            self._explicit_timeout
            if self._explicit_timeout is not None
            else settings.RATE_LIMIT_REDIS_TIMEOUT
        )
        with self._client_lock:
            client = self._redis_clients.get(url)
            if client is None or client.timeout != timeout:
                client = RespRedisClient(url=url, timeout=timeout)
                self._redis_clients[url] = client
            return client

    def check(self, key: str) -> None:
        redis_url = self._resolve_redis_url()
        fail_open = (
            self._explicit_fail_open
            if self._explicit_fail_open is not None
            else settings.RATE_LIMIT_FAIL_OPEN
        )

        if redis_url is not None:
            if not redis_url:
                # RATE_LIMIT_BACKEND=redis without REDIS_URL configured
                if not fail_open:
                    raise AppError(
                        "Rate limiting service is misconfigured (REDIS_URL missing).",
                        status_code=503,
                    )
                logger.warning(
                    "RATE_LIMIT_BACKEND=redis without REDIS_URL; falling back to local memory for %s",
                    self.name,
                )
            else:
                try:
                    client = self._get_redis_client(redis_url)
                    now_ms = int(time.time() * 1000)
                    window_ms = max(1, int(self.window_seconds * 1000))
                    namespaced_key = f"formflow:rl:{self.name}:{key}"
                    member = f"{now_ms}:{uuid.uuid4().hex}"
                    allowed = client.eval_sliding_window(
                        key=namespaced_key,
                        now_ms=now_ms,
                        window_ms=window_ms,
                        max_requests=self.max_requests,
                        member=member,
                    )
                    if not allowed:
                        raise AppError(
                            "Too many requests. Please wait a moment and try again.",
                            status_code=429,
                        )
                    return
                except AppError:
                    raise
                except Exception as exc:
                    logger.warning(
                        "Redis rate limiter unavailable (%s); fail_open=%s: %s",
                        self.name,
                        fail_open,
                        exc,
                    )
                    if not fail_open:
                        raise AppError(
                            "Rate limiting service temporarily unavailable.",
                            status_code=503,
                        ) from exc

        if not self._memory.allow(key):
            raise AppError(
                "Too many requests. Please wait a moment and try again.",
                status_code=429,
            )

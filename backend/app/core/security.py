import base64
import hashlib
import hmac
import ipaddress
import os
import socket
from pathlib import Path
from typing import Any, Set
from urllib.parse import urlparse

from fastapi import Request
from app.core.config import settings
from app.core.exceptions import AppError
from app.core.rate_limit import SlidingWindowRateLimiter

ALLOWED_UPLOAD_EXTENSIONS: Set[str] = {
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".txt",
    ".csv",
    ".doc",
    ".docx",
}

ALLOWED_UPLOAD_MIME_PREFIXES = (
    "image/",
    "text/plain",
    "text/csv",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
)


public_submit_limiter = SlidingWindowRateLimiter(
    max_requests=30, window_seconds=60, name="public_submit"
)
public_upload_limiter = SlidingWindowRateLimiter(
    max_requests=20, window_seconds=60, name="public_upload"
)
auth_otp_limiter = SlidingWindowRateLimiter(
    max_requests=5, window_seconds=60, name="auth_otp"
)
auth_login_limiter = SlidingWindowRateLimiter(
    max_requests=25, window_seconds=60, name="auth_login"
)
auth_ip_limiter = SlidingWindowRateLimiter(
    max_requests=60, window_seconds=60, name="auth_ip"
)


def get_client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def validate_upload_file(filename: str, content_type: str, size_bytes: int) -> str:
    if size_bytes <= 0:
        raise AppError("Uploaded file is empty.", status_code=400)
    if size_bytes > settings.MAX_UPLOAD_BYTES:
        max_mb = settings.MAX_UPLOAD_BYTES // (1024 * 1024)
        raise AppError(
            f"File exceeds the maximum allowed size of {max_mb} MB.",
            status_code=413,
        )
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise AppError(
            f"File type '{ext or 'unknown'}' is not allowed.",
            status_code=400,
        )
    if content_type and not any(
        content_type.lower().startswith(prefix)
        for prefix in ALLOWED_UPLOAD_MIME_PREFIXES
    ):
        # Allow application/octet-stream only if extension passed strict allowlist
        if content_type.lower() != "application/octet-stream":
            raise AppError(
                f"Content type '{content_type}' is not allowed.",
                status_code=400,
            )
    return ext


def _derive_keystream(enc_key: bytes, nonce: bytes, length: int) -> bytes:
    blocks = []
    counter = 0
    while len(b"".join(blocks)) < length:
        blocks.append(
            hashlib.sha256(
                enc_key + nonce + counter.to_bytes(4, "big")
            ).digest()
        )
        counter += 1
    return b"".join(blocks)[:length]


def _derive_subkeys(master_key: bytes) -> tuple[bytes, bytes]:
    enc_key = hashlib.sha256(b"formflow-enc:" + master_key).digest()
    mac_key = hashlib.sha256(b"formflow-mac:" + master_key).digest()
    return enc_key, mac_key


def seal_secret(plaintext: str) -> str:
    """Seal secrets with v3 Encrypt-then-MAC using domain-separated enc/mac keys and 16-byte nonce."""
    if not plaintext:
        return ""
    raw = plaintext.encode("utf-8")
    master_key = hashlib.sha256(settings.effective_secret.encode("utf-8")).digest()
    enc_key, mac_key = _derive_subkeys(master_key)
    nonce = os.urandom(16)
    stream = _derive_keystream(enc_key, nonce, len(raw))
    ciphertext = bytes(a ^ b for a, b in zip(raw, stream))
    tag = hmac.new(mac_key, b"v3:" + nonce + ciphertext, hashlib.sha256).digest()
    packed = base64.urlsafe_b64encode(nonce + tag + ciphertext).decode("ascii")
    return f"v3:{packed}"


def unseal_secret(token: str) -> str:
    if not token:
        return ""
    master_key = hashlib.sha256(settings.effective_secret.encode("utf-8")).digest()
    if token.startswith("v3:"):
        blob = base64.urlsafe_b64decode(token[3:].encode("ascii"))
        if len(blob) < 48:
            raise ValueError("Corrupted secret payload")
        nonce = blob[:16]
        tag = blob[16:48]
        ciphertext = blob[48:]
        enc_key, mac_key = _derive_subkeys(master_key)
        expected = hmac.new(mac_key, b"v3:" + nonce + ciphertext, hashlib.sha256).digest()
        if not hmac.compare_digest(tag, expected):
            raise ValueError("Secret integrity verification failed")
        stream = _derive_keystream(enc_key, nonce, len(ciphertext))
        plain = bytes(a ^ b for a, b in zip(ciphertext, stream))
        return plain.decode("utf-8")

    if token.startswith("v2:"):
        blob = base64.urlsafe_b64decode(token[3:].encode("ascii"))
        if len(blob) < 48:
            raise ValueError("Corrupted secret payload")
        nonce = blob[:16]
        tag = blob[16:48]
        ciphertext = blob[48:]
        expected = hmac.new(master_key, nonce + ciphertext, hashlib.sha256).digest()
        if not hmac.compare_digest(tag, expected):
            raise ValueError("Secret integrity verification failed")
        stream = _derive_keystream(master_key, nonce, len(ciphertext))
        plain = bytes(a ^ b for a, b in zip(ciphertext, stream))
        return plain.decode("utf-8")

    # Legacy v1 format compatibility for pre-existing database rows
    raw = base64.urlsafe_b64decode(token.encode("ascii"))
    out = bytes(b ^ master_key[i % len(master_key)] for i, b in enumerate(raw))
    return out.decode("utf-8")


def sanitize_csv_cell(value: Any) -> str:
    """Mitigate CSV spreadsheet formula injection (CWE-1236) while preserving negative numbers."""
    text = "" if value is None else str(value)
    if not text:
        return ""
    if text[0] in ("=", "+", "@", "\t", "\r"):
        return f"'{text}"
    if text[0] == "-":
        try:
            float(text)
            return text
        except ValueError:
            return f"'{text}"
    return text


def _check_ip_safety(ip_obj: ipaddress._BaseAddress) -> None:
    ip = getattr(ip_obj, "ipv4_mapped", None) or ip_obj
    if ip.is_link_local or ip.is_multicast or ip.is_unspecified or ip.is_reserved:
        raise AppError(
            "Endpoint URL cannot target link-local, metadata, or reserved addresses.",
            status_code=400,
        )
    if settings.ENVIRONMENT.lower() == "production" and (ip.is_private or ip.is_loopback):
        raise AppError(
            "Endpoint URL cannot target private or loopback addresses in production.",
            status_code=400,
        )


def _parse_nonstandard_ipv4(host: str) -> ipaddress.IPv4Address | None:
    """Decode single-integer, hex, or octal dotted IPv4 notations used in SSRF bypasses."""
    try:
        return ipaddress.IPv4Address(socket.inet_aton(host))
    except OSError:
        pass
    parts = host.split(".")
    if 1 <= len(parts) <= 4:
        try:
            nums = [int(p, 0) for p in parts]
        except ValueError:
            return None
        if len(nums) == 1 and 0 <= nums[0] <= 0xFFFFFFFF:
            return ipaddress.IPv4Address(nums[0])
        if len(nums) == 4 and all(0 <= n <= 255 for n in nums):
            return ipaddress.IPv4Address(bytes(nums))
    return None


def validate_outbound_url(url: str) -> None:
    """Ensure outbound HTTP URLs use http/https and block metadata/encoded SSRF targets."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise AppError("Endpoint URL must start with http:// or https://", status_code=400)
    host = (parsed.hostname or "").strip().lower().rstrip(".")
    if not host:
        raise AppError("Endpoint URL must include a valid hostname.", status_code=400)
    if host in ("metadata.google.internal", "metadata", "localhost"):
        if host != "localhost" or settings.ENVIRONMENT.lower() == "production":
            raise AppError("Endpoint URL cannot target cloud metadata or restricted hosts.", status_code=400)
    try:
        _check_ip_safety(ipaddress.ip_address(host))
        return
    except ValueError:
        pass
    nonstd = _parse_nonstandard_ipv4(host)
    if nonstd is not None:
        _check_ip_safety(nonstd)
        return
    try:
        for _, _, _, _, sockaddr in socket.getaddrinfo(host, None):
            addr = sockaddr[0].split("%", 1)[0]
            try:
                _check_ip_safety(ipaddress.ip_address(addr))
            except ValueError:
                continue
    except socket.gaierror:
        pass

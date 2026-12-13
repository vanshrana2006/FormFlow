import os
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, Optional

PLACEHOLDER_URL = "driver://user:pass@localhost/dbname"
_BACKEND_DIR = Path(__file__).resolve().parents[2]


def resolve_sqlalchemy_url(
    configured_url: Optional[str],
    default_url: str,
    x_args: Optional[Dict[str, str]] = None,
) -> str:
    """Resolve Alembic target URL preserving caller overrides (-x or sqlalchemy.url)."""
    if x_args:
        x_url = (x_args.get("sqlalchemy_url") or "").strip()
        if x_url:
            return x_url
    cleaned = (configured_url or "").strip()
    if cleaned and cleaned != PLACEHOLDER_URL:
        return cleaned
    return default_url


def normalize_db_target(url: str) -> str:
    raw = (url or "").strip()
    if raw.startswith("sqlite:///"):
        path_part = raw[len("sqlite:///") :].split("?", 1)[0]
        if path_part in ("", ":memory:"):
            return f"sqlite:///{path_part}"
        p = Path(path_part)
        if not p.is_absolute():
            p = (_BACKEND_DIR / p).resolve()
        else:
            p = p.resolve()
        return f"sqlite:///{p.as_posix().lower()}"
    return raw.lower()


def is_protected_database_target(
    target_url: str,
    live_database_url: str,
    extra_protected: Optional[Iterable[str]] = None,
) -> bool:
    norm_target = normalize_db_target(target_url)
    if norm_target == "sqlite:///:memory:":
        return False

    if norm_target == normalize_db_target(live_database_url):
        return True

    if target_url.strip().startswith("sqlite:///"):
        path_part = target_url.strip()[len("sqlite:///") :].split("?", 1)[0]
        if Path(path_part).name.lower() == "formflow.db":
            return True

    env_protected = os.environ.get("PROTECTED_DATABASE_URLS", "")
    candidates = [u.strip() for u in env_protected.split(",") if u.strip()]
    if extra_protected:
        candidates.extend(extra_protected)
    for item in candidates:
        if norm_target == normalize_db_target(item):
            return True
    return False


def is_destructive_authorized(x_args: Optional[Dict[str, str]] = None) -> bool:
    env_flag = os.environ.get("ALLOW_DESTRUCTIVE_MIGRATIONS", "").strip().lower()
    if env_flag in ("1", "true", "yes"):
        return True
    if x_args:
        x_flag = str(x_args.get("allow_destructive") or "").strip().lower()
        if x_flag in ("1", "true", "yes"):
            return True
    return False


def guard_protected_destructive_operation(
    target_url: str,
    live_database_url: str,
    is_destructive: bool,
    x_args: Optional[Dict[str, str]] = None,
) -> None:
    if not is_destructive:
        return
    if not is_protected_database_target(target_url, live_database_url):
        return
    if is_destructive_authorized(x_args):
        return
    raise RuntimeError(
        f"Refusing destructive Alembic operation against protected database target {target_url!r}. "
        "Use an isolated temporary database URL or explicitly set ALLOW_DESTRUCTIVE_MIGRATIONS=1."
    )


def wrap_migrations_fn_with_safety_guard(
    orig_fn: Optional[Callable[..., Any]],
    target_url: str,
    live_database_url: str,
    purge: bool = False,
    x_args: Optional[Dict[str, str]] = None,
) -> Optional[Callable[..., Any]]:
    guard_protected_destructive_operation(
        target_url=target_url,
        live_database_url=live_database_url,
        is_destructive=purge,
        x_args=x_args,
    )
    if orig_fn is None:
        return None

    def _guarded(heads: Any, ctx: Any) -> Any:
        steps = list(orig_fn(heads, ctx))
        for step in steps:
            info = getattr(step, "info", None)
            if info is not None and not getattr(info, "is_upgrade", True):
                guard_protected_destructive_operation(
                    target_url=target_url,
                    live_database_url=live_database_url,
                    is_destructive=True,
                    x_args=x_args,
                )
        return steps

    return _guarded

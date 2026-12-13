from typing import Optional
from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppError
from app.services.auth_service import ActorContext, AuthService

SESSION_COOKIE_NAME = "ff_session"


def extract_session_token(request: Request) -> Optional[str]:
    auth_header = request.headers.get("authorization") or ""
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    cookie_token = request.cookies.get(SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token.strip()
    return None


def get_current_actor(
    request: Request, db: Session = Depends(get_db)
) -> ActorContext:
    token = extract_session_token(request)
    actor = AuthService(db).resolve_session(token)
    if not actor:
        raise AppError("Authentication required. Please sign in.", status_code=401)
    return actor


def require_editor(actor: ActorContext = Depends(get_current_actor)) -> ActorContext:
    if actor.role == "viewer":
        raise AppError(
            "Viewers have read-only access and cannot modify workspace resources.",
            status_code=403,
        )
    return actor


def require_admin(actor: ActorContext = Depends(get_current_actor)) -> ActorContext:
    if actor.role not in ("owner", "admin"):
        raise AppError(
            "Only workspace owners and admins can perform this action.",
            status_code=403,
        )
    return actor

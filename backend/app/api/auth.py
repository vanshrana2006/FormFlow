from typing import Optional
from fastapi import APIRouter, Depends, Request, Response as FastAPIResponse, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.api.deps import SESSION_COOKIE_NAME, extract_session_token, get_current_actor
from app.core.config import settings
from app.core.database import get_db
from app.core.security import auth_ip_limiter, auth_login_limiter, auth_otp_limiter, get_client_ip
from app.services.auth_service import ActorContext, AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=200)


class RegisterRequest(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=6, max_length=200)
    workspace_name: Optional[str] = Field(default=None, max_length=255)


class AuthSessionOut(BaseModel):
    user_id: str
    email: str
    name: str
    workspace_id: str
    workspace_name: str
    role: str
    access_token: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)


class ForgotPasswordOut(BaseModel):
    sent: bool
    delivery_mode: str
    expires_in_seconds: int
    message: str
    dev_otp: Optional[str] = None


class VerifyOtpRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    otp: str = Field(..., min_length=6, max_length=6)


class VerifyOtpOut(BaseModel):
    valid: bool
    message: str


class ResetPasswordRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    otp: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=6, max_length=200)


class ProfileUpdateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=200)
    new_password: str = Field(..., min_length=6, max_length=200)


def _set_cookie(response: FastAPIResponse, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite=settings.get_cookie_samesite(),
        secure=settings.get_cookie_secure(),
        max_age=60 * 60 * 24 * 30,
        path="/",
    )


@router.post("/register", response_model=AuthSessionOut, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: FastAPIResponse,
    db: Session = Depends(get_db),
):
    token, actor = AuthService(db).register(
        email=str(payload.email),
        name=payload.name,
        password=payload.password,
        workspace_name=payload.workspace_name,
    )
    _set_cookie(response, token)
    return AuthSessionOut(
        user_id=actor.user_id,
        email=actor.email,
        name=actor.name,
        workspace_id=actor.workspace_id,
        workspace_name=actor.workspace_name,
        role=actor.role,
        access_token=token,
    )


@router.post("/login", response_model=AuthSessionOut)
def login(
    request: Request,
    payload: LoginRequest,
    response: FastAPIResponse,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)
    auth_ip_limiter.check(f"login-ip:{client_ip}")
    auth_login_limiter.check(f"{client_ip}:{payload.email.strip().lower()}")
    token, actor = AuthService(db).login(
        email=str(payload.email), password=payload.password
    )
    _set_cookie(response, token)
    return AuthSessionOut(
        user_id=actor.user_id,
        email=actor.email,
        name=actor.name,
        workspace_id=actor.workspace_id,
        workspace_name=actor.workspace_name,
        role=actor.role,
        access_token=token,
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    response: FastAPIResponse,
    db: Session = Depends(get_db),
):
    token = extract_session_token(request)
    AuthService(db).logout(token)
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        samesite=settings.get_cookie_samesite(),
        secure=settings.get_cookie_secure(),
    )


@router.get("/me", response_model=AuthSessionOut)
def me(actor: ActorContext = Depends(get_current_actor)):
    return AuthSessionOut(
        user_id=actor.user_id,
        email=actor.email,
        name=actor.name,
        workspace_id=actor.workspace_id,
        workspace_name=actor.workspace_name,
        role=actor.role,
    )


@router.post("/forgot-password", response_model=ForgotPasswordOut)
def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)
    auth_ip_limiter.check(f"otp-ip:{client_ip}")
    auth_otp_limiter.check(f"{client_ip}:{payload.email.strip().lower()}")
    return AuthService(db).request_password_reset_otp(payload.email)


@router.post("/verify-otp", response_model=VerifyOtpOut)
def verify_otp(
    request: Request,
    payload: VerifyOtpRequest,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)
    auth_ip_limiter.check(f"otp-ip:{client_ip}")
    auth_login_limiter.check(f"otp-verify:{client_ip}:{payload.email.strip().lower()}")
    AuthService(db).verify_password_reset_otp(payload.email, payload.otp)
    return VerifyOtpOut(valid=True, message="Verification code accepted.")


@router.post("/reset-password", response_model=AuthSessionOut)
def reset_password(
    request: Request,
    payload: ResetPasswordRequest,
    response: FastAPIResponse,
    db: Session = Depends(get_db),
):
    client_ip = get_client_ip(request)
    auth_ip_limiter.check(f"otp-ip:{client_ip}")
    auth_login_limiter.check(f"otp-reset:{client_ip}:{payload.email.strip().lower()}")
    token, actor = AuthService(db).reset_password_with_otp(
        payload.email, payload.otp, payload.new_password
    )
    _set_cookie(response, token)
    return AuthSessionOut(
        user_id=actor.user_id,
        email=actor.email,
        name=actor.name,
        workspace_id=actor.workspace_id,
        workspace_name=actor.workspace_name,
        role=actor.role,
        access_token=token,
    )


@router.patch("/profile", response_model=AuthSessionOut)
def update_profile(
    payload: ProfileUpdateRequest,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    updated = AuthService(db).update_profile(actor, payload.name)
    return AuthSessionOut(
        user_id=updated.user_id,
        email=updated.email,
        name=updated.name,
        workspace_id=updated.workspace_id,
        workspace_name=updated.workspace_name,
        role=updated.role,
    )


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    payload: ChangePasswordRequest,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    AuthService(db).change_password(
        actor, payload.current_password, payload.new_password
    )

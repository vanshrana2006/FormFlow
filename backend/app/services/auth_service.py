import hashlib
import hmac
import secrets
import smtplib
from dataclasses import dataclass
from datetime import timedelta
from email.message import EmailMessage
from typing import Any, Dict, Optional, Tuple
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError, BadRequestError
from app.core.types import utcnow
from app.models.auth import PasswordResetOTP, User, UserSession
from app.models.automation import Automation
from app.models.contact import Contact, ContactList
from app.models.form import Form
from app.models.integration import Integration
from app.models.landing_page import LandingPage
from app.models.workspace import Workspace, WorkspaceMember
from app.services.integration_service import IntegrationService


@dataclass
class ActorContext:
    user_id: str
    email: str
    name: str
    workspace_id: str
    workspace_name: str
    role: str


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_hex = stored_hash.split("$", 1)
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return hmac.compare_digest(dk.hex(), expected_hex)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def hash_otp(otp: str) -> str:
    salt = secrets.token_hex(8)
    digest = hashlib.sha256(f"{salt}:{otp}".encode("utf-8")).hexdigest()
    return f"{salt}${digest}"


def verify_otp_digest(otp: str, stored: str) -> bool:
    try:
        salt, expected = stored.split("$", 1)
    except ValueError:
        return False
    digest = hashlib.sha256(f"{salt}:{otp}".encode("utf-8")).hexdigest()
    return hmac.compare_digest(digest, expected)


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def ensure_default_creator(self) -> User:
        ws = self.db.execute(
            select(Workspace).where(Workspace.slug == "default-workspace")
        ).scalar_one_or_none()
        if not ws:
            ws = Workspace(
                name="My Workspace",
                slug="default-workspace",
                plan="standard",
            )
            self.db.add(ws)
            self.db.flush()

        user = self.db.execute(
            select(User).where(func.lower(User.email) == "creator@formflow.local")
        ).scalar_one_or_none()
        if not user:
            user = User(
                email="creator@formflow.local",
                name="Creator Admin",
                password_hash=hash_password("formflow123"),
            )
            self.db.add(user)
            self.db.flush()

        member = self.db.execute(
            select(WorkspaceMember).where(
                WorkspaceMember.workspace_id == ws.id,
                func.lower(WorkspaceMember.email) == "creator@formflow.local",
            )
        ).scalar_one_or_none()
        if not member:
            member = WorkspaceMember(
                workspace_id=ws.id,
                user_id=user.id,
                name=user.name,
                email=user.email,
                role="owner",
                status="active",
            )
            self.db.add(member)
        elif not member.user_id:
            member.user_id = user.id

        # Backfill workspace_id on any legacy rows that lack one without altering user records
        for model in (Form, Contact, ContactList, Automation, Integration, LandingPage):
            orphans = list(
                self.db.execute(
                    select(model).where(model.workspace_id.is_(None))
                )
                .scalars()
                .all()
            )
            for obj in orphans:
                obj.workspace_id = ws.id

        IntegrationService(self.db).ensure_default_integrations(workspace_id=ws.id)
        self.db.commit()
        return user

    def register(
        self, email: str, name: str, password: str, workspace_name: Optional[str] = None
    ) -> Tuple[str, ActorContext]:
        email_norm = email.strip().lower()
        if len(password) < 6:
            raise BadRequestError("Password must be at least 6 characters.")

        existing = self.db.execute(
            select(User).where(func.lower(User.email) == email_norm)
        ).scalar_one_or_none()
        if existing:
            raise AppError("An account with this email already exists.", status_code=409)

        user = User(
            email=email_norm,
            name=name.strip(),
            password_hash=hash_password(password),
        )
        self.db.add(user)
        self.db.flush()

        # Link open team invitation if workspace_name was not requested
        invited_member = None
        if not (workspace_name and workspace_name.strip()):
            invited_member = (
                self.db.execute(
                    select(WorkspaceMember)
                    .where(
                        func.lower(WorkspaceMember.email) == email_norm,
                        WorkspaceMember.user_id.is_(None),
                    )
                    .order_by(WorkspaceMember.created_at.asc())
                )
                .scalars()
                .first()
            )

        if invited_member:
            ws = self.db.get(Workspace, invited_member.workspace_id)
            if not ws:
                invited_member = None
            else:
                invited_member.user_id = user.id
                invited_member.name = user.name
                invited_member.status = "active"
                member = invited_member

        if not invited_member:
            ws_slug = f"ws-{secrets.token_hex(4)}"
            ws = Workspace(
                name=(workspace_name or f"{name.strip()}'s Workspace").strip(),
                slug=ws_slug,
                plan="standard",
            )
            self.db.add(ws)
            self.db.flush()

            member = WorkspaceMember(
                workspace_id=ws.id,
                user_id=user.id,
                name=user.name,
                email=user.email,
                role="owner",
                status="active",
            )
            self.db.add(member)
            IntegrationService(self.db).ensure_default_integrations(workspace_id=ws.id)

        raw_token = self._create_session(user.id, ws.id)
        self.db.commit()
        return raw_token, ActorContext(
            user_id=user.id,
            email=user.email,
            name=user.name,
            workspace_id=ws.id,
            workspace_name=ws.name,
            role=member.role,
        )

    def login(self, email: str, password: str) -> Tuple[str, ActorContext]:
        self.ensure_default_creator()
        email_norm = email.strip().lower()
        user = self.db.execute(
            select(User).where(func.lower(User.email) == email_norm)
        ).scalar_one_or_none()
        if not user or not verify_password(password, user.password_hash):
            raise AppError("Invalid email or password.", status_code=401)

        member = self.db.execute(
            select(WorkspaceMember)
            .where(
                (WorkspaceMember.user_id == user.id)
                | (func.lower(WorkspaceMember.email) == email_norm)
            )
            .order_by(WorkspaceMember.created_at.asc())
        ).scalars().first()

        if not member:
            raise AppError("No workspace membership found for this user.", status_code=403)

        if not member.user_id:
            member.user_id = user.id

        ws = self.db.get(Workspace, member.workspace_id)
        if not ws:
            raise AppError("Workspace not found.", status_code=404)

        raw_token = self._create_session(user.id, ws.id)
        self.db.commit()

        return raw_token, ActorContext(
            user_id=user.id,
            email=user.email,
            name=user.name,
            workspace_id=ws.id,
            workspace_name=ws.name,
            role=member.role,
        )

    def logout(self, raw_token: Optional[str]) -> None:
        if not raw_token:
            return
        t_hash = hash_token(raw_token)
        sess = self.db.execute(
            select(UserSession).where(UserSession.token_hash == t_hash)
        ).scalar_one_or_none()
        if sess:
            self.db.delete(sess)
            self.db.commit()

    def resolve_session(self, raw_token: Optional[str]) -> Optional[ActorContext]:
        if not raw_token:
            return None
        t_hash = hash_token(raw_token)
        sess = self.db.execute(
            select(UserSession).where(UserSession.token_hash == t_hash)
        ).scalar_one_or_none()
        if not sess:
            return None
        if sess.expires_at < utcnow():
            self.db.delete(sess)
            self.db.commit()
            return None

        user = self.db.get(User, sess.user_id)
        ws = self.db.get(Workspace, sess.workspace_id)
        if not user or not ws:
            return None

        member = self.db.execute(
            select(WorkspaceMember).where(
                WorkspaceMember.workspace_id == ws.id,
                (WorkspaceMember.user_id == user.id)
                | (func.lower(WorkspaceMember.email) == user.email.lower()),
            )
        ).scalar_one_or_none()
        if not member or member.status == "inactive":
            return None

        return ActorContext(
            user_id=user.id,
            email=user.email,
            name=user.name,
            workspace_id=ws.id,
            workspace_name=ws.name,
            role=member.role,
        )

    def _create_session(self, user_id: str, workspace_id: str) -> str:
        raw_token = secrets.token_urlsafe(32)
        sess = UserSession(
            user_id=user_id,
            workspace_id=workspace_id,
            token_hash=hash_token(raw_token),
            expires_at=utcnow() + timedelta(days=30),
        )
        self.db.add(sess)
        self.db.flush()
        return raw_token

    def request_password_reset_otp(self, email: str) -> Dict[str, Any]:
        self.ensure_default_creator()
        email_norm = email.strip().lower()
        user = self.db.execute(
            select(User).where(func.lower(User.email) == email_norm)
        ).scalar_one_or_none()

        ttl_seconds = 600
        smtp_configured = bool(settings.SMTP_HOST and settings.SMTP_FROM)

        if not user:
            return {
                "sent": True,
                "delivery_mode": "smtp" if smtp_configured else "none",
                "expires_in_seconds": ttl_seconds,
                "message": "If an account exists for this email, a 6-digit verification code has been prepared.",
                "dev_otp": None,
            }

        prior_otps = list(
            self.db.execute(
                select(PasswordResetOTP).where(
                    func.lower(PasswordResetOTP.email) == email_norm,
                    PasswordResetOTP.used_at.is_(None),
                )
            )
            .scalars()
            .all()
        )
        now = utcnow()
        for prev in prior_otps:
            prev.used_at = now

        otp = f"{secrets.randbelow(900000) + 100000}"
        otp_row = PasswordResetOTP(
            user_id=user.id,
            email=email_norm,
            otp_hash=hash_otp(otp),
            attempts=0,
            expires_at=now + timedelta(seconds=ttl_seconds),
        )
        self.db.add(otp_row)
        self.db.commit()

        if smtp_configured:
            try:
                self._send_otp_email(user.email, user.name, otp)
                return {
                    "sent": True,
                    "delivery_mode": "smtp",
                    "expires_in_seconds": ttl_seconds,
                    "message": f"Verification code sent to {user.email}. It expires in 10 minutes.",
                    "dev_otp": None,
                }
            except Exception as exc:
                raise AppError(
                    f"SMTP email delivery failed: {str(exc)}",
                    status_code=502,
                )

        expose_dev = settings.ENVIRONMENT.lower() != "production"
        return {
            "sent": True,
            "delivery_mode": "dev_preview" if expose_dev else "none",
            "expires_in_seconds": ttl_seconds,
            "message": (
                "No outbound SMTP server is configured in this environment. Use the local preview verification code below (valid for 10 minutes)."
                if expose_dev
                else "Password reset requested."
            ),
            "dev_otp": otp if expose_dev else None,
        }

    def verify_password_reset_otp(self, email: str, otp: str) -> PasswordResetOTP:
        email_norm = email.strip().lower()
        clean_otp = otp.strip()
        if not clean_otp.isdigit() or len(clean_otp) != 6:
            raise BadRequestError("Verification code must be a 6-digit number.")

        otp_row = (
            self.db.execute(
                select(PasswordResetOTP)
                .where(
                    func.lower(PasswordResetOTP.email) == email_norm,
                    PasswordResetOTP.used_at.is_(None),
                )
                .order_by(PasswordResetOTP.created_at.desc())
            )
            .scalars()
            .first()
        )
        if not otp_row:
            raise BadRequestError("No active verification code found. Request a new code.")

        if otp_row.expires_at < utcnow():
            raise BadRequestError("Verification code has expired. Please request a new one.")

        if otp_row.attempts >= 5:
            raise AppError(
                "Too many incorrect attempts for this code. Please request a new OTP.",
                status_code=429,
            )

        if not verify_otp_digest(clean_otp, otp_row.otp_hash):
            otp_row.attempts += 1
            self.db.commit()
            remaining = max(0, 5 - otp_row.attempts)
            raise BadRequestError(
                f"Invalid verification code. {remaining} attempt(s) remaining."
            )

        return otp_row

    def reset_password_with_otp(
        self, email: str, otp: str, new_password: str
    ) -> Tuple[str, ActorContext]:
        if len(new_password) < 6:
            raise BadRequestError("New password must be at least 6 characters.")

        otp_row = self.verify_password_reset_otp(email, otp)
        user = self.db.get(User, otp_row.user_id)
        if not user:
            raise AppError("User account not found.", status_code=404)

        user.password_hash = hash_password(new_password)
        otp_row.used_at = utcnow()

        self.db.execute(delete(UserSession).where(UserSession.user_id == user.id))

        member = (
            self.db.execute(
                select(WorkspaceMember)
                .where(
                    (WorkspaceMember.user_id == user.id)
                    | (func.lower(WorkspaceMember.email) == user.email.lower())
                )
                .order_by(WorkspaceMember.created_at.asc())
            )
            .scalars()
            .first()
        )
        if not member:
            self.db.commit()
            raise AppError("No workspace membership found for this user.", status_code=403)

        ws = self.db.get(Workspace, member.workspace_id)
        if not ws:
            self.db.commit()
            raise AppError("Workspace not found.", status_code=404)

        raw_token = self._create_session(user.id, ws.id)
        self.db.commit()
        return raw_token, ActorContext(
            user_id=user.id,
            email=user.email,
            name=user.name,
            workspace_id=ws.id,
            workspace_name=ws.name,
            role=member.role,
        )

    def update_profile(
        self, actor: ActorContext, name: str
    ) -> ActorContext:
        clean_name = name.strip()
        if not clean_name:
            raise BadRequestError("Name cannot be blank.")
        user = self.db.get(User, actor.user_id)
        if not user:
            raise AppError("User not found.", status_code=404)
        user.name = clean_name
        members = list(
            self.db.execute(
                select(WorkspaceMember).where(
                    (WorkspaceMember.user_id == actor.user_id)
                    | (func.lower(WorkspaceMember.email) == actor.email.lower())
                )
            )
            .scalars()
            .all()
        )
        for m in members:
            m.name = clean_name
        self.db.commit()
        return ActorContext(
            user_id=actor.user_id,
            email=actor.email,
            name=clean_name,
            workspace_id=actor.workspace_id,
            workspace_name=actor.workspace_name,
            role=actor.role,
        )

    def change_password(
        self, actor: ActorContext, current_password: str, new_password: str
    ) -> None:
        if len(new_password) < 6:
            raise BadRequestError("New password must be at least 6 characters.")
        user = self.db.get(User, actor.user_id)
        if not user or not verify_password(current_password, user.password_hash):
            raise AppError("Current password is incorrect.", status_code=401)
        user.password_hash = hash_password(new_password)
        self.db.commit()

    @staticmethod
    def _send_otp_email(to_email: str, user_name: str, otp: str) -> None:
        msg = EmailMessage()
        msg["Subject"] = f"Your FormFlow verification code: {otp}"
        msg["From"] = settings.SMTP_FROM
        msg["To"] = to_email
        msg.set_content(
            f"Hi {user_name},\n\n"
            f"Use this 6-digit code to reset your FormFlow password:\n\n"
            f"    {otp}\n\n"
            f"This code expires in 10 minutes. If you did not request a reset, you can safely ignore this email.\n"
        )
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)

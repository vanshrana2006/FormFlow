import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, Form as FastAPIForm, Request, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.deps import extract_session_token, require_editor
from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import AppError, NotFoundError
from app.core.security import (
    get_client_ip,
    public_upload_limiter,
    validate_upload_file,
)
from app.models.asset import UploadedAsset
from app.models.form import Form
from app.models.question import Question
from app.schemas.platform import UploadedAssetOut
from app.services.auth_service import ActorContext, AuthService

router = APIRouter(prefix="/uploads", tags=["uploads"])


async def read_upload_bounded(
    file: UploadFile, max_bytes: int = settings.MAX_UPLOAD_BYTES
) -> bytes:
    """Read uploaded file incrementally and abort early before exhausting memory."""
    chunks = []
    total = 0
    while True:
        chunk = await file.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            max_mb = max(1, max_bytes // (1024 * 1024))
            raise AppError(
                f"File exceeds the maximum allowed size of {max_mb} MB.",
                status_code=413,
            )
        chunks.append(chunk)
    return b"".join(chunks)


def save_uploaded_asset(
    db: Session,
    file: UploadFile,
    content_bytes: bytes,
    form_id: Optional[str] = None,
    question_id: Optional[str] = None,
) -> UploadedAssetOut:
    ext = validate_upload_file(
        file.filename or "upload",
        file.content_type or "application/octet-stream",
        len(content_bytes),
    )
    upload_root = Path(settings.UPLOAD_DIR).resolve()
    upload_root.mkdir(parents=True, exist_ok=True)

    safe_name = f"{uuid.uuid4().hex}{ext}"
    dest = upload_root / safe_name
    dest.write_bytes(content_bytes)

    asset = UploadedAsset(
        form_id=form_id,
        question_id=question_id,
        filename=safe_name,
        original_filename=Path(file.filename or safe_name).name[:255],
        content_type=file.content_type or "application/octet-stream",
        size_bytes=len(content_bytes),
        storage_path=str(dest),
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return UploadedAssetOut(
        id=asset.id,
        form_id=asset.form_id,
        question_id=asset.question_id,
        original_filename=asset.original_filename,
        content_type=asset.content_type,
        size_bytes=asset.size_bytes,
        download_url=f"/api/uploads/{asset.id}",
        created_at=asset.created_at,
    )


@router.post("", response_model=UploadedAssetOut, status_code=status.HTTP_201_CREATED)
async def upload_asset(
    request: Request,
    file: UploadFile = File(...),
    form_id: Optional[str] = FastAPIForm(default=None),
    question_id: Optional[str] = FastAPIForm(default=None),
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    public_upload_limiter.check(get_client_ip(request))
    if form_id:
        form = db.get(Form, form_id)
        if not form or (form.workspace_id and form.workspace_id != actor.workspace_id):
            raise NotFoundError("Form not found")
        if question_id:
            q = db.get(Question, question_id)
            if not q or q.form_id != form_id:
                raise NotFoundError("Question not found")
    content = await read_upload_bounded(file, settings.MAX_UPLOAD_BYTES)
    return save_uploaded_asset(db, file, content, form_id=form_id, question_id=question_id)


@router.get("/{asset_id}")
def download_asset(asset_id: str, request: Request, db: Session = Depends(get_db)):
    asset = db.get(UploadedAsset, asset_id)
    if not asset:
        raise NotFoundError("Uploaded file not found")

    if asset.form_id:
        form = db.get(Form, asset.form_id)
        if not form or form.status != "published":
            token = extract_session_token(request)
            actor = AuthService(db).resolve_session(token)
            if not actor or (form and form.workspace_id and actor.workspace_id != form.workspace_id):
                raise NotFoundError("Uploaded file not found")
    else:
        token = extract_session_token(request)
        actor = AuthService(db).resolve_session(token)
        if not actor:
            raise NotFoundError("Uploaded file not found")

    upload_root = Path(settings.UPLOAD_DIR).resolve()
    path = Path(asset.storage_path).resolve()
    if not path.is_relative_to(upload_root) or not path.exists():
        raise NotFoundError("Stored file no longer exists on disk")
    return FileResponse(
        path=path,
        media_type=asset.content_type,
        filename=asset.original_filename,
        headers={"X-Content-Type-Options": "nosniff"},
    )

from typing import Optional
from fastapi import APIRouter, Depends, File, Form as FastAPIForm, Request, UploadFile, status
from sqlalchemy.orm import Session

from app.api.uploads import read_upload_bounded, save_uploaded_asset
from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.core.security import (
    get_client_ip,
    public_submit_limiter,
    public_upload_limiter,
)
from app.repositories.form_repository import FormRepository
from app.schemas.common import FormStatus
from app.schemas.form import PublicFormOut
from app.schemas.platform import UploadedAssetOut
from app.schemas.response import ResponseSubmitOut, ResponseSubmitRequest
from app.services.form_service import FormService
from app.services.response_service import ResponseService

router = APIRouter(prefix="/public/forms", tags=["public"])


@router.get("/{share_id}", response_model=PublicFormOut)
def get_public_form(share_id: str, db: Session = Depends(get_db)):
    return FormService(db).get_public_form(share_id)


@router.post(
    "/{share_id}/responses",
    response_model=ResponseSubmitOut,
    status_code=status.HTTP_201_CREATED,
)
def submit_public_response(
    share_id: str,
    payload: ResponseSubmitRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    public_submit_limiter.check(f"{get_client_ip(request)}:{share_id}")
    return ResponseService(db).submit_public_response(share_id, payload)


@router.post(
    "/{share_id}/upload",
    response_model=UploadedAssetOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_public_form_file(
    share_id: str,
    request: Request,
    file: UploadFile = File(...),
    question_id: Optional[str] = FastAPIForm(default=None),
    db: Session = Depends(get_db),
):
    public_upload_limiter.check(f"{get_client_ip(request)}:{share_id}")
    form = FormRepository(db).get_by_share_id(share_id)
    if not form or form.status != FormStatus.PUBLISHED.value:
        raise NotFoundError("This form is unavailable or no longer published.")
    max_bytes = settings.MAX_UPLOAD_BYTES
    if question_id:
        q = next((x for x in form.questions if x.id == question_id), None)
        if not q:
            raise NotFoundError("Question not found on this form.")
        q_mb = (q.settings or {}).get("max_size_mb")
        if q_mb:
            max_bytes = min(settings.MAX_UPLOAD_BYTES, max(1, int(q_mb)) * 1024 * 1024)
    content = await read_upload_bounded(file, max_bytes)
    return save_uploaded_asset(
        db, file, content, form_id=form.id, question_id=question_id
    )

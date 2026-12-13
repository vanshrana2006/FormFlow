import re
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response as FastAPIResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor
from app.core.database import get_db
from app.schemas.response import FormAnalyticsOut, ResponseOut
from app.services.auth_service import ActorContext
from app.services.response_service import ResponseService

router = APIRouter(prefix="/forms/{form_id}", tags=["results"])


@router.get("/responses", response_model=List[ResponseOut])
def list_responses(
    form_id: str,
    limit: Optional[int] = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return ResponseService(db).list_responses(
        form_id, workspace_id=actor.workspace_id, limit=limit, offset=offset
    )


@router.get("/responses/export")
def export_responses_csv(
    form_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    csv_content = ResponseService(db).export_responses_csv(
        form_id, workspace_id=actor.workspace_id
    )
    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "", form_id) or "export"
    return FastAPIResponse(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="formflow-{safe_id}-responses.csv"'
        },
    )


@router.get("/responses/{response_id}", response_model=ResponseOut)
def get_response(
    form_id: str,
    response_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return ResponseService(db).get_response(
        form_id, workspace_id=actor.workspace_id, response_id=response_id
    )


@router.get("/analytics", response_model=FormAnalyticsOut)
def get_analytics(
    form_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return ResponseService(db).get_analytics(
        form_id, workspace_id=actor.workspace_id
    )

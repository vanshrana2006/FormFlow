from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor, require_admin
from app.core.database import get_db
from app.schemas.platform import (
    AIGenerateRequest,
    AIGenerateResponse,
    InsightsOut,
    WorkspaceMemberCreate,
    WorkspaceMemberOut,
    WorkspaceMemberUpdate,
    WorkspaceOut,
    WorkspaceUpdate,
)
from app.services.ai_service import get_ai_provider
from app.services.auth_service import ActorContext
from app.services.insights_service import InsightsService
from app.services.workspace_service import WorkspaceService

router = APIRouter(tags=["workspace-insights-ai"])


@router.get("/workspace", response_model=WorkspaceOut)
def get_workspace(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return WorkspaceService(db).get_workspace(actor.workspace_id)


@router.patch("/workspace", response_model=WorkspaceOut)
def update_workspace(
    payload: WorkspaceUpdate,
    actor: ActorContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return WorkspaceService(db).update_workspace(actor.workspace_id, payload)


@router.get("/workspace/members", response_model=List[WorkspaceMemberOut])
def list_members(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return WorkspaceService(db).list_members(actor.workspace_id)


@router.post(
    "/workspace/members",
    response_model=WorkspaceMemberOut,
    status_code=status.HTTP_201_CREATED,
)
def add_member(
    payload: WorkspaceMemberCreate,
    actor: ActorContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return WorkspaceService(db).add_member(
        actor.workspace_id, actor.role, payload
    )


@router.patch("/workspace/members/{member_id}", response_model=WorkspaceMemberOut)
def update_member(
    member_id: str,
    payload: WorkspaceMemberUpdate,
    actor: ActorContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return WorkspaceService(db).update_member(
        member_id, actor.workspace_id, actor.role, payload
    )


@router.delete(
    "/workspace/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_member(
    member_id: str,
    actor: ActorContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    WorkspaceService(db).delete_member(member_id, actor.workspace_id)


@router.get("/insights", response_model=InsightsOut)
def get_insights(
    days: Optional[int] = Query(default=30, ge=0, le=3650),
    form_id: Optional[str] = Query(default=None),
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return InsightsService(db).get_insights(
        workspace_id=actor.workspace_id, days=days, form_id=form_id
    )


@router.post("/ai/assist", response_model=AIGenerateResponse)
def ai_assist(
    payload: AIGenerateRequest,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return get_ai_provider().generate(payload, db, workspace_id=actor.workspace_id)

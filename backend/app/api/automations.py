from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Body, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor, require_editor
from app.core.database import get_db
from app.schemas.platform import (
    AutomationCreate,
    AutomationExecutionOut,
    AutomationOut,
    AutomationUpdate,
)
from app.services.auth_service import ActorContext
from app.services.automation_service import AutomationService

router = APIRouter(tags=["automations"])


@router.get("/automations", response_model=List[AutomationOut])
def list_automations(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return AutomationService(db).list_automations(actor.workspace_id)


@router.post(
    "/automations", response_model=AutomationOut, status_code=status.HTTP_201_CREATED
)
def create_automation(
    payload: AutomationCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return AutomationService(db).create_automation(actor.workspace_id, payload)


@router.patch("/automations/{automation_id}", response_model=AutomationOut)
def update_automation(
    automation_id: str,
    payload: AutomationUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return AutomationService(db).update_automation(
        automation_id, actor.workspace_id, payload
    )


@router.delete("/automations/{automation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_automation(
    automation_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    AutomationService(db).delete_automation(automation_id, actor.workspace_id)


@router.post("/automations/{automation_id}/run", response_model=AutomationExecutionOut)
def run_automation(
    automation_id: str,
    context: Optional[Dict[str, Any]] = Body(default=None),
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return AutomationService(db).run_automation(
        automation_id, actor.workspace_id, context=context
    )


@router.get(
    "/automations/{automation_id}/executions",
    response_model=List[AutomationExecutionOut],
)
def list_executions(
    automation_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return AutomationService(db).list_executions(automation_id, actor.workspace_id)


@router.post(
    "/automation-executions/{execution_id}/retry",
    response_model=AutomationExecutionOut,
)
def retry_execution(
    execution_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return AutomationService(db).retry_execution(execution_id, actor.workspace_id)

from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor, require_admin
from app.core.database import get_db
from app.schemas.platform import IntegrationLogOut, IntegrationOut, IntegrationUpdate
from app.services.auth_service import ActorContext
from app.services.integration_service import IntegrationService

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("", response_model=List[IntegrationOut])
def list_integrations(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return IntegrationService(db).list_integrations(actor.workspace_id)


@router.patch("/{integration_id}", response_model=IntegrationOut)
def update_integration(
    integration_id: str,
    payload: IntegrationUpdate,
    actor: ActorContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return IntegrationService(db).update_integration(
        integration_id, actor.workspace_id, payload
    )


@router.post("/{integration_id}/test", response_model=IntegrationLogOut)
def test_integration(
    integration_id: str,
    actor: ActorContext = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return IntegrationService(db).test_integration(
        integration_id, actor.workspace_id
    )


@router.get("/{integration_id}/logs", response_model=List[IntegrationLogOut])
def list_integration_logs(
    integration_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return IntegrationService(db).list_logs(integration_id, actor.workspace_id)

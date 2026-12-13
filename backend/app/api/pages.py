from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor, require_editor
from app.core.database import get_db
from app.schemas.platform import LandingPageCreate, LandingPageOut, LandingPageUpdate
from app.services.auth_service import ActorContext
from app.services.landing_page_service import LandingPageService

router = APIRouter(tags=["landing-pages"])


@router.get("/pages", response_model=List[LandingPageOut])
def list_landing_pages(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return LandingPageService(db).list_pages(actor.workspace_id)


@router.post(
    "/pages", response_model=LandingPageOut, status_code=status.HTTP_201_CREATED
)
def create_landing_page(
    payload: LandingPageCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return LandingPageService(db).create_page(actor.workspace_id, payload)


@router.get("/pages/{page_id}", response_model=LandingPageOut)
def get_landing_page(
    page_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return LandingPageService(db).get_page(page_id, actor.workspace_id)


@router.patch("/pages/{page_id}", response_model=LandingPageOut)
def update_landing_page(
    page_id: str,
    payload: LandingPageUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return LandingPageService(db).update_page(
        page_id, actor.workspace_id, payload
    )


@router.delete("/pages/{page_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_landing_page(
    page_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    LandingPageService(db).delete_page(page_id, actor.workspace_id)


@router.get("/public/pages/{slug}", response_model=LandingPageOut)
def get_public_landing_page(slug: str, db: Session = Depends(get_db)):
    return LandingPageService(db).get_public_page(slug)

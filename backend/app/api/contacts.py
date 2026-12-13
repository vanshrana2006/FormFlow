from typing import List, Optional
from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from fastapi.responses import Response as FastAPIResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor, require_editor
from app.api.uploads import read_upload_bounded
from app.core.config import settings
from app.core.database import get_db
from app.schemas.platform import (
    ContactCreate,
    ContactImportResult,
    ContactListCreate,
    ContactListOut,
    ContactListUpdate,
    ContactOut,
    ContactUpdate,
)
from app.services.auth_service import ActorContext
from app.services.contact_service import ContactService

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=List[ContactOut])
def list_contacts(
    search: Optional[str] = Query(default=None),
    list_id: Optional[str] = Query(default=None),
    consent: Optional[bool] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return ContactService(db).list_contacts(
        workspace_id=actor.workspace_id,
        search=search,
        list_id=list_id,
        consent=consent,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def create_contact(
    payload: ContactCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return ContactService(db).create_contact(actor.workspace_id, payload)


@router.get("/export")
def export_contacts_csv(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    csv_text = ContactService(db).export_csv(actor.workspace_id)
    return FastAPIResponse(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="formflow-contacts.csv"'},
    )


@router.post("/import", response_model=ContactImportResult)
async def import_contacts_csv(
    file: UploadFile = File(...),
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    raw = await read_upload_bounded(file, settings.MAX_UPLOAD_BYTES)
    text = raw.decode("utf-8-sig", errors="replace")
    return ContactService(db).import_csv(actor.workspace_id, text)


@router.get("/lists", response_model=List[ContactListOut])
def list_contact_lists(
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return ContactService(db).list_contact_lists(actor.workspace_id)


@router.post(
    "/lists", response_model=ContactListOut, status_code=status.HTTP_201_CREATED
)
def create_contact_list(
    payload: ContactListCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return ContactService(db).create_contact_list(actor.workspace_id, payload)


@router.patch("/lists/{list_id}", response_model=ContactListOut)
def update_contact_list(
    list_id: str,
    payload: ContactListUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return ContactService(db).update_contact_list(
        list_id, actor.workspace_id, payload
    )


@router.delete("/lists/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact_list(
    list_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    ContactService(db).delete_contact_list(list_id, actor.workspace_id)


@router.get("/{contact_id}", response_model=ContactOut)
def get_contact(
    contact_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return ContactService(db).get_contact(contact_id, actor.workspace_id)


@router.patch("/{contact_id}", response_model=ContactOut)
def update_contact(
    contact_id: str,
    payload: ContactUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return ContactService(db).update_contact(
        contact_id, actor.workspace_id, payload
    )


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    contact_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    ContactService(db).delete_contact(contact_id, actor.workspace_id)

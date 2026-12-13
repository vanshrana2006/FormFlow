from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_actor, require_editor
from app.core.database import get_db
from app.schemas.form import FormCreate, FormDetailOut, FormSummaryOut, FormUpdate
from app.schemas.question import (
    FormCommentCreate,
    FormCommentOut,
    FormPageCreate,
    FormPageOut,
    FormPageUpdate,
    LogicRuleCreate,
    LogicRuleOut,
    LogicRuleUpdate,
)
from app.services.auth_service import ActorContext
from app.services.form_service import FormService

router = APIRouter(prefix="/forms", tags=["forms"])


@router.get("", response_model=List[FormSummaryOut])
def list_forms(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    sort_by: str = Query(default="updated_at"),
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return FormService(db).list_forms(
        workspace_id=actor.workspace_id,
        search=search,
        status=status_filter,
        sort_by=sort_by,
    )


@router.post("", response_model=FormDetailOut, status_code=status.HTTP_201_CREATED)
def create_form(
    payload: FormCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).create_form(actor.workspace_id, payload)


@router.get("/{form_id}", response_model=FormDetailOut)
def get_form(
    form_id: str,
    actor: ActorContext = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    return FormService(db).get_form(form_id, workspace_id=actor.workspace_id)


@router.patch("/{form_id}", response_model=FormDetailOut)
def update_form(
    form_id: str,
    payload: FormUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).update_form(form_id, actor.workspace_id, payload)


@router.delete("/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(
    form_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    FormService(db).delete_form(form_id, workspace_id=actor.workspace_id)


@router.post(
    "/{form_id}/duplicate",
    response_model=FormDetailOut,
    status_code=status.HTTP_201_CREATED,
)
def duplicate_form(
    form_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).duplicate_form(form_id, workspace_id=actor.workspace_id)


@router.post("/{form_id}/publish", response_model=FormDetailOut)
def publish_form(
    form_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).publish_form(form_id, workspace_id=actor.workspace_id)


@router.post("/{form_id}/unpublish", response_model=FormDetailOut)
def unpublish_form(
    form_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).unpublish_form(form_id, workspace_id=actor.workspace_id)


# --- Pages ---
@router.post(
    "/{form_id}/pages",
    response_model=FormPageOut,
    status_code=status.HTTP_201_CREATED,
)
def add_page(
    form_id: str,
    payload: FormPageCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).add_page(form_id, actor.workspace_id, payload)


@router.patch("/{form_id}/pages/{page_id}", response_model=FormPageOut)
def update_page(
    form_id: str,
    page_id: str,
    payload: FormPageUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).update_page(form_id, actor.workspace_id, page_id, payload)


@router.delete("/{form_id}/pages/{page_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_page(
    form_id: str,
    page_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    FormService(db).delete_page(form_id, actor.workspace_id, page_id)


# --- Logic Rules ---
@router.post(
    "/{form_id}/logic-rules",
    response_model=LogicRuleOut,
    status_code=status.HTTP_201_CREATED,
)
def add_logic_rule(
    form_id: str,
    payload: LogicRuleCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).add_logic_rule(form_id, actor.workspace_id, payload)


@router.patch("/{form_id}/logic-rules/{rule_id}", response_model=LogicRuleOut)
def update_logic_rule(
    form_id: str,
    rule_id: str,
    payload: LogicRuleUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).update_logic_rule(
        form_id, actor.workspace_id, rule_id, payload
    )


@router.delete(
    "/{form_id}/logic-rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_logic_rule(
    form_id: str,
    rule_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    FormService(db).delete_logic_rule(form_id, actor.workspace_id, rule_id)


# --- Comments ---
@router.post(
    "/{form_id}/comments",
    response_model=FormCommentOut,
    status_code=status.HTTP_201_CREATED,
)
def add_comment(
    form_id: str,
    payload: FormCommentCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).add_comment(form_id, actor.workspace_id, payload)


@router.patch("/{form_id}/comments/{comment_id}/resolve", response_model=FormCommentOut)
def toggle_comment(
    form_id: str,
    comment_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return FormService(db).toggle_comment_resolved(
        form_id, actor.workspace_id, comment_id
    )


@router.delete(
    "/{form_id}/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_comment(
    form_id: str,
    comment_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    FormService(db).delete_comment(form_id, actor.workspace_id, comment_id)

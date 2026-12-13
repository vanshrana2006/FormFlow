from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import require_editor
from app.core.database import get_db
from app.schemas.question import (
    QuestionCreate,
    QuestionOut,
    QuestionReorderRequest,
    QuestionUpdate,
)
from app.services.auth_service import ActorContext
from app.services.question_service import QuestionService

router = APIRouter(tags=["questions"])


@router.post(
    "/forms/{form_id}/questions",
    response_model=QuestionOut,
    status_code=status.HTTP_201_CREATED,
)
def add_question(
    form_id: str,
    payload: QuestionCreate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return QuestionService(db).add_question(form_id, actor.workspace_id, payload)


@router.patch("/questions/{question_id}", response_model=QuestionOut)
def update_question(
    question_id: str,
    payload: QuestionUpdate,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return QuestionService(db).update_question(
        question_id, actor.workspace_id, payload
    )


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: str,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    QuestionService(db).delete_question(question_id, actor.workspace_id)


@router.put("/forms/{form_id}/questions/reorder", response_model=List[QuestionOut])
def reorder_questions(
    form_id: str,
    payload: QuestionReorderRequest,
    actor: ActorContext = Depends(require_editor),
    db: Session = Depends(get_db),
):
    return QuestionService(db).reorder_questions(
        form_id, actor.workspace_id, payload
    )

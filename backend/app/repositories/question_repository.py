from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.question import Question, QuestionOption


class QuestionRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, question_id: str) -> Optional[Question]:
        stmt = (
            select(Question)
            .where(Question.id == question_id)
            .options(selectinload(Question.options))
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def list_by_form_id(self, form_id: str) -> List[Question]:
        stmt = (
            select(Question)
            .where(Question.form_id == form_id)
            .options(selectinload(Question.options))
            .order_by(Question.position.asc())
        )
        return list(self.db.execute(stmt).scalars().all())

    def create(self, question: Question) -> Question:
        self.db.add(question)
        self.db.flush()
        return question

    def delete(self, question: Question) -> None:
        self.db.delete(question)
        self.db.flush()

    def replace_options(
        self, question: Question, options: List[QuestionOption]
    ) -> None:
        question.options.clear()
        self.db.flush()
        for opt in options:
            question.options.append(opt)
        self.db.flush()

import re
from typing import List
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, NotFoundError
from app.core.types import utcnow
from app.models.form import LogicRule
from app.models.question import Question, QuestionOption
from app.repositories.form_repository import FormRepository
from app.repositories.question_repository import QuestionRepository
from app.schemas.common import FormStatus, QuestionType
from app.schemas.question import (
    QuestionCreate,
    QuestionOut,
    QuestionReorderRequest,
    QuestionUpdate,
)
from app.services.validation_service import (
    OPTION_QUESTION_TYPES,
    sanitize_question_settings,
)


def _slugify_value(label: str, index: int) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", label.lower()).strip("_")
    return slug or f"option_{index + 1}"


class QuestionService:
    def __init__(self, db: Session):
        self.db = db
        self.form_repo = FormRepository(db)
        self.question_repo = QuestionRepository(db)

    def add_question(
        self, form_id: str, workspace_id: str, payload: QuestionCreate
    ) -> QuestionOut:
        form = self.form_repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")

        try:
            settings = sanitize_question_settings(payload.type, payload.settings)
        except ValueError as exc:
            raise BadRequestError(str(exc))

        existing = self.question_repo.list_by_form_id(form_id)
        insert_pos = (
            min(payload.position, len(existing))
            if payload.position is not None
            else len(existing)
        )

        for idx, q in enumerate(existing):
            if idx >= insert_pos:
                q.position = idx + 1

        default_page_id = payload.page_id
        if default_page_id:
            if not any(p.id == default_page_id for p in form.pages):
                raise BadRequestError("Target page does not belong to this form.")
        elif form.pages:
            default_page_id = sorted(form.pages, key=lambda p: p.position)[0].id

        question = Question(
            form_id=form_id,
            page_id=default_page_id,
            title=payload.title.strip(),
            description=payload.description,
            type=payload.type.value,
            position=insert_pos,
            required=payload.required,
            settings=settings,
        )

        if payload.type in OPTION_QUESTION_TYPES:
            raw_options = payload.options
            if not raw_options:
                default_labels = (
                    ["Choice A", "Choice B", "Choice C"]
                    if payload.type == QuestionType.RANKING
                    else ["Option 1", "Option 2"]
                )
                for i, lbl in enumerate(default_labels):
                    question.options.append(
                        QuestionOption(
                            label=lbl,
                            value=f"option_{i + 1}",
                            position=i,
                        )
                    )
            else:
                used_values = set()
                for i, opt in enumerate(raw_options):
                    val = (opt.value or "").strip() or _slugify_value(opt.label, i)
                    while val in used_values:
                        val = f"{val}_{i + 1}"
                    used_values.add(val)
                    question.options.append(
                        QuestionOption(
                            label=opt.label.strip(),
                            value=val,
                            position=opt.position if opt.position is not None else i,
                        )
                    )

        self.question_repo.create(question)
        form.updated_at = utcnow()
        self.db.commit()
        refreshed = self.question_repo.get_by_id(question.id)
        return QuestionOut.model_validate(refreshed)

    def update_question(
        self, question_id: str, workspace_id: str, payload: QuestionUpdate
    ) -> QuestionOut:
        question = self.question_repo.get_by_id(question_id)
        if not question:
            raise NotFoundError("Question not found")
        form = self.form_repo.get_by_id(question.form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Question not found")

        target_type = payload.type or QuestionType(question.type)

        if payload.title is not None:
            question.title = payload.title.strip()
        if payload.description is not None:
            question.description = payload.description
        if payload.required is not None:
            question.required = payload.required
        if payload.page_id is not None:
            if not any(p.id == payload.page_id for p in form.pages):
                raise BadRequestError("Target page does not belong to this form.")
            question.page_id = payload.page_id

        if payload.type is not None and payload.type.value != question.type:
            question.type = payload.type.value
            raw_settings = payload.settings if payload.settings is not None else {}
            try:
                question.settings = sanitize_question_settings(target_type, raw_settings)
            except ValueError as exc:
                raise BadRequestError(str(exc))

            if target_type in OPTION_QUESTION_TYPES:
                if payload.options is None and len(question.options) == 0:
                    self.question_repo.replace_options(
                        question,
                        [
                            QuestionOption(label="Option 1", value="option_1", position=0),
                            QuestionOption(label="Option 2", value="option_2", position=1),
                        ],
                    )
            else:
                self.question_repo.replace_options(question, [])
        elif payload.settings is not None:
            try:
                question.settings = sanitize_question_settings(target_type, payload.settings)
            except ValueError as exc:
                raise BadRequestError(str(exc))

        if payload.options is not None:
            if target_type not in OPTION_QUESTION_TYPES:
                raise BadRequestError(
                    "Options are only supported for choice and ranking question types."
                )
            if len(payload.options) == 0:
                raise BadRequestError("Choice questions must have at least one option.")

            new_options: List[QuestionOption] = []
            used_values = set()
            for i, opt in enumerate(payload.options):
                label = opt.label.strip()
                if not label:
                    raise BadRequestError("Option label cannot be empty.")
                val = (opt.value or "").strip() or _slugify_value(label, i)
                while val in used_values:
                    val = f"{val}_{i + 1}"
                used_values.add(val)
                new_options.append(
                    QuestionOption(
                        label=label,
                        value=val,
                        position=opt.position if opt.position is not None else i,
                    )
                )
            self.question_repo.replace_options(question, new_options)

        question.updated_at = utcnow()
        form.updated_at = utcnow()

        self.db.commit()
        refreshed = self.question_repo.get_by_id(question.id)
        return QuestionOut.model_validate(refreshed)

    def delete_question(self, question_id: str, workspace_id: str) -> None:
        question = self.question_repo.get_by_id(question_id)
        if not question:
            raise NotFoundError("Question not found")
        form = self.form_repo.get_by_id(question.form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Question not found")

        form_id = question.form_id
        # Remove dangling jump rules targeting the deleted question
        self.db.execute(
            delete(LogicRule).where(
                LogicRule.form_id == form_id,
                LogicRule.target_question_id == question_id,
            )
        )
        self.question_repo.delete(question)

        remaining = self.question_repo.list_by_form_id(form_id)
        for idx, q in enumerate(remaining):
            q.position = idx

        # Prevent a published form from becoming empty and unusable publicly
        if len(remaining) == 0 and form.status == FormStatus.PUBLISHED.value:
            form.status = FormStatus.DRAFT.value

        form.updated_at = utcnow()
        self.db.commit()

    def reorder_questions(
        self, form_id: str, workspace_id: str, payload: QuestionReorderRequest
    ) -> List[QuestionOut]:
        form = self.form_repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")

        questions = self.question_repo.list_by_form_id(form_id)
        existing_map = {q.id: q for q in questions}

        if len(payload.question_ids) != len(existing_map) or set(payload.question_ids) != set(
            existing_map.keys()
        ):
            raise BadRequestError(
                "question_ids must contain every question ID of this form exactly once."
            )

        for idx, q_id in enumerate(payload.question_ids):
            existing_map[q_id].position = idx
            existing_map[q_id].updated_at = utcnow()

        form.updated_at = utcnow()
        self.db.commit()

        reordered = self.question_repo.list_by_form_id(form_id)
        return [QuestionOut.model_validate(q) for q in reordered]

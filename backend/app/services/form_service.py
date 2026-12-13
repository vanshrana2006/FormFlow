import secrets
import string
from typing import List, Optional
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, NotFoundError
from app.core.types import utcnow
from app.models.form import (
    Form,
    FormComment,
    FormPage,
    LogicRule,
    default_form_settings,
    default_theme,
    default_welcome_screen,
)
from app.models.question import Question, QuestionOption
from app.repositories.form_repository import FormRepository
from app.schemas.common import FormStatus
from app.schemas.form import FormCreate, FormDetailOut, FormSummaryOut, FormUpdate, PublicFormOut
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
from app.services.logic_service import validate_logic_rule_target


_ALPHABET = string.ascii_lowercase + string.digits


def _generate_share_id(length: int = 8) -> str:
    return "".join(secrets.choice(_ALPHABET) for _ in range(length))


def _merge_defaults(raw: Optional[dict], defaults_fn) -> dict:
    base = defaults_fn()
    if raw:
        base.update({k: v for k, v in raw.items() if v is not None or k in base})
    return base


class FormService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = FormRepository(db)

    def list_forms(
        self,
        workspace_id: str,
        search: Optional[str] = None,
        status: Optional[str] = None,
        sort_by: str = "updated_at",
    ) -> List[FormSummaryOut]:
        rows = self.repo.list_with_counts(
            workspace_id=workspace_id, search=search, status=status, sort_by=sort_by
        )
        results: List[FormSummaryOut] = []
        for form, q_count, r_count in rows:
            results.append(
                FormSummaryOut(
                    id=form.id,
                    workspace_id=form.workspace_id,
                    title=form.title,
                    description=form.description,
                    status=FormStatus(form.status),
                    share_id=form.share_id,
                    theme=_merge_defaults(form.theme, default_theme),
                    welcome_screen=_merge_defaults(
                        form.welcome_screen, default_welcome_screen
                    ),
                    settings=_merge_defaults(form.settings, default_form_settings),
                    thank_you_message=form.thank_you_message,
                    question_count=q_count,
                    response_count=r_count,
                    created_at=form.created_at,
                    updated_at=form.updated_at,
                )
            )
        return results

    def get_form(self, form_id: str, workspace_id: str) -> FormDetailOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        response_count = self.repo.count_responses(form.id)
        return self._to_detail(form, response_count)

    def create_form(self, workspace_id: str, payload: FormCreate) -> FormDetailOut:
        theme_dict = payload.theme.model_dump() if payload.theme else default_theme()
        welcome_dict = (
            payload.welcome_screen.model_dump()
            if payload.welcome_screen
            else default_welcome_screen()
        )
        settings_dict = (
            payload.settings.model_dump()
            if payload.settings
            else default_form_settings()
        )
        form = Form(
            workspace_id=workspace_id,
            title=payload.title,
            description=payload.description,
            status=FormStatus.DRAFT.value,
            theme=theme_dict,
            welcome_screen=welcome_dict,
            settings=settings_dict,
            thank_you_message=payload.thank_you_message
            or "Thank you for completing this form!",
        )
        form.pages.append(FormPage(title="Page 1", position=0))
        self.repo.create(form)
        self.db.commit()
        created = self.repo.get_by_id(form.id, workspace_id=workspace_id)
        return self._to_detail(created, 0)

    def update_form(
        self, form_id: str, workspace_id: str, payload: FormUpdate
    ) -> FormDetailOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")

        if payload.title is not None:
            form.title = payload.title
        if payload.description is not None:
            form.description = payload.description
        if payload.theme is not None:
            form.theme = payload.theme.model_dump()
        if payload.welcome_screen is not None:
            form.welcome_screen = payload.welcome_screen.model_dump()
        if payload.settings is not None:
            form.settings = payload.settings.model_dump()
        if payload.thank_you_message is not None:
            form.thank_you_message = payload.thank_you_message

        form.updated_at = utcnow()
        self.db.commit()
        refreshed = self.repo.get_by_id(form.id, workspace_id=workspace_id)
        response_count = self.repo.count_responses(form.id)
        return self._to_detail(refreshed, response_count)

    def delete_form(self, form_id: str, workspace_id: str) -> None:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        self.repo.delete(form)
        self.db.commit()

    def duplicate_form(self, form_id: str, workspace_id: str) -> FormDetailOut:
        source = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not source:
            raise NotFoundError("Form not found")

        copy_form = Form(
            workspace_id=workspace_id,
            title=f"{source.title} (Copy)",
            description=source.description,
            status=FormStatus.DRAFT.value,
            share_id=None,
            theme=_merge_defaults(source.theme, default_theme),
            welcome_screen=_merge_defaults(
                source.welcome_screen, default_welcome_screen
            ),
            settings=_merge_defaults(source.settings, default_form_settings),
            thank_you_message=source.thank_you_message,
        )

        page_map = {}
        for page in sorted(source.pages, key=lambda p: p.position):
            new_page = FormPage(
                title=page.title,
                description=page.description,
                position=page.position,
            )
            copy_form.pages.append(new_page)
            page_map[page.id] = new_page

        self.repo.create(copy_form)
        self.db.flush()

        question_map = {}
        for q in sorted(source.questions, key=lambda x: x.position):
            mapped_page = page_map.get(q.page_id) if q.page_id else None
            new_q = Question(
                form_id=copy_form.id,
                page_id=mapped_page.id if mapped_page else None,
                title=q.title,
                description=q.description,
                type=q.type,
                position=q.position,
                required=q.required,
                settings=dict(q.settings or {}),
            )
            for opt in sorted(q.options, key=lambda x: x.position):
                new_q.options.append(
                    QuestionOption(
                        label=opt.label,
                        value=opt.value,
                        position=opt.position,
                    )
                )
            copy_form.questions.append(new_q)
            question_map[q.id] = new_q

        self.db.flush()

        for rule in sorted(source.logic_rules, key=lambda r: r.position):
            new_src = question_map.get(rule.source_question_id)
            if not new_src:
                continue
            new_tgt = (
                question_map.get(rule.target_question_id)
                if rule.target_question_id
                else None
            )
            if rule.action_type == "jump_to_question" and not new_tgt:
                continue
            copy_form.logic_rules.append(
                LogicRule(
                    form_id=copy_form.id,
                    source_question_id=new_src.id,
                    condition_operator=rule.condition_operator,
                    condition_value=rule.condition_value,
                    action_type=rule.action_type,
                    target_question_id=new_tgt.id if new_tgt else None,
                    target_url=rule.target_url,
                    position=rule.position,
                )
            )

        self.db.commit()
        refreshed = self.repo.get_by_id(copy_form.id, workspace_id=workspace_id)
        return self._to_detail(refreshed, 0)

    def publish_form(self, form_id: str, workspace_id: str) -> FormDetailOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        if len(form.questions) == 0:
            raise BadRequestError("Add at least one question before publishing.")

        if not form.share_id:
            candidate = _generate_share_id()
            while self.repo.get_by_share_id(candidate) is not None:
                candidate = _generate_share_id()
            res = self.db.execute(
                update(Form)
                .where(Form.id == form.id, Form.share_id.is_(None))
                .values(
                    share_id=candidate,
                    status=FormStatus.PUBLISHED.value,
                    updated_at=utcnow(),
                )
            )
            self.db.commit()
            self.db.expire_all()
            if res.rowcount == 0:
                self.db.execute(
                    update(Form)
                    .where(Form.id == form.id)
                    .values(status=FormStatus.PUBLISHED.value, updated_at=utcnow())
                )
                self.db.commit()
                self.db.expire_all()
        else:
            form.status = FormStatus.PUBLISHED.value
            form.updated_at = utcnow()
            self.db.commit()
        refreshed = self.repo.get_by_id(form.id, workspace_id=workspace_id)
        response_count = self.repo.count_responses(form.id)
        return self._to_detail(refreshed, response_count)

    def unpublish_form(self, form_id: str, workspace_id: str) -> FormDetailOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")

        form.status = FormStatus.DRAFT.value
        form.updated_at = utcnow()
        self.db.commit()
        refreshed = self.repo.get_by_id(form.id, workspace_id=workspace_id)
        response_count = self.repo.count_responses(form.id)
        return self._to_detail(refreshed, response_count)

    def get_public_form(self, share_id: str) -> PublicFormOut:
        form = self.repo.get_by_share_id(share_id)
        if not form or form.status != FormStatus.PUBLISHED.value:
            raise NotFoundError("This form is unavailable or no longer published.")
        form.theme = _merge_defaults(form.theme, default_theme)
        form.welcome_screen = _merge_defaults(form.welcome_screen, default_welcome_screen)
        form.settings = _merge_defaults(form.settings, default_form_settings)
        return PublicFormOut.model_validate(form)

    # --- Pages ---
    def add_page(
        self, form_id: str, workspace_id: str, payload: FormPageCreate
    ) -> FormPageOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        next_pos = len(form.pages)
        page = FormPage(
            form_id=form.id,
            title=payload.title.strip(),
            description=payload.description,
            position=next_pos,
        )
        self.db.add(page)
        form.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(page)
        return FormPageOut.model_validate(page)

    def update_page(
        self, form_id: str, workspace_id: str, page_id: str, payload: FormPageUpdate
    ) -> FormPageOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        page = next((p for p in form.pages if p.id == page_id), None)
        if not page:
            raise NotFoundError("Page not found")
        if payload.title is not None:
            page.title = payload.title.strip()
        if payload.description is not None:
            page.description = payload.description
        if payload.position is not None:
            page.position = payload.position
        page.updated_at = utcnow()
        form.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(page)
        return FormPageOut.model_validate(page)

    def delete_page(self, form_id: str, workspace_id: str, page_id: str) -> None:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        if len(form.pages) <= 1:
            raise BadRequestError("A form must have at least one page.")
        page = next((p for p in form.pages if p.id == page_id), None)
        if not page:
            raise NotFoundError("Page not found")
        fallback_page = next((p for p in form.pages if p.id != page_id), None)
        for q in form.questions:
            if q.page_id == page_id:
                q.page_id = fallback_page.id if fallback_page else None
        self.db.delete(page)
        self.db.flush()
        remaining = sorted(
            [p for p in form.pages if p.id != page_id], key=lambda x: x.position
        )
        for idx, p in enumerate(remaining):
            p.position = idx
        form.updated_at = utcnow()
        self.db.commit()

    # --- Logic Rules ---
    def add_logic_rule(
        self, form_id: str, workspace_id: str, payload: LogicRuleCreate
    ) -> LogicRuleOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        err = validate_logic_rule_target(
            form.questions,
            payload.source_question_id,
            payload.action_type.value,
            payload.target_question_id,
            payload.target_url,
        )
        if err:
            raise BadRequestError(err)

        rule = LogicRule(
            form_id=form.id,
            source_question_id=payload.source_question_id,
            condition_operator=payload.condition_operator.value,
            condition_value=payload.condition_value,
            action_type=payload.action_type.value,
            target_question_id=payload.target_question_id
            if payload.action_type.value == "jump_to_question"
            else None,
            target_url=payload.target_url
            if payload.action_type.value == "redirect_url"
            else None,
            position=len(form.logic_rules),
        )
        self.db.add(rule)
        form.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(rule)
        return LogicRuleOut.model_validate(rule)

    def update_logic_rule(
        self, form_id: str, workspace_id: str, rule_id: str, payload: LogicRuleUpdate
    ) -> LogicRuleOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        rule = next((r for r in form.logic_rules if r.id == rule_id), None)
        if not rule:
            raise NotFoundError("Logic rule not found")

        src_q = payload.source_question_id or rule.source_question_id
        act_type = (
            payload.action_type.value if payload.action_type else rule.action_type
        )
        tgt_q = (
            payload.target_question_id
            if payload.target_question_id is not None
            else rule.target_question_id
        )
        tgt_url = (
            payload.target_url if payload.target_url is not None else rule.target_url
        )

        err = validate_logic_rule_target(
            form.questions, src_q, act_type, tgt_q, tgt_url
        )
        if err:
            raise BadRequestError(err)

        rule.source_question_id = src_q
        if payload.condition_operator is not None:
            rule.condition_operator = payload.condition_operator.value
        if payload.condition_value is not None:
            rule.condition_value = payload.condition_value
        rule.action_type = act_type
        rule.target_question_id = tgt_q if act_type == "jump_to_question" else None
        rule.target_url = tgt_url if act_type == "redirect_url" else None
        if payload.position is not None:
            rule.position = payload.position

        form.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(rule)
        return LogicRuleOut.model_validate(rule)

    def delete_logic_rule(
        self, form_id: str, workspace_id: str, rule_id: str
    ) -> None:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        rule = next((r for r in form.logic_rules if r.id == rule_id), None)
        if not rule:
            raise NotFoundError("Logic rule not found")
        self.db.delete(rule)
        form.updated_at = utcnow()
        self.db.commit()

    # --- Comments ---
    def add_comment(
        self, form_id: str, workspace_id: str, payload: FormCommentCreate
    ) -> FormCommentOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        comment = FormComment(
            form_id=form.id,
            question_id=payload.question_id,
            author_name=payload.author_name.strip(),
            content=payload.content.strip(),
        )
        self.db.add(comment)
        self.db.commit()
        self.db.refresh(comment)
        return FormCommentOut.model_validate(comment)

    def toggle_comment_resolved(
        self, form_id: str, workspace_id: str, comment_id: str
    ) -> FormCommentOut:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        comment = next((c for c in form.comments if c.id == comment_id), None)
        if not comment:
            raise NotFoundError("Comment not found")
        comment.resolved = not comment.resolved
        self.db.commit()
        self.db.refresh(comment)
        return FormCommentOut.model_validate(comment)

    def delete_comment(
        self, form_id: str, workspace_id: str, comment_id: str
    ) -> None:
        form = self.repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        comment = next((c for c in form.comments if c.id == comment_id), None)
        if not comment:
            raise NotFoundError("Comment not found")
        self.db.delete(comment)
        self.db.commit()

    @staticmethod
    def _to_detail(form: Form, response_count: int) -> FormDetailOut:
        form.theme = _merge_defaults(form.theme, default_theme)
        form.welcome_screen = _merge_defaults(
            form.welcome_screen, default_welcome_screen
        )
        form.settings = _merge_defaults(form.settings, default_form_settings)
        detail = FormDetailOut.model_validate(form)
        detail.response_count = response_count
        return detail

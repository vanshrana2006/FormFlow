import csv
import io
from collections import Counter
from typing import Any, Dict, List, Optional
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, NotFoundError, SubmissionValidationError
from app.core.security import sanitize_csv_cell
from app.models.response import Answer, Response
from app.repositories.form_repository import FormRepository
from app.repositories.response_repository import ResponseRepository
from app.schemas.common import FormStatus, QuestionType
from app.schemas.response import (
    FormAnalyticsOut,
    OptionCountStat,
    QuestionAnalyticsOut,
    RatingDistributionStat,
    ResponseOut,
    ResponseSubmitOut,
    ResponseSubmitRequest,
    TrendPointOut,
)
from app.services.automation_service import AutomationService
from app.services.contact_service import ContactService
from app.services.integration_service import IntegrationService
from app.services.logic_service import compute_active_question_path
from app.services.validation_service import validate_submission_answers


class ResponseService:
    def __init__(self, db: Session):
        self.db = db
        self.form_repo = FormRepository(db)
        self.response_repo = ResponseRepository(db)

    def submit_public_response(
        self, share_id: str, payload: ResponseSubmitRequest
    ) -> ResponseSubmitOut:
        form = self.form_repo.get_by_share_id(share_id)
        if not form or form.status != FormStatus.PUBLISHED.value:
            raise NotFoundError("This form is unavailable or no longer published.")

        ordered_questions = sorted(form.questions, key=lambda q: q.position)
        if len(ordered_questions) == 0:
            raise BadRequestError("This form has no questions to submit.")

        # Idempotent double-submit protection
        client_sub_id = getattr(payload, "client_submission_id", None)
        if client_sub_id:
            existing_resp = self.db.execute(
                select(Response).where(
                    Response.form_id == form.id,
                    Response.client_submission_id == client_sub_id,
                )
            ).scalar_one_or_none()
            if existing_resp:
                return ResponseSubmitOut(
                    id=existing_resp.id,
                    form_id=form.id,
                    submitted_at=existing_resp.submitted_at,
                    completion_status=existing_resp.completion_status,
                    thank_you_message=form.thank_you_message,
                    redirect_url=(form.settings or {}).get("redirect_url"),
                )

        submitted_raw_map = {item.question_id: item.value for item in payload.answers}

        active_questions, logic_redirect_url = compute_active_question_path(
            ordered_questions,
            form.logic_rules,
            submitted_raw_map,
        )

        normalized_map, errors = validate_submission_answers(
            active_questions, payload.answers
        )
        if errors:
            raise SubmissionValidationError(errors=errors)

        response = Response(
            form_id=form.id,
            client_submission_id=client_sub_id,
            completion_status="completed",
        )
        for q in active_questions:
            if q.id in normalized_map:
                response.answers.append(
                    Answer(
                        question_id=q.id,
                        answer_value=normalized_map[q.id],
                    )
                )

        try:
            self.response_repo.create(response)
        except IntegrityError:
            self.db.rollback()
            if client_sub_id:
                existing_resp = self.db.execute(
                    select(Response).where(
                        Response.form_id == form.id,
                        Response.client_submission_id == client_sub_id,
                    )
                ).scalar_one_or_none()
                if existing_resp:
                    return ResponseSubmitOut(
                        id=existing_resp.id,
                        form_id=form.id,
                        submitted_at=existing_resp.submitted_at,
                        completion_status=existing_resp.completion_status,
                        thank_you_message=form.thank_you_message,
                        redirect_url=(form.settings or {}).get("redirect_url"),
                    )
            raise

        contact = ContactService(self.db).sync_contact_from_submission(
            form, normalized_map
        )
        AutomationService(self.db).trigger_for_form_submission(
            form.id,
            form.title,
            response.id,
            contact,
            normalized_map,
            workspace_id=form.workspace_id,
        )
        IntegrationService(self.db).dispatch_submission(
            form.id,
            form.title,
            response.id,
            normalized_map,
            workspace_id=form.workspace_id,
        )

        self.db.commit()
        self.db.refresh(response)

        form_redirect = (form.settings or {}).get("redirect_url")
        return ResponseSubmitOut(
            id=response.id,
            form_id=form.id,
            submitted_at=response.submitted_at,
            completion_status=response.completion_status,
            thank_you_message=form.thank_you_message,
            redirect_url=logic_redirect_url or form_redirect,
        )

    def list_responses(
        self,
        form_id: str,
        workspace_id: str,
        limit: Optional[int] = None,
        offset: int = 0,
    ) -> List[ResponseOut]:
        form = self.form_repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        responses = self.response_repo.list_by_form_id(
            form_id, limit=limit, offset=offset
        )
        return [ResponseOut.model_validate(r) for r in responses]

    def get_response(
        self, form_id: str, workspace_id: str, response_id: str
    ) -> ResponseOut:
        form = self.form_repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")
        response = self.response_repo.get_by_id(form_id, response_id)
        if not response:
            raise NotFoundError("Response not found")
        return ResponseOut.model_validate(response)

    def get_analytics(self, form_id: str, workspace_id: str) -> FormAnalyticsOut:
        form = self.form_repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")

        responses = self.response_repo.list_by_form_id(form_id)
        total_responses = len(responses)
        completed_responses = sum(
            1 for r in responses if r.completion_status == "completed"
        )
        completion_rate = (
            round((completed_responses / total_responses) * 100.0, 1)
            if total_responses > 0
            else 0.0
        )
        last_submitted_at = responses[0].submitted_at if responses else None

        daily_counts = Counter(
            r.submitted_at.date().isoformat()
            for r in responses
            if r.submitted_at is not None
        )
        daily_trend = [
            TrendPointOut(date=d, count=c) for d, c in sorted(daily_counts.items())
        ]

        answers_by_question: Dict[str, List[Any]] = {}
        for resp in responses:
            for ans in resp.answers:
                if ans.answer_value is not None:
                    answers_by_question.setdefault(ans.question_id, []).append(
                        ans.answer_value
                    )

        question_stats: List[QuestionAnalyticsOut] = []
        for q in sorted(form.questions, key=lambda x: x.position):
            vals = answers_by_question.get(q.id, [])
            total_answers = len(vals)
            q_type = QuestionType(q.type)

            stat = QuestionAnalyticsOut(
                question_id=q.id,
                title=q.title,
                type=q.type,
                required=q.required,
                total_answers=total_answers,
            )

            if q_type in (
                QuestionType.MULTIPLE_CHOICE,
                QuestionType.DROPDOWN,
                QuestionType.PICTURE_CHOICE,
            ):
                counts = Counter(str(v) for v in vals)
                for opt in sorted(q.options, key=lambda o: o.position):
                    c = counts.get(opt.value, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.option_counts.append(
                        OptionCountStat(
                            label=opt.label, value=opt.value, count=c, percentage=pct
                        )
                    )

            elif q_type == QuestionType.CHECKBOX:
                flat_vals: List[str] = []
                for v in vals:
                    if isinstance(v, list):
                        flat_vals.extend(str(item) for item in v)
                counts = Counter(flat_vals)
                for opt in sorted(q.options, key=lambda o: o.position):
                    c = counts.get(opt.value, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.option_counts.append(
                        OptionCountStat(
                            label=opt.label, value=opt.value, count=c, percentage=pct
                        )
                    )

            elif q_type == QuestionType.RANKING:
                first_picks = Counter(
                    str(v[0]) for v in vals if isinstance(v, list) and len(v) > 0
                )
                for opt in sorted(q.options, key=lambda o: o.position):
                    c = first_picks.get(opt.value, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.option_counts.append(
                        OptionCountStat(
                            label=f"{opt.label} (#1 pick)",
                            value=opt.value,
                            count=c,
                            percentage=pct,
                        )
                    )

            elif q_type == QuestionType.YES_NO:
                counts = Counter(str(v).lower() for v in vals)
                yes_label = str((q.settings or {}).get("yes_label") or "Yes")
                no_label = str((q.settings or {}).get("no_label") or "No")
                for val_key, lbl in [("yes", yes_label), ("no", no_label)]:
                    c = counts.get(val_key, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.option_counts.append(
                        OptionCountStat(
                            label=lbl, value=val_key, count=c, percentage=pct
                        )
                    )

            elif q_type == QuestionType.LEGAL:
                counts = Counter(str(v).lower() for v in vals)
                for val_key, lbl in [("accepted", "Accepted"), ("declined", "Declined")]:
                    c = counts.get(val_key, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.option_counts.append(
                        OptionCountStat(
                            label=lbl, value=val_key, count=c, percentage=pct
                        )
                    )

            elif q_type in (QuestionType.RATING, QuestionType.OPINION_SCALE):
                if q_type == QuestionType.RATING:
                    min_s, scale = 1, int((q.settings or {}).get("rating_scale") or 5)
                else:
                    min_s = int((q.settings or {}).get("min_value") or 1)
                    scale = int((q.settings or {}).get("max_value") or 10)
                stat.rating_scale = scale
                int_vals = [int(v) for v in vals if isinstance(v, (int, float))]
                if int_vals:
                    stat.average_rating = round(sum(int_vals) / len(int_vals), 2)
                counts = Counter(int_vals)
                for score in range(min_s, scale + 1):
                    c = counts.get(score, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.rating_distribution.append(
                        RatingDistributionStat(rating=score, count=c, percentage=pct)
                    )

            elif q_type == QuestionType.NPS:
                stat.rating_scale = 10
                int_vals = [int(v) for v in vals if isinstance(v, (int, float))]
                if int_vals:
                    stat.average_rating = round(sum(int_vals) / len(int_vals), 2)
                    promoters = sum(1 for s in int_vals if s >= 9)
                    passives = sum(1 for s in int_vals if 7 <= s <= 8)
                    detractors = sum(1 for s in int_vals if s <= 6)
                    stat.promoters = promoters
                    stat.passives = passives
                    stat.detractors = detractors
                    stat.nps_score = round(
                        ((promoters - detractors) / len(int_vals)) * 100.0, 1
                    )
                counts = Counter(int_vals)
                for score in range(0, 11):
                    c = counts.get(score, 0)
                    pct = round((c / total_answers) * 100.0, 1) if total_answers > 0 else 0.0
                    stat.rating_distribution.append(
                        RatingDistributionStat(rating=score, count=c, percentage=pct)
                    )

            elif q_type == QuestionType.NUMBER:
                nums = [
                    float(v)
                    for v in vals
                    if isinstance(v, (int, float)) and not isinstance(v, bool)
                ]
                if nums:
                    stat.min_number = min(nums)
                    stat.max_number = max(nums)
                    stat.average_number = round(sum(nums) / len(nums), 2)
                stat.sample_values = vals[:10]

            else:
                stat.sample_values = [self._format_answer_text(q, v) for v in vals[:10]]

            question_stats.append(stat)

        return FormAnalyticsOut(
            form_id=form.id,
            form_title=form.title,
            total_responses=total_responses,
            completed_responses=completed_responses,
            completion_rate=completion_rate,
            last_submitted_at=last_submitted_at,
            daily_trend=daily_trend,
            questions=question_stats,
        )

    def export_responses_csv(self, form_id: str, workspace_id: str) -> str:
        form = self.form_repo.get_by_id(form_id, workspace_id=workspace_id)
        if not form:
            raise NotFoundError("Form not found")

        questions = sorted(form.questions, key=lambda q: q.position)
        responses = self.response_repo.list_by_form_id(form_id)

        buffer = io.StringIO()
        writer = csv.writer(buffer)

        headers = ["Response ID", "Submitted At", "Status"] + [
            sanitize_csv_cell(q.title) for q in questions
        ]
        writer.writerow(headers)

        for resp in responses:
            ans_map = {ans.question_id: ans.answer_value for ans in resp.answers}
            row = [
                resp.id,
                resp.submitted_at.isoformat() if resp.submitted_at else "",
                resp.completion_status,
            ]
            for q in questions:
                val = ans_map.get(q.id)
                row.append(sanitize_csv_cell(self._format_answer_text(q, val)))
            writer.writerow(row)

        return buffer.getvalue()

    @staticmethod
    def _format_answer_text(question, val: Any) -> str:
        if val is None:
            return ""
        option_map = {opt.value: opt.label for opt in question.options}
        if isinstance(val, list):
            return ", ".join(option_map.get(str(item), str(item)) for item in val)
        if isinstance(val, dict):
            if "filename" in val:
                return str(val.get("filename") or "")
            if "street" in val:
                parts = [
                    val.get("street"),
                    val.get("city"),
                    val.get("state"),
                    val.get("postal_code"),
                    val.get("country"),
                ]
                return ", ".join(str(p) for p in parts if p)
            return "; ".join(f"{k}: {v}" for k, v in val.items())
        if str(val) in option_map:
            return option_map[str(val)]
        return str(val)

from abc import ABC, abstractmethod
from typing import Optional
from sqlalchemy.orm import Session

from app.core.config import settings
from app.schemas.platform import (
    AIGeneratedQuestionDraft,
    AIGenerateRequest,
    AIGenerateResponse,
)
from app.services.response_service import ResponseService


class AIProvider(ABC):
    @abstractmethod
    def generate(
        self, request: AIGenerateRequest, db: Session, workspace_id: str
    ) -> AIGenerateResponse:
        raise NotImplementedError


class LocalTemplateAIProvider(AIProvider):
    """Deterministic local template and rule-based assistant requiring zero external API keys."""

    def generate(
        self, request: AIGenerateRequest, db: Session, workspace_id: str
    ) -> AIGenerateResponse:
        prompt_lower = request.prompt.lower()
        external_ok = bool(settings.AI_PROVIDER_API_KEY)

        if request.mode == "summarize_responses":
            if not request.form_id:
                return AIGenerateResponse(
                    provider_mode="local_deterministic",
                    external_llm_configured=external_ok,
                    message=(
                        "External LLM summarization is not configured (AI_PROVIDER_API_KEY unset). "
                        "Select a form to compute deterministic database summary metrics."
                    ),
                )
            analytics = ResponseService(db).get_analytics(
                request.form_id, workspace_id=workspace_id
            )
            if analytics.total_responses == 0:
                return AIGenerateResponse(
                    provider_mode="local_deterministic",
                    external_llm_configured=external_ok,
                    message=(
                        "No persisted responses yet to summarize. External LLM synthesis requires "
                        "AI_PROVIDER_API_KEY."
                    ),
                )
            points = [
                f"Total persisted responses: {analytics.total_responses} ({analytics.completion_rate}% completion rate)."
            ]
            for q in analytics.questions:
                if q.average_rating is not None:
                    points.append(
                        f"'{q.title}': average score {q.average_rating}/{q.rating_scale or 5} across {q.total_answers} answer(s)."
                    )
                elif q.nps_score is not None:
                    points.append(
                        f"'{q.title}': NPS {q.nps_score} ({q.promoters} promoters, {q.passives} passives, {q.detractors} detractors)."
                    )
                elif q.option_counts:
                    top = max(q.option_counts, key=lambda o: o.count)
                    points.append(
                        f"'{q.title}': top selection '{top.label}' ({top.count} responses, {top.percentage}%)."
                    )
            return AIGenerateResponse(
                provider_mode="local_deterministic",
                external_llm_configured=external_ok,
                message=(
                    "Computed deterministic summary from persisted database metrics. "
                    + (
                        "External AI provider configured."
                        if external_ok
                        else "Natural-language LLM theme synthesis is unconfigured (AI_PROVIDER_API_KEY not set)."
                    )
                ),
                summary_points=points,
            )

        if request.mode == "improve_wording":
            cleaned = request.prompt.strip().rstrip(".")
            if not cleaned.endswith("?"):
                cleaned = f"{cleaned}?"
            improved = cleaned[0].upper() + cleaned[1:]
            return AIGenerateResponse(
                provider_mode="local_deterministic",
                external_llm_configured=external_ok,
                message="Applied deterministic clarity formatting (local template mode).",
                suggested_title=improved,
                suggested_description="Keep your answer brief and specific.",
            )

        # generate_form or suggest_questions using deterministic domain templates
        if any(k in prompt_lower for k in ("job", "hire", "recruit", "candidate", "engineer")):
            return AIGenerateResponse(
                provider_mode="local_deterministic",
                external_llm_configured=external_ok,
                message="Generated from local Recruitment template (no paid AI key required).",
                suggested_title="Candidate Application Form",
                suggested_description="Apply for an open role on our team.",
                questions=[
                    AIGeneratedQuestionDraft(title="What is your full name?", type="short_text", required=True),
                    AIGeneratedQuestionDraft(title="What is your email address?", type="email", required=True),
                    AIGeneratedQuestionDraft(title="Share your portfolio or LinkedIn URL", type="website", required=False),
                    AIGeneratedQuestionDraft(
                        title="Which role are you applying for?",
                        type="dropdown",
                        required=True,
                        options=["Fullstack Engineer", "Frontend Engineer", "Backend Engineer", "Product Designer"],
                    ),
                    AIGeneratedQuestionDraft(title="Years of relevant experience", type="number", required=True),
                    AIGeneratedQuestionDraft(title="Tell us about a project you're proud of", type="long_text", required=False),
                ],
            )

        if any(k in prompt_lower for k in ("nps", "feedback", "satisfaction", "survey", "customer")):
            return AIGenerateResponse(
                provider_mode="local_deterministic",
                external_llm_configured=external_ok,
                message="Generated from local Customer Feedback template (no paid AI key required).",
                suggested_title="Customer Experience Survey",
                suggested_description="Help us improve by sharing honest feedback.",
                questions=[
                    AIGeneratedQuestionDraft(title="How likely are you to recommend us to a colleague?", type="nps", required=True),
                    AIGeneratedQuestionDraft(title="How would you rate our product overall?", type="rating", required=True),
                    AIGeneratedQuestionDraft(
                        title="Which features do you use most?",
                        type="checkbox",
                        required=False,
                        options=["Form Builder", "Analytics", "Automations", "Integrations"],
                    ),
                    AIGeneratedQuestionDraft(title="What could we do better?", type="long_text", required=False),
                    AIGeneratedQuestionDraft(title="May we follow up with you?", type="email", required=False),
                ],
            )

        if any(k in prompt_lower for k in ("event", "rsvp", "register", "registration", "workshop")):
            return AIGenerateResponse(
                provider_mode="local_deterministic",
                external_llm_configured=external_ok,
                message="Generated from local Event Registration template (no paid AI key required).",
                suggested_title="Event Registration",
                suggested_description="Reserve your spot in under a minute.",
                questions=[
                    AIGeneratedQuestionDraft(title="Full Name", type="short_text", required=True),
                    AIGeneratedQuestionDraft(title="Work Email", type="email", required=True),
                    AIGeneratedQuestionDraft(title="Preferred Session Date", type="date", required=True),
                    AIGeneratedQuestionDraft(title="Will you attend in person?", type="yes_no", required=True),
                    AIGeneratedQuestionDraft(
                        title="I agree to event updates and privacy terms",
                        type="legal",
                        required=True,
                    ),
                ],
            )

        # Generic clean contact/intake template
        return AIGenerateResponse(
            provider_mode="local_deterministic",
            external_llm_configured=external_ok,
            message=(
                f"Generated from local Intake template for '{request.prompt[:40]}' "
                "(external LLM provider unconfigured; deterministic local templates active)."
            ),
            suggested_title=request.prompt.strip().capitalize()[:80],
            suggested_description="Please complete the questions below.",
            questions=[
                AIGeneratedQuestionDraft(title="What is your name?", type="short_text", required=True),
                AIGeneratedQuestionDraft(title="What is your email address?", type="email", required=True),
                AIGeneratedQuestionDraft(
                    title="How can we help?",
                    type="multiple_choice",
                    required=True,
                    options=["General Inquiry", "Product Demo", "Support", "Partnership"],
                ),
                AIGeneratedQuestionDraft(title="Please share any additional details", type="long_text", required=False),
            ],
        )


def get_ai_provider() -> AIProvider:
    return LocalTemplateAIProvider()

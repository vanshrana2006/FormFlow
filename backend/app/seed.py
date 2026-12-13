from datetime import timedelta
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.types import utcnow
from app.models.automation import Automation
from app.models.contact import Contact, ContactList, ContactListMember
from app.models.form import (
    Form,
    FormPage,
    default_form_settings,
    default_theme,
    default_welcome_screen,
)
from app.models.landing_page import LandingPage
from app.models.question import Question, QuestionOption
from app.models.response import Answer, Response
from app.services.auth_service import AuthService
from app.services.integration_service import IntegrationService
from app.services.workspace_service import WorkspaceService


def seed_database(db: Session) -> dict:
    """Idempotently seed FormFlow with workspace, forms, responses, contacts, automations, and landing pages."""
    now = utcnow()
    created_forms = 0
    created_responses = 0

    AuthService(db).ensure_default_creator()
    ws = WorkspaceService(db).get_or_create_default_workspace()
    IntegrationService(db).ensure_default_integrations(workspace_id=ws.id)

    # Backfill default pages on any existing forms lacking pages
    all_forms = list(db.execute(select(Form)).scalars().all())
    for f in all_forms:
        if not f.workspace_id:
            f.workspace_id = ws.id
        if not f.pages:
            p = FormPage(form_id=f.id, title="Page 1", position=0)
            db.add(p)
            db.flush()
            for q in f.questions:
                if not q.page_id:
                    q.page_id = p.id

    # 1. Customer Feedback Survey (Published)
    existing_feedback = db.execute(
        select(Form).where(Form.share_id == "custfeed")
    ).scalar_one_or_none()

    if existing_feedback and len(existing_feedback.questions) == 0:
        db.delete(existing_feedback)
        db.flush()
        existing_feedback = None

    if not existing_feedback:
        feedback_form = Form(
            workspace_id=ws.id,
            title="Customer Feedback Survey",
            description="Help us improve FormFlow by sharing your recent experience with our platform.",
            status="published",
            share_id="custfeed",
            theme={
                **default_theme(),
                "background_color": "#FFFFFF",
                "accent_color": "#0445AF",
                "font_family": "Inter",
                "button_text": "Continue",
            },
            welcome_screen={
                **default_welcome_screen(),
                "enabled": True,
                "title": "We'd love your feedback",
                "description": "Takes less than 60 seconds and helps us build a better FormFlow.",
                "button_text": "Start survey",
            },
            settings=default_form_settings(),
            thank_you_message="Thank you for your feedback! Your insights directly shape our product roadmap.",
            created_at=now - timedelta(days=5),
            updated_at=now - timedelta(hours=3),
        )
        p1 = FormPage(title="About You", position=0)
        p2 = FormPage(title="Product Experience", position=1)
        feedback_form.pages.extend([p1, p2])
        db.add(feedback_form)
        db.flush()

        q1 = Question(
            form_id=feedback_form.id,
            page_id=p1.id,
            title="What is your name?",
            description="We'd love to know who we're hearing from.",
            type="short_text",
            position=0,
            required=True,
            settings={"placeholder": "Jane Doe", "max_length": 100},
        )
        q2 = Question(
            form_id=feedback_form.id,
            page_id=p1.id,
            title="What is your work email?",
            description="Only used if you'd like us to follow up.",
            type="email",
            position=1,
            required=True,
            settings={"placeholder": "jane@company.com"},
        )
        q3 = Question(
            form_id=feedback_form.id,
            page_id=p2.id,
            title="How satisfied are you with FormFlow overall?",
            description="1 = Very dissatisfied, 5 = Extremely satisfied",
            type="rating",
            position=2,
            required=True,
            settings={"rating_scale": 5, "shape": "star"},
        )
        q4 = Question(
            form_id=feedback_form.id,
            page_id=p2.id,
            title="Which plan are you currently using?",
            description="Select the plan that best matches your workspace.",
            type="multiple_choice",
            position=3,
            required=True,
            settings={},
            options=[
                QuestionOption(label="Starter (Free)", value="starter", position=0),
                QuestionOption(label="Plus", value="plus", position=1),
                QuestionOption(label="Business", value="business", position=2),
                QuestionOption(label="Enterprise", value="enterprise", position=3),
            ],
        )
        q5 = Question(
            form_id=feedback_form.id,
            page_id=p2.id,
            title="Would you recommend FormFlow to a colleague?",
            description=None,
            type="yes_no",
            position=4,
            required=True,
            settings={"yes_label": "Yes", "no_label": "No"},
        )
        q6 = Question(
            form_id=feedback_form.id,
            page_id=p2.id,
            title="What is one feature or improvement you'd love to see next?",
            description="Share any workflow pain points or ideas.",
            type="long_text",
            position=5,
            required=False,
            settings={"placeholder": "Tell us what would make your day easier...", "max_length": 1000},
        )

        feedback_form.questions.extend([q1, q2, q3, q4, q5, q6])
        db.flush()
        created_forms += 1

        sample_feedback_submissions = [
            {
                "offset_hours": 48,
                "answers": {
                    q1.id: "Elena Vance",
                    q2.id: "elena@northstar.io",
                    q3.id: 5,
                    q4.id: "business",
                    q5.id: "yes",
                    q6.id: "Conditional logic branching and Slack webhooks would be amazing!",
                },
            },
            {
                "offset_hours": 32,
                "answers": {
                    q1.id: "Marcus Chen",
                    q2.id: "mchen@atelier.co",
                    q3.id: 4,
                    q4.id: "plus",
                    q5.id: "yes",
                    q6.id: "Love the one-question-at-a-time layout. Faster CSV exports would help.",
                },
            },
            {
                "offset_hours": 18,
                "answers": {
                    q1.id: "Priya Nair",
                    q2.id: "priya.nair@fincore.dev",
                    q3.id: 5,
                    q4.id: "enterprise",
                    q5.id: "yes",
                    q6.id: "Super smooth respondent UX on mobile and desktop.",
                },
            },
            {
                "offset_hours": 6,
                "answers": {
                    q1.id: "Daniel Ortiz",
                    q2.id: "d.ortiz@brightlabs.org",
                    q3.id: 3,
                    q4.id: "starter",
                    q5.id: "no",
                    q6.id: "Would appreciate more theme font presets.",
                },
            },
        ]

        for item in sample_feedback_submissions:
            resp = Response(
                form_id=feedback_form.id,
                submitted_at=now - timedelta(hours=item["offset_hours"]),
                completion_status="completed",
            )
            for q_id, val in item["answers"].items():
                resp.answers.append(Answer(question_id=q_id, answer_value=val))
            db.add(resp)
            created_responses += 1

    # 2. Job Application Form (Published)
    existing_job = db.execute(
        select(Form).where(Form.share_id == "jobapply")
    ).scalar_one_or_none()

    if existing_job and len(existing_job.questions) == 0:
        db.delete(existing_job)
        db.flush()
        existing_job = None

    if not existing_job:
        job_form = Form(
            workspace_id=ws.id,
            title="Software Engineer Job Application",
            description="Apply to join the FormFlow product engineering team.",
            status="published",
            share_id="jobapply",
            theme={
                **default_theme(),
                "background_color": "#FAFAFA",
                "accent_color": "#191919",
                "font_family": "Plus Jakarta Sans",
                "button_text": "Next",
            },
            welcome_screen=default_welcome_screen(),
            settings=default_form_settings(),
            thank_you_message="Thanks for applying! Our engineering hiring team will review your submission within 5 business days.",
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(hours=8),
        )
        jp1 = FormPage(title="Candidate Profile", position=0)
        job_form.pages.append(jp1)
        db.add(job_form)
        db.flush()

        jq1 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="Full Name",
            description="Please enter your legal or preferred name.",
            type="short_text",
            position=0,
            required=True,
            settings={"placeholder": "Alex Rivera", "max_length": 120},
        )
        jq2 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="Email Address",
            description="Where should we send interview scheduling updates?",
            type="email",
            position=1,
            required=True,
            settings={"placeholder": "alex@domain.com"},
        )
        jq3 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="Which engineering role are you applying for?",
            description="Choose your primary area of focus.",
            type="dropdown",
            position=2,
            required=True,
            settings={"placeholder": "Select a role..."},
            options=[
                QuestionOption(label="Fullstack Engineer", value="fullstack", position=0),
                QuestionOption(label="Frontend Engineer", value="frontend", position=1),
                QuestionOption(label="Backend Engineer", value="backend", position=2),
                QuestionOption(label="Platform / SRE", value="platform", position=3),
            ],
        )
        jq4 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="How many years of production engineering experience do you have?",
            description="Enter a number between 0 and 40.",
            type="number",
            position=3,
            required=True,
            settings={"placeholder": "e.g. 4", "min_value": 0, "max_value": 40},
        )
        jq5 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="Are you authorized to work in your current country without sponsorship?",
            description=None,
            type="yes_no",
            position=4,
            required=True,
            settings={"yes_label": "Yes", "no_label": "No"},
        )
        jq6 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="Rate your proficiency with TypeScript and Python",
            description="1 = Beginner, 5 = Expert",
            type="rating",
            position=5,
            required=True,
            settings={"rating_scale": 5, "shape": "number"},
        )
        jq7 = Question(
            form_id=job_form.id,
            page_id=jp1.id,
            title="Tell us about a technical system you designed and shipped.",
            description="Include architecture choices, trade-offs, and impact.",
            type="long_text",
            position=6,
            required=False,
            settings={"placeholder": "Describe a project you're proud of...", "max_length": 2000},
        )

        job_form.questions.extend([jq1, jq2, jq3, jq4, jq5, jq6, jq7])
        db.flush()
        created_forms += 1

        sample_job_submissions = [
            {
                "offset_hours": 24,
                "answers": {
                    jq1.id: "Jordan Patel",
                    jq2.id: "jordan.patel@example.com",
                    jq3.id: "fullstack",
                    jq4.id: 5,
                    jq5.id: "yes",
                    jq6.id: 5,
                    jq7.id: "Designed a multi-tenant event ingestion pipeline processing 40k events/sec using FastAPI, Kafka, and PostgreSQL.",
                },
            },
            {
                "offset_hours": 12,
                "answers": {
                    jq1.id: "Hannah Kim",
                    jq2.id: "hannah.kim@example.com",
                    jq3.id: "frontend",
                    jq4.id: 3,
                    jq5.id: "yes",
                    jq6.id: 4,
                    jq7.id: "Built an accessible drag-and-drop workflow canvas in React and TypeScript with keyboard-first navigation.",
                },
            },
            {
                "offset_hours": 2,
                "answers": {
                    jq1.id: "Liam O'Connor",
                    jq2.id: "liam.oconnor@example.com",
                    jq3.id: "backend",
                    jq4.id: 7,
                    jq5.id: "no",
                    jq6.id: 4,
                    jq7.id: "Led database sharding migration and zero-downtime schema rollouts for a B2B SaaS platform.",
                },
            },
        ]

        for item in sample_job_submissions:
            resp = Response(
                form_id=job_form.id,
                submitted_at=now - timedelta(hours=item["offset_hours"]),
                completion_status="completed",
            )
            for q_id, val in item["answers"].items():
                resp.answers.append(Answer(question_id=q_id, answer_value=val))
            db.add(resp)
            created_responses += 1

    # 3. Seed Contact List & Sample Contacts idempotently
    vip_list = db.execute(
        select(ContactList).where(ContactList.name == "Product Feedback Panel")
    ).scalar_one_or_none()
    if not vip_list:
        vip_list = ContactList(
            workspace_id=ws.id,
            name="Product Feedback Panel",
            description="Customers who opted in to share ongoing product feedback.",
        )
        db.add(vip_list)
        db.flush()

    sample_contacts = [
        {
            "email": "elena@northstar.io",
            "first_name": "Elena",
            "last_name": "Vance",
            "company": "Northstar",
            "marketing_consent": True,
            "tags": ["business", "feedback"],
        },
        {
            "email": "mchen@atelier.co",
            "first_name": "Marcus",
            "last_name": "Chen",
            "company": "Atelier",
            "marketing_consent": True,
            "tags": ["plus", "feedback"],
        },
        {
            "email": "priya.nair@fincore.dev",
            "first_name": "Priya",
            "last_name": "Nair",
            "company": "FinCore",
            "marketing_consent": True,
            "tags": ["enterprise"],
        },
    ]
    for c_data in sample_contacts:
        existing_c = db.execute(
            select(Contact).where(Contact.email == c_data["email"])
        ).scalar_one_or_none()
        if not existing_c:
            c = Contact(workspace_id=ws.id, **c_data)
            db.add(c)
            db.flush()
            db.add(ContactListMember(list_id=vip_list.id, contact_id=c.id))

    # 4. Seed Sample Automation idempotently
    existing_auto = db.execute(
        select(Automation).where(Automation.name == "Tag New Feedback Respondents")
    ).scalar_one_or_none()
    if not existing_auto:
        db.add(
            Automation(
                workspace_id=ws.id,
                name="Tag New Feedback Respondents",
                description="Automatically logs an internal alert and adds respondents to the Product Feedback Panel list.",
                enabled=True,
                trigger_type="form_submission",
                trigger_config={},
                actions=[
                    {
                        "type": "internal_notification",
                        "config": {"message": "New customer feedback response received."},
                    },
                    {
                        "type": "add_to_list",
                        "config": {"list_id": vip_list.id},
                    },
                ],
            )
        )

    # 5. Seed Sample Landing Page idempotently
    existing_lp = db.execute(
        select(LandingPage).where(LandingPage.slug == "customer-feedback-hub")
    ).scalar_one_or_none()
    if not existing_lp:
        db.add(
            LandingPage(
                workspace_id=ws.id,
                title="Customer Feedback Hub",
                slug="customer-feedback-hub",
                description="Share product feedback directly with the FormFlow engineering team.",
                status="published",
                blocks=[
                    {
                        "id": "hero-1",
                        "type": "hero",
                        "data": {
                            "headline": "Help shape the future of FormFlow",
                            "subheadline": "Tell us what workflows you love and what we should build next.",
                            "cta_label": "Take the 60-second survey",
                        },
                    },
                    {
                        "id": "embed-1",
                        "type": "form_embed",
                        "data": {"share_id": "custfeed", "title": "Customer Feedback Survey"},
                    },
                ],
            )
        )

    db.commit()
    return {"created_forms": created_forms, "created_responses": created_responses}


def main() -> None:
    db = SessionLocal()
    try:
        result = seed_database(db)
        print(
            f"Seed complete: created {result['created_forms']} form(s) and {result['created_responses']} response(s)."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()

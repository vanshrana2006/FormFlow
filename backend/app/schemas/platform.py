from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.core.types import UTCDatetimeOut


# --- Workspaces & Team ---
class WorkspaceOut(BaseModel):
    id: str
    name: str
    slug: str
    plan: str
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class WorkspaceUpdate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)


class WorkspaceMemberCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    role: str = Field(default="editor", pattern="^(owner|admin|editor|viewer)$")


class WorkspaceMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    role: Optional[str] = Field(default=None, pattern="^(owner|admin|editor|viewer)$")
    status: Optional[str] = Field(default=None, pattern="^(active|invited|inactive)$")


class WorkspaceMemberOut(BaseModel):
    id: str
    workspace_id: str
    name: str
    email: str
    role: str
    status: str
    created_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


# --- Contacts & Lists ---
class ContactCreate(BaseModel):
    email: EmailStr
    first_name: Optional[str] = Field(default=None, max_length=120)
    last_name: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=60)
    company: Optional[str] = Field(default=None, max_length=200)
    marketing_consent: bool = False
    tags: List[str] = Field(default_factory=list)
    list_ids: List[str] = Field(default_factory=list)


class ContactUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = Field(default=None, max_length=120)
    last_name: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=60)
    company: Optional[str] = Field(default=None, max_length=200)
    marketing_consent: Optional[bool] = None
    tags: Optional[List[str]] = None
    list_ids: Optional[List[str]] = None


class ContactOut(BaseModel):
    id: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    marketing_consent: bool
    tags: List[str] = Field(default_factory=list)
    list_ids: List[str] = Field(default_factory=list)
    source_form_id: Optional[str] = None
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class ContactListCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None


class ContactListUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None


class ContactListOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    member_count: int = 0
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class ContactImportResult(BaseModel):
    imported: int
    skipped_duplicates: int
    invalid_rows: int


# --- Automations ---
class AutomationActionStep(BaseModel):
    type: str = Field(
        ...,
        pattern="^(internal_notification|update_contact|add_to_list|send_webhook|delay)$",
    )
    config: Dict[str, Any] = Field(default_factory=dict)


class AutomationCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    enabled: bool = True
    trigger_type: str = Field(
        default="form_submission",
        pattern="^(form_submission|contact_created|scheduled_time)$",
    )
    trigger_config: Dict[str, Any] = Field(default_factory=dict)
    actions: List[AutomationActionStep] = Field(default_factory=list)


class AutomationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    enabled: Optional[bool] = None
    trigger_type: Optional[str] = Field(
        default=None,
        pattern="^(form_submission|contact_created|scheduled_time)$",
    )
    trigger_config: Optional[Dict[str, Any]] = None
    actions: Optional[List[AutomationActionStep]] = None


class AutomationExecutionOut(BaseModel):
    id: str
    automation_id: str
    trigger_event_id: Optional[str] = None
    status: str
    attempts: int
    step_results: List[Dict[str, Any]] = Field(default_factory=list)
    error_message: Optional[str] = None
    executed_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class AutomationOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    enabled: bool
    trigger_type: str
    trigger_config: Dict[str, Any]
    actions: List[Dict[str, Any]]
    execution_count: int = 0
    last_status: Optional[str] = None
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


# --- Integrations ---
class IntegrationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    config: Optional[Dict[str, Any]] = None
    credentials: Optional[Dict[str, str]] = None
    enabled: Optional[bool] = None


class IntegrationLogOut(BaseModel):
    id: str
    integration_id: str
    event_type: str
    status: str
    http_status: Optional[int] = None
    request_summary: Dict[str, Any]
    response_summary: Optional[str] = None
    error_message: Optional[str] = None
    attempts: int
    created_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class IntegrationOut(BaseModel):
    id: str
    provider: str
    name: str
    status: str
    config: Dict[str, Any]
    has_credentials: bool
    enabled: bool
    requires_external_credentials: bool = False
    last_tested_at: Optional[UTCDatetimeOut] = None
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


# --- Landing Pages ---
class LandingPageBlock(BaseModel):
    id: str
    type: str = Field(..., pattern="^(hero|text|image|form_embed|cta)$")
    data: Dict[str, Any] = Field(default_factory=dict)


class LandingPageCreate(BaseModel):
    title: str = Field(default="Untitled Landing Page", min_length=1, max_length=255)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = None
    blocks: List[LandingPageBlock] = Field(default_factory=list)
    theme: Optional[Dict[str, Any]] = None


class LandingPageUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = None
    status: Optional[str] = Field(default=None, pattern="^(draft|published)$")
    blocks: Optional[List[LandingPageBlock]] = None
    theme: Optional[Dict[str, Any]] = None


class LandingPageOut(BaseModel):
    id: str
    title: str
    slug: str
    description: Optional[str] = None
    status: str
    blocks: List[Dict[str, Any]]
    theme: Dict[str, Any]
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


# --- Insights ---
class FormComparisonRow(BaseModel):
    form_id: str
    title: str
    status: str
    total_responses: int
    completion_rate: float
    last_submitted_at: Optional[UTCDatetimeOut] = None


class InsightsOut(BaseModel):
    total_forms: int
    published_forms: int
    total_responses: int
    average_completion_rate: float
    daily_trend: List[Dict[str, Any]]
    form_comparison: List[FormComparisonRow]


# --- AI Assistant ---
class AIGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=1500)
    mode: str = Field(
        default="generate_form",
        pattern="^(generate_form|suggest_questions|improve_wording|summarize_responses)$",
    )
    form_id: Optional[str] = None


class AIGeneratedQuestionDraft(BaseModel):
    title: str
    description: Optional[str] = None
    type: str
    required: bool = False
    options: List[str] = Field(default_factory=list)


class AIGenerateResponse(BaseModel):
    provider_mode: str
    external_llm_configured: bool
    message: str
    suggested_title: Optional[str] = None
    suggested_description: Optional[str] = None
    questions: List[AIGeneratedQuestionDraft] = Field(default_factory=list)
    summary_points: List[str] = Field(default_factory=list)


# --- Uploads ---
class UploadedAssetOut(BaseModel):
    id: str
    form_id: Optional[str] = None
    question_id: Optional[str] = None
    original_filename: str
    content_type: str
    size_bytes: int
    download_url: str
    created_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)

from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.types import UTCDatetimeOut
from app.schemas.common import (
    FormSettingsConfig,
    FormStatus,
    ThemeConfig,
    WelcomeScreenConfig,
)
from app.schemas.question import (
    FormCommentOut,
    FormPageOut,
    LogicRuleOut,
    QuestionOut,
)


class FormCreate(BaseModel):
    title: str = Field(default="Untitled form", min_length=1, max_length=255)
    description: Optional[str] = None
    theme: Optional[ThemeConfig] = None
    welcome_screen: Optional[WelcomeScreenConfig] = None
    settings: Optional[FormSettingsConfig] = None
    thank_you_message: Optional[str] = Field(
        default="Thank you for completing this form!", max_length=2000
    )

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Form title cannot be empty")
        return cleaned


class FormUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    theme: Optional[ThemeConfig] = None
    welcome_screen: Optional[WelcomeScreenConfig] = None
    settings: Optional[FormSettingsConfig] = None
    thank_you_message: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            cleaned = v.strip()
            if not cleaned:
                raise ValueError("Form title cannot be empty")
            return cleaned
        return v


class FormSummaryOut(BaseModel):
    id: str
    workspace_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    status: FormStatus
    share_id: Optional[str] = None
    theme: ThemeConfig
    welcome_screen: WelcomeScreenConfig = Field(default_factory=WelcomeScreenConfig)
    settings: FormSettingsConfig = Field(default_factory=FormSettingsConfig)
    thank_you_message: str
    question_count: int = 0
    response_count: int = 0
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class FormDetailOut(BaseModel):
    id: str
    workspace_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    status: FormStatus
    share_id: Optional[str] = None
    theme: ThemeConfig
    welcome_screen: WelcomeScreenConfig = Field(default_factory=WelcomeScreenConfig)
    settings: FormSettingsConfig = Field(default_factory=FormSettingsConfig)
    thank_you_message: str
    pages: List[FormPageOut] = Field(default_factory=list)
    questions: List[QuestionOut] = Field(default_factory=list)
    logic_rules: List[LogicRuleOut] = Field(default_factory=list)
    comments: List[FormCommentOut] = Field(default_factory=list)
    response_count: int = 0
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class PublicFormOut(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    share_id: str
    theme: ThemeConfig
    welcome_screen: WelcomeScreenConfig = Field(default_factory=WelcomeScreenConfig)
    settings: FormSettingsConfig = Field(default_factory=FormSettingsConfig)
    thank_you_message: str
    pages: List[FormPageOut] = Field(default_factory=list)
    questions: List[QuestionOut] = Field(default_factory=list)
    logic_rules: List[LogicRuleOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)

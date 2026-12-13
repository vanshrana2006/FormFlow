from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class FormStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"


class QuestionType(str, Enum):
    SHORT_TEXT = "short_text"
    LONG_TEXT = "long_text"
    MULTIPLE_CHOICE = "multiple_choice"
    DROPDOWN = "dropdown"
    EMAIL = "email"
    NUMBER = "number"
    YES_NO = "yes_no"
    RATING = "rating"
    PHONE = "phone"
    WEBSITE = "website"
    DATE = "date"
    OPINION_SCALE = "opinion_scale"
    NPS = "nps"
    CHECKBOX = "checkbox"
    PICTURE_CHOICE = "picture_choice"
    LEGAL = "legal"
    STATEMENT = "statement"
    FILE_UPLOAD = "file_upload"
    ADDRESS = "address"
    RANKING = "ranking"
    MATRIX = "matrix"


class LogicOperator(str, Enum):
    EQUALS = "equals"
    NOT_EQUALS = "not_equals"
    CONTAINS = "contains"
    GREATER_THAN = "greater_than"
    LESS_THAN = "less_than"
    IS_ANSWERED = "is_answered"
    IS_EMPTY = "is_empty"


class LogicActionType(str, Enum):
    JUMP_TO_QUESTION = "jump_to_question"
    SKIP_TO_END = "skip_to_end"
    REDIRECT_URL = "redirect_url"


class ThemeConfig(BaseModel):
    background_color: str = Field(default="#FFFFFF", max_length=32)
    text_color: str = Field(default="#191919", max_length=32)
    accent_color: str = Field(default="#191919", max_length=32)
    button_text_color: str = Field(default="#FFFFFF", max_length=32)
    font_family: str = Field(default="Inter", max_length=64)
    font_size: str = Field(default="md", max_length=16)
    alignment: str = Field(default="left", max_length=16)
    form_width: str = Field(default="medium", max_length=16)
    button_style: str = Field(default="rounded", max_length=16)
    button_text: Optional[str] = Field(default="Continue", max_length=40)
    logo_url: Optional[str] = Field(default=None, max_length=500)
    background_image_url: Optional[str] = Field(default=None, max_length=500)

    @field_validator("logo_url", "background_image_url")
    @classmethod
    def validate_asset_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if not (
            cleaned.startswith("http://")
            or cleaned.startswith("https://")
            or cleaned.startswith("/api/uploads/")
        ):
            raise ValueError(
                "Asset URL must start with http://, https://, or /api/uploads/."
            )
        return cleaned


class WelcomeScreenConfig(BaseModel):
    enabled: bool = False
    title: str = Field(default="Welcome!", max_length=255)
    description: Optional[str] = Field(
        default="Please take a moment to fill out this form.", max_length=1000
    )
    button_text: str = Field(default="Start", max_length=40)


class FormSettingsConfig(BaseModel):
    show_progress_bar: bool = True
    show_question_numbers: bool = True
    redirect_url: Optional[str] = Field(default=None, max_length=500)
    collect_contact: bool = True
    consent_required: bool = False

    @field_validator("redirect_url")
    @classmethod
    def validate_redirect_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
            raise ValueError("Redirect URL must start with http:// or https://.")
        return cleaned

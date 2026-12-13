from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.types import UTCDatetimeOut
from app.schemas.common import LogicActionType, LogicOperator, QuestionType


class QuestionOptionBase(BaseModel):
    label: str = Field(..., min_length=1, max_length=255)
    value: Optional[str] = Field(default=None, max_length=255)
    position: Optional[int] = Field(default=None, ge=0)


class QuestionOptionCreate(QuestionOptionBase):
    pass


class QuestionOptionUpdate(BaseModel):
    id: Optional[str] = None
    label: str = Field(..., min_length=1, max_length=255)
    value: Optional[str] = Field(default=None, max_length=255)
    position: Optional[int] = Field(default=None, ge=0)


class QuestionOptionOut(BaseModel):
    id: str
    question_id: str
    label: str
    value: str
    position: int

    model_config = ConfigDict(from_attributes=True)


class QuestionCreate(BaseModel):
    title: str = Field(default="Untitled question", min_length=1, max_length=500)
    description: Optional[str] = None
    type: QuestionType
    page_id: Optional[str] = None
    position: Optional[int] = Field(default=None, ge=0)
    required: bool = False
    settings: Dict[str, Any] = Field(default_factory=dict)
    options: Optional[List[QuestionOptionCreate]] = None


class QuestionUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=500)
    description: Optional[str] = None
    type: Optional[QuestionType] = None
    page_id: Optional[str] = None
    required: Optional[bool] = None
    settings: Optional[Dict[str, Any]] = None
    options: Optional[List[QuestionOptionUpdate]] = None

    @field_validator("title")
    @classmethod
    def validate_title_not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("Question title cannot be blank")
        return v


class QuestionReorderRequest(BaseModel):
    question_ids: List[str] = Field(..., min_length=1)


class QuestionOut(BaseModel):
    id: str
    form_id: str
    page_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    type: QuestionType
    position: int
    required: bool
    settings: Dict[str, Any]
    options: List[QuestionOptionOut] = Field(default_factory=list)
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class FormPageCreate(BaseModel):
    title: str = Field(default="New Page", min_length=1, max_length=255)
    description: Optional[str] = None


class FormPageUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    position: Optional[int] = Field(default=None, ge=0)


class FormPageOut(BaseModel):
    id: str
    form_id: str
    title: str
    description: Optional[str] = None
    position: int
    created_at: UTCDatetimeOut
    updated_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class LogicRuleCreate(BaseModel):
    source_question_id: str
    condition_operator: LogicOperator
    condition_value: Any = None
    action_type: LogicActionType
    target_question_id: Optional[str] = None
    target_url: Optional[str] = Field(default=None, max_length=500)


class LogicRuleUpdate(BaseModel):
    source_question_id: Optional[str] = None
    condition_operator: Optional[LogicOperator] = None
    condition_value: Any = None
    action_type: Optional[LogicActionType] = None
    target_question_id: Optional[str] = None
    target_url: Optional[str] = Field(default=None, max_length=500)
    position: Optional[int] = Field(default=None, ge=0)


class LogicRuleOut(BaseModel):
    id: str
    form_id: str
    source_question_id: str
    condition_operator: LogicOperator
    condition_value: Any = None
    action_type: LogicActionType
    target_question_id: Optional[str] = None
    target_url: Optional[str] = None
    position: int
    created_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)


class FormCommentCreate(BaseModel):
    question_id: Optional[str] = None
    author_name: str = Field(default="Creator", min_length=1, max_length=120)
    content: str = Field(..., min_length=1, max_length=2000)


class FormCommentOut(BaseModel):
    id: str
    form_id: str
    question_id: Optional[str] = None
    author_name: str
    content: str
    resolved: bool
    created_at: UTCDatetimeOut

    model_config = ConfigDict(from_attributes=True)

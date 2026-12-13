from typing import Any, List, Optional
from pydantic import BaseModel, ConfigDict, Field

from app.core.types import UTCDatetimeOut


class AnswerSubmitItem(BaseModel):
    question_id: str
    value: Any = None


class ResponseSubmitRequest(BaseModel):
    answers: List[AnswerSubmitItem] = Field(default_factory=list)
    client_submission_id: Optional[str] = Field(default=None, max_length=64)


class AnswerOut(BaseModel):
    id: str
    response_id: str
    question_id: str
    answer_value: Any = None

    model_config = ConfigDict(from_attributes=True)


class ResponseOut(BaseModel):
    id: str
    form_id: str
    submitted_at: UTCDatetimeOut
    completion_status: str
    answers: List[AnswerOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ResponseSubmitOut(BaseModel):
    id: str
    form_id: str
    submitted_at: UTCDatetimeOut
    completion_status: str
    thank_you_message: str
    redirect_url: Optional[str] = None


class OptionCountStat(BaseModel):
    label: str
    value: str
    count: int
    percentage: float


class RatingDistributionStat(BaseModel):
    rating: int
    count: int
    percentage: float


class QuestionAnalyticsOut(BaseModel):
    question_id: str
    title: str
    type: str
    required: bool
    total_answers: int
    option_counts: List[OptionCountStat] = Field(default_factory=list)
    average_rating: Optional[float] = None
    rating_scale: Optional[int] = None
    rating_distribution: List[RatingDistributionStat] = Field(default_factory=list)
    min_number: Optional[float] = None
    max_number: Optional[float] = None
    average_number: Optional[float] = None
    nps_score: Optional[float] = None
    promoters: Optional[int] = None
    passives: Optional[int] = None
    detractors: Optional[int] = None
    sample_values: List[Any] = Field(default_factory=list)


class TrendPointOut(BaseModel):
    date: str
    count: int


class FormAnalyticsOut(BaseModel):
    form_id: str
    form_title: str
    total_responses: int
    completed_responses: int
    completion_rate: float
    last_submitted_at: Optional[UTCDatetimeOut] = None
    daily_trend: List[TrendPointOut] = Field(default_factory=list)
    questions: List[QuestionAnalyticsOut] = Field(default_factory=list)

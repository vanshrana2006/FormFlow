import math
import re
from datetime import date
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse
from email_validator import EmailNotValidError, validate_email

from app.models.question import Question
from app.schemas.common import QuestionType

OPTION_QUESTION_TYPES = {
    QuestionType.MULTIPLE_CHOICE,
    QuestionType.DROPDOWN,
    QuestionType.CHECKBOX,
    QuestionType.PICTURE_CHOICE,
    QuestionType.RANKING,
}

DEFAULT_SETTINGS_BY_TYPE: Dict[QuestionType, Dict[str, Any]] = {
    QuestionType.SHORT_TEXT: {"placeholder": "Type your answer here...", "max_length": 255},
    QuestionType.LONG_TEXT: {"placeholder": "Type your answer here...", "max_length": 2000},
    QuestionType.MULTIPLE_CHOICE: {},
    QuestionType.DROPDOWN: {"placeholder": "Select an option..."},
    QuestionType.EMAIL: {"placeholder": "name@example.com"},
    QuestionType.NUMBER: {"placeholder": "Type a number...", "min_value": None, "max_value": None},
    QuestionType.YES_NO: {"yes_label": "Yes", "no_label": "No"},
    QuestionType.RATING: {"rating_scale": 5, "shape": "star"},
    QuestionType.PHONE: {"placeholder": "+1 (555) 000-0000"},
    QuestionType.WEBSITE: {"placeholder": "https://example.com"},
    QuestionType.DATE: {"min_date": None, "max_date": None},
    QuestionType.OPINION_SCALE: {
        "min_value": 1,
        "max_value": 10,
        "left_label": "Not likely",
        "right_label": "Extremely likely",
    },
    QuestionType.NPS: {
        "left_label": "Not at all likely",
        "right_label": "Extremely likely",
    },
    QuestionType.CHECKBOX: {"min_selections": None, "max_selections": None},
    QuestionType.PICTURE_CHOICE: {},
    QuestionType.LEGAL: {"consent_text": "I accept the terms and privacy policy."},
    QuestionType.STATEMENT: {"button_text": "Continue"},
    QuestionType.FILE_UPLOAD: {"max_size_mb": 5},
    QuestionType.ADDRESS: {},
    QuestionType.RANKING: {},
    QuestionType.MATRIX: {
        "rows": ["Ease of use", "Reliability", "Support"],
        "columns": ["Poor", "Fair", "Good", "Great"],
    },
}

_PHONE_RE = re.compile(r"^\+?[0-9\s().\-]{7,20}$")


def sanitize_question_settings(
    q_type: QuestionType, raw_settings: Optional[Dict[str, Any]]
) -> Dict[str, Any]:
    defaults = dict(DEFAULT_SETTINGS_BY_TYPE.get(q_type, {}))
    if not raw_settings:
        return defaults

    merged = {**defaults, **raw_settings}
    if q_type in (QuestionType.SHORT_TEXT, QuestionType.LONG_TEXT):
        max_len = merged.get("max_length")
        if max_len is not None and max_len != "":
            max_len_int = int(max_len)
            if max_len_int < 1:
                raise ValueError("max_length must be at least 1")
            merged["max_length"] = max_len_int
        else:
            merged["max_length"] = None
        return {
            "placeholder": str(merged.get("placeholder") or ""),
            "max_length": merged["max_length"],
        }

    if q_type == QuestionType.NUMBER:
        min_val = merged.get("min_value")
        max_val = merged.get("max_value")
        parsed_min = float(min_val) if min_val is not None and min_val != "" else None
        parsed_max = float(max_val) if max_val is not None and max_val != "" else None
        if parsed_min is not None and parsed_max is not None and parsed_min > parsed_max:
            raise ValueError("min_value cannot be greater than max_value")
        return {
            "placeholder": str(merged.get("placeholder") or ""),
            "min_value": parsed_min,
            "max_value": parsed_max,
        }

    if q_type == QuestionType.RATING:
        scale = int(merged.get("rating_scale") or 5)
        if scale < 3 or scale > 10:
            raise ValueError("rating_scale must be between 3 and 10")
        shape = merged.get("shape") if merged.get("shape") in ("star", "number") else "star"
        return {"rating_scale": scale, "shape": shape}

    if q_type == QuestionType.OPINION_SCALE:
        min_v = int(merged.get("min_value") if merged.get("min_value") is not None else 1)
        max_v = int(merged.get("max_value") if merged.get("max_value") is not None else 10)
        if min_v < 0 or max_v > 10 or min_v >= max_v:
            raise ValueError("Opinion scale bounds must satisfy 0 <= min < max <= 10")
        return {
            "min_value": min_v,
            "max_value": max_v,
            "left_label": str(merged.get("left_label") or ""),
            "right_label": str(merged.get("right_label") or ""),
        }

    if q_type == QuestionType.NPS:
        return {
            "left_label": str(merged.get("left_label") or "Not at all likely"),
            "right_label": str(merged.get("right_label") or "Extremely likely"),
        }

    if q_type == QuestionType.CHECKBOX:
        min_sel = merged.get("min_selections")
        max_sel = merged.get("max_selections")
        p_min = int(min_sel) if min_sel is not None and min_sel != "" else None
        p_max = int(max_sel) if max_sel is not None and max_sel != "" else None
        if p_min is not None and p_min < 1:
            raise ValueError("min_selections must be at least 1")
        if p_min is not None and p_max is not None and p_min > p_max:
            raise ValueError("min_selections cannot exceed max_selections")
        return {"min_selections": p_min, "max_selections": p_max}

    if q_type == QuestionType.LEGAL:
        return {
            "consent_text": str(
                merged.get("consent_text") or "I accept the terms and privacy policy."
            )
        }

    if q_type == QuestionType.STATEMENT:
        return {"button_text": str(merged.get("button_text") or "Continue")}

    if q_type == QuestionType.DATE:
        return {
            "min_date": str(merged["min_date"]) if merged.get("min_date") else None,
            "max_date": str(merged["max_date"]) if merged.get("max_date") else None,
        }

    if q_type == QuestionType.MATRIX:
        rows = [str(r).strip() for r in (merged.get("rows") or []) if str(r).strip()]
        cols = [str(c).strip() for c in (merged.get("columns") or []) if str(c).strip()]
        return {
            "rows": rows or ["Item 1", "Item 2"],
            "columns": cols or ["Poor", "Fair", "Good"],
        }

    if q_type == QuestionType.FILE_UPLOAD:
        return {"max_size_mb": int(merged.get("max_size_mb") or 5)}

    if q_type in (QuestionType.EMAIL, QuestionType.DROPDOWN, QuestionType.PHONE, QuestionType.WEBSITE):
        return {"placeholder": str(merged.get("placeholder") or defaults.get("placeholder", ""))}

    if q_type == QuestionType.YES_NO:
        return {
            "yes_label": str(merged.get("yes_label") or "Yes"),
            "no_label": str(merged.get("no_label") or "No"),
        }

    return {}


def is_empty_answer(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str) and value.strip() == "":
        return True
    if isinstance(value, (list, dict)) and len(value) == 0:
        return True
    return False


def validate_and_normalize_answer(
    question: Question, raw_value: Any
) -> Tuple[Any, Optional[str]]:
    q_type = QuestionType(question.type)
    settings = question.settings or {}

    if q_type == QuestionType.STATEMENT:
        return None, None

    if is_empty_answer(raw_value):
        if question.required:
            return None, "This field is required."
        return None, None

    if q_type in (QuestionType.SHORT_TEXT, QuestionType.LONG_TEXT):
        if not isinstance(raw_value, str):
            return None, "Answer must be text."
        text = raw_value.strip()
        if not text:
            return (None, "This field is required.") if question.required else (None, None)
        max_len = settings.get("max_length")
        if max_len is not None and len(text) > int(max_len):
            return None, f"Answer must be at most {int(max_len)} characters."
        return text, None

    if q_type == QuestionType.EMAIL:
        if not isinstance(raw_value, str):
            return None, "Please enter a valid email address."
        try:
            info = validate_email(raw_value.strip(), check_deliverability=False)
            return info.normalized, None
        except EmailNotValidError:
            return None, "Please enter a valid email address."

    if q_type == QuestionType.PHONE:
        if not isinstance(raw_value, str):
            return None, "Please enter a valid phone number."
        cleaned = raw_value.strip()
        digits = re.sub(r"\D", "", cleaned)
        if not _PHONE_RE.match(cleaned) or len(digits) < 7 or len(digits) > 15:
            return None, "Please enter a valid phone number (7-15 digits)."
        return cleaned, None

    if q_type == QuestionType.WEBSITE:
        if not isinstance(raw_value, str):
            return None, "Please enter a valid URL."
        candidate = raw_value.strip()
        parsed = urlparse(candidate)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            return None, "URL must start with http:// or https://."
        return candidate, None

    if q_type == QuestionType.DATE:
        if not isinstance(raw_value, str):
            return None, "Please select a valid date."
        try:
            parsed_date = date.fromisoformat(raw_value.strip())
        except ValueError:
            return None, "Date must be in YYYY-MM-DD format."
        min_d = settings.get("min_date")
        max_d = settings.get("max_date")
        if min_d and parsed_date < date.fromisoformat(str(min_d)):
            return None, f"Date must be on or after {min_d}."
        if max_d and parsed_date > date.fromisoformat(str(max_d)):
            return None, f"Date must be on or before {max_d}."
        return parsed_date.isoformat(), None

    if q_type == QuestionType.NUMBER:
        if isinstance(raw_value, bool):
            return None, "Please enter a valid number."
        try:
            num = float(raw_value)
        except (TypeError, ValueError):
            return None, "Please enter a valid number."
        if math.isnan(num) or math.isinf(num):
            return None, "Please enter a finite number."
        min_val = settings.get("min_value")
        max_val = settings.get("max_value")
        if min_val is not None and num < float(min_val):
            return None, f"Value must be at least {min_val}."
        if max_val is not None and num > float(max_val):
            return None, f"Value must be at most {max_val}."
        return int(num) if num.is_integer() else num, None

    if q_type in (
        QuestionType.MULTIPLE_CHOICE,
        QuestionType.DROPDOWN,
        QuestionType.PICTURE_CHOICE,
    ):
        if not isinstance(raw_value, str):
            return None, "Please select a valid option."
        selected = raw_value.strip()
        valid_values = {opt.value: opt.value for opt in question.options}
        valid_labels = {opt.label: opt.value for opt in question.options}
        if selected in valid_values:
            return valid_values[selected], None
        if selected in valid_labels:
            return valid_labels[selected], None
        return None, "Selected option is not valid for this question."

    if q_type == QuestionType.CHECKBOX:
        if not isinstance(raw_value, list):
            return None, "Please select one or more options."
        valid_values = {opt.value: opt.value for opt in question.options}
        valid_labels = {opt.label: opt.value for opt in question.options}
        normalized_list: List[str] = []
        for item in raw_value:
            s = str(item).strip()
            if s in valid_values:
                if valid_values[s] not in normalized_list:
                    normalized_list.append(valid_values[s])
            elif s in valid_labels:
                if valid_labels[s] not in normalized_list:
                    normalized_list.append(valid_labels[s])
            else:
                return None, "One or more selected options are invalid."
        if question.required and len(normalized_list) == 0:
            return None, "Please select at least one option."
        min_sel = settings.get("min_selections")
        max_sel = settings.get("max_selections")
        if min_sel is not None and len(normalized_list) < int(min_sel):
            return None, f"Please select at least {int(min_sel)} option(s)."
        if max_sel is not None and len(normalized_list) > int(max_sel):
            return None, f"Please select at most {int(max_sel)} option(s)."
        return normalized_list, None

    if q_type == QuestionType.RANKING:
        if not isinstance(raw_value, list):
            return None, "Ranking must be an ordered list of options."
        expected = {opt.value for opt in question.options}
        cleaned = [str(x).strip() for x in raw_value]
        if set(cleaned) != expected or len(cleaned) != len(expected):
            return None, "Please rank all available options."
        return cleaned, None

    if q_type == QuestionType.YES_NO:
        if isinstance(raw_value, bool):
            return ("yes" if raw_value else "no"), None
        if isinstance(raw_value, str):
            normalized = raw_value.strip().lower()
            yes_label = str(settings.get("yes_label") or "yes").strip().lower()
            no_label = str(settings.get("no_label") or "no").strip().lower()
            if normalized in ("yes", "true", "1", yes_label):
                return "yes", None
            if normalized in ("no", "false", "0", no_label):
                return "no", None
        return None, "Please choose Yes or No."

    if q_type == QuestionType.LEGAL:
        if raw_value in (True, "accepted", "yes", "true"):
            return "accepted", None
        if raw_value in (False, "declined", "no", "false"):
            if question.required:
                return None, "You must accept to continue."
            return "declined", None
        return None, "Please indicate your consent."

    if q_type in (QuestionType.RATING, QuestionType.OPINION_SCALE, QuestionType.NPS):
        if isinstance(raw_value, bool):
            return None, "Please select a valid score."
        try:
            score = int(raw_value)
            if isinstance(raw_value, float) and not raw_value.is_integer():
                return None, "Score must be a whole number."
        except (TypeError, ValueError):
            return None, "Please select a valid score."
        if q_type == QuestionType.RATING:
            min_s, max_s = 1, int(settings.get("rating_scale") or 5)
        elif q_type == QuestionType.NPS:
            min_s, max_s = 0, 10
        else:
            min_s = int(settings.get("min_value") if settings.get("min_value") is not None else 1)
            max_s = int(settings.get("max_value") if settings.get("max_value") is not None else 10)
        if score < min_s or score > max_s:
            return None, f"Score must be between {min_s} and {max_s}."
        return score, None

    if q_type == QuestionType.FILE_UPLOAD:
        if isinstance(raw_value, dict) and raw_value.get("asset_id"):
            return {
                "asset_id": str(raw_value["asset_id"]),
                "filename": str(raw_value.get("filename") or "uploaded_file"),
                "size_bytes": int(raw_value.get("size_bytes") or 0),
                "download_url": str(raw_value.get("download_url") or ""),
            }, None
        return None, "Please upload a valid file."

    if q_type == QuestionType.ADDRESS:
        if not isinstance(raw_value, dict):
            return None, "Please enter a valid address."
        street = str(raw_value.get("street") or "").strip()
        city = str(raw_value.get("city") or "").strip()
        state = str(raw_value.get("state") or "").strip()
        postal = str(raw_value.get("postal_code") or "").strip()
        country = str(raw_value.get("country") or "").strip()
        if question.required and (not street or not city):
            return None, "Street address and city are required."
        if not any([street, city, state, postal, country]):
            return (None, "This field is required.") if question.required else (None, None)
        return {
            "street": street,
            "city": city,
            "state": state,
            "postal_code": postal,
            "country": country,
        }, None

    if q_type == QuestionType.MATRIX:
        if not isinstance(raw_value, dict):
            return None, "Please complete the matrix selections."
        rows = [str(r) for r in (settings.get("rows") or [])]
        cols = {str(c) for c in (settings.get("columns") or [])}
        cleaned: Dict[str, str] = {}
        for r_key, c_val in raw_value.items():
            if str(r_key) in rows and str(c_val) in cols:
                cleaned[str(r_key)] = str(c_val)
        if question.required and len(cleaned) < len(rows):
            return None, "Please select an option for every row."
        if len(cleaned) == 0:
            return None, None
        return cleaned, None

    return None, "Unsupported question type."


def validate_submission_answers(
    questions: List[Question], submitted_items: List[Any]
) -> Tuple[Dict[str, Any], Dict[str, str]]:
    submitted_map: Dict[str, Any] = {}
    for item in submitted_items:
        submitted_map[item.question_id] = item.value

    normalized: Dict[str, Any] = {}
    errors: Dict[str, str] = {}

    for question in questions:
        raw_val = submitted_map.get(question.id)
        norm_val, err = validate_and_normalize_answer(question, raw_val)
        if err:
            errors[question.id] = err
        elif norm_val is not None:
            normalized[question.id] = norm_val

    return normalized, errors

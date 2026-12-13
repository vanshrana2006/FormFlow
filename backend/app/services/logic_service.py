from typing import Any, Dict, List, Optional, Set, Tuple
from app.models.form import LogicRule
from app.models.question import Question
from app.schemas.common import LogicActionType, LogicOperator
from app.services.validation_service import is_empty_answer


def evaluate_condition(
    operator: str, expected_value: Any, actual_value: Any
) -> bool:
    op = LogicOperator(operator)

    if op == LogicOperator.IS_EMPTY:
        return is_empty_answer(actual_value)
    if op == LogicOperator.IS_ANSWERED:
        return not is_empty_answer(actual_value)

    if is_empty_answer(actual_value):
        return False

    if op == LogicOperator.EQUALS:
        if isinstance(actual_value, list):
            return str(expected_value) in [str(x) for x in actual_value]
        return str(actual_value).strip().lower() == str(expected_value).strip().lower()

    if op == LogicOperator.NOT_EQUALS:
        if isinstance(actual_value, list):
            return str(expected_value) not in [str(x) for x in actual_value]
        return str(actual_value).strip().lower() != str(expected_value).strip().lower()

    if op == LogicOperator.CONTAINS:
        if isinstance(actual_value, list):
            return any(
                str(expected_value).strip().lower() in str(x).lower()
                for x in actual_value
            )
        return str(expected_value).strip().lower() in str(actual_value).lower()

    if op in (LogicOperator.GREATER_THAN, LogicOperator.LESS_THAN):
        try:
            a_num = float(actual_value)
            e_num = float(expected_value)
        except (TypeError, ValueError):
            return False
        return a_num > e_num if op == LogicOperator.GREATER_THAN else a_num < e_num

    return False


def validate_logic_rule_target(
    questions: List[Question],
    source_question_id: str,
    action_type: str,
    target_question_id: Optional[str],
    target_url: Optional[str],
) -> Optional[str]:
    """Validate rule endpoints to prevent self-loops, backward infinite loops, or invalid targets."""
    pos_by_id = {q.id: idx for idx, q in enumerate(sorted(questions, key=lambda x: x.position))}
    if source_question_id not in pos_by_id:
        return "Source question does not belong to this form."

    act = LogicActionType(action_type)
    if act == LogicActionType.JUMP_TO_QUESTION:
        if not target_question_id or target_question_id not in pos_by_id:
            return "Please select a valid destination question."
        if target_question_id == source_question_id:
            return "A logic rule cannot jump to the same question."
        if pos_by_id[target_question_id] <= pos_by_id[source_question_id]:
            return "Destination question must come after the source question to prevent loops."

    if act == LogicActionType.REDIRECT_URL:
        if not target_url or not (
            target_url.startswith("http://") or target_url.startswith("https://")
        ):
            return "Redirect URL must start with http:// or https://."

    return None


def compute_active_question_path(
    questions: List[Question],
    logic_rules: List[LogicRule],
    answers_by_question: Dict[str, Any],
) -> Tuple[List[Question], Optional[str]]:
    """Compute the exact ordered list of questions reached under conditional logic and any redirect URL."""
    ordered = sorted(questions, key=lambda q: q.position)
    if not ordered:
        return [], None

    pos_by_id = {q.id: idx for idx, q in enumerate(ordered)}
    rules_by_source: Dict[str, List[LogicRule]] = {}
    for rule in sorted(logic_rules, key=lambda r: r.position):
        rules_by_source.setdefault(rule.source_question_id, []).append(rule)

    visited_questions: List[Question] = []
    seen_ids: Set[str] = set()
    redirect_url: Optional[str] = None

    idx = 0
    while 0 <= idx < len(ordered):
        current = ordered[idx]
        if current.id in seen_ids:
            break
        seen_ids.add(current.id)
        visited_questions.append(current)

        ans_val = answers_by_question.get(current.id)
        jumped = False
        for rule in rules_by_source.get(current.id, []):
            if evaluate_condition(rule.condition_operator, rule.condition_value, ans_val):
                act = LogicActionType(rule.action_type)
                if act == LogicActionType.SKIP_TO_END:
                    return visited_questions, None
                if act == LogicActionType.REDIRECT_URL:
                    return visited_questions, rule.target_url
                if (
                    act == LogicActionType.JUMP_TO_QUESTION
                    and rule.target_question_id in pos_by_id
                    and pos_by_id[rule.target_question_id] > idx
                ):
                    idx = pos_by_id[rule.target_question_id]
                    jumped = True
                    break
        if not jumped:
            idx += 1

    return visited_questions, redirect_url

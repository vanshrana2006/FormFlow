import { isEmptyAnswer } from "@/lib/validation";
import type { LogicOperator, LogicRule, Question } from "@/types/form";

export function evaluateLogicCondition(
  operator: LogicOperator,
  expected: unknown,
  actual: unknown
): boolean {
  if (operator === "is_empty") return isEmptyAnswer(actual);
  if (operator === "is_answered") return !isEmptyAnswer(actual);

  if (isEmptyAnswer(actual)) return false;

  if (operator === "equals") {
    if (Array.isArray(actual)) {
      return actual.map(String).includes(String(expected));
    }
    return String(actual).trim().toLowerCase() === String(expected ?? "").trim().toLowerCase();
  }

  if (operator === "not_equals") {
    if (Array.isArray(actual)) {
      return !actual.map(String).includes(String(expected));
    }
    return String(actual).trim().toLowerCase() !== String(expected ?? "").trim().toLowerCase();
  }

  if (operator === "contains") {
    if (Array.isArray(actual)) {
      return actual
        .map((x) => String(x).toLowerCase())
        .some((x) => x.includes(String(expected ?? "").trim().toLowerCase()));
    }
    return String(actual).toLowerCase().includes(String(expected ?? "").trim().toLowerCase());
  }

  if (operator === "greater_than" || operator === "less_than") {
    const aNum = Number(actual);
    const eNum = Number(expected);
    if (isNaN(aNum) || isNaN(eNum)) return false;
    return operator === "greater_than" ? aNum > eNum : aNum < eNum;
  }

  return false;
}

export interface NextStepResolution {
  nextQuestionIndex: number | null;
  shouldFinish: boolean;
  redirectUrl: string | null;
}

export function resolveNextStep(
  orderedQuestions: Question[],
  logicRules: LogicRule[],
  currentIndex: number,
  answers: Record<string, unknown>
): NextStepResolution {
  const currentQ = orderedQuestions[currentIndex];
  if (!currentQ) {
    return { nextQuestionIndex: null, shouldFinish: true, redirectUrl: null };
  }

  const matchingRules = logicRules
    .filter((r) => r.source_question_id === currentQ.id)
    .sort((a, b) => a.position - b.position);

  const ansVal = answers[currentQ.id];
  for (const rule of matchingRules) {
    if (evaluateLogicCondition(rule.condition_operator, rule.condition_value, ansVal)) {
      if (rule.action_type === "skip_to_end") {
        return { nextQuestionIndex: null, shouldFinish: true, redirectUrl: null };
      }
      if (rule.action_type === "redirect_url") {
        return {
          nextQuestionIndex: null,
          shouldFinish: true,
          redirectUrl: rule.target_url || null,
        };
      }
      if (rule.action_type === "jump_to_question" && rule.target_question_id) {
        const targetIdx = orderedQuestions.findIndex(
          (q) => q.id === rule.target_question_id
        );
        if (targetIdx > currentIndex) {
          return {
            nextQuestionIndex: targetIdx,
            shouldFinish: false,
            redirectUrl: null,
          };
        }
      }
    }
  }

  if (currentIndex >= orderedQuestions.length - 1) {
    return { nextQuestionIndex: null, shouldFinish: true, redirectUrl: null };
  }

  return {
    nextQuestionIndex: currentIndex + 1,
    shouldFinish: false,
    redirectUrl: null,
  };
}

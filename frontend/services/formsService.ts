import { apiClient, API_BASE_URL } from "@/lib/api";
import type {
  FormAnalytics,
  FormComment,
  FormDetail,
  FormPage,
  FormResponseRecord,
  FormSettingsConfig,
  FormSummary,
  LogicActionType,
  LogicOperator,
  LogicRule,
  PublicForm,
  Question,
  QuestionSettings,
  QuestionType,
  ResponseSubmitPayload,
  ResponseSubmitResult,
  ThemeConfig,
  UploadedAsset,
  WelcomeScreenConfig,
} from "@/types/form";

export const formsService = {
  async listForms(params?: {
    search?: string;
    status?: string;
    sort_by?: string;
  }): Promise<FormSummary[]> {
    const query: Record<string, string> = {};
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.status && params.status !== "all") query.status = params.status;
    if (params?.sort_by) query.sort_by = params.sort_by;

    const res = await apiClient.get<FormSummary[]>("/forms", {
      params: Object.keys(query).length ? query : undefined,
    });
    return res.data;
  },

  async createForm(payload: {
    title?: string;
    description?: string | null;
    theme?: ThemeConfig;
    welcome_screen?: WelcomeScreenConfig;
    settings?: FormSettingsConfig;
    thank_you_message?: string;
  }): Promise<FormDetail> {
    const res = await apiClient.post<FormDetail>("/forms", payload);
    return res.data;
  },

  async getForm(formId: string): Promise<FormDetail> {
    const res = await apiClient.get<FormDetail>(`/forms/${formId}`);
    return res.data;
  },

  async updateForm(
    formId: string,
    payload: {
      title?: string;
      description?: string | null;
      theme?: ThemeConfig;
      welcome_screen?: WelcomeScreenConfig;
      settings?: FormSettingsConfig;
      thank_you_message?: string;
    }
  ): Promise<FormDetail> {
    const res = await apiClient.patch<FormDetail>(`/forms/${formId}`, payload);
    return res.data;
  },

  async deleteForm(formId: string): Promise<void> {
    await apiClient.delete(`/forms/${formId}`);
  },

  async duplicateForm(formId: string): Promise<FormDetail> {
    const res = await apiClient.post<FormDetail>(`/forms/${formId}/duplicate`);
    return res.data;
  },

  async publishForm(formId: string): Promise<FormDetail> {
    const res = await apiClient.post<FormDetail>(`/forms/${formId}/publish`);
    return res.data;
  },

  async unpublishForm(formId: string): Promise<FormDetail> {
    const res = await apiClient.post<FormDetail>(`/forms/${formId}/unpublish`);
    return res.data;
  },

  // --- Pages ---
  async addPage(
    formId: string,
    payload: { title: string; description?: string | null }
  ): Promise<FormPage> {
    const res = await apiClient.post<FormPage>(`/forms/${formId}/pages`, payload);
    return res.data;
  },

  async updatePage(
    formId: string,
    pageId: string,
    payload: { title?: string; description?: string | null; position?: number }
  ): Promise<FormPage> {
    const res = await apiClient.patch<FormPage>(
      `/forms/${formId}/pages/${pageId}`,
      payload
    );
    return res.data;
  },

  async deletePage(formId: string, pageId: string): Promise<void> {
    await apiClient.delete(`/forms/${formId}/pages/${pageId}`);
  },

  // --- Questions ---
  async addQuestion(
    formId: string,
    payload: {
      title: string;
      description?: string | null;
      type: QuestionType;
      page_id?: string | null;
      position?: number;
      required?: boolean;
      settings?: QuestionSettings;
      options?: Array<{ label: string; value?: string; position?: number }>;
    }
  ): Promise<Question> {
    const res = await apiClient.post<Question>(`/forms/${formId}/questions`, payload);
    return res.data;
  },

  async updateQuestion(
    questionId: string,
    payload: {
      title?: string;
      description?: string | null;
      type?: QuestionType;
      page_id?: string | null;
      required?: boolean;
      settings?: QuestionSettings;
      options?: Array<{ id?: string; label: string; value?: string; position?: number }>;
    }
  ): Promise<Question> {
    const res = await apiClient.patch<Question>(`/questions/${questionId}`, payload);
    return res.data;
  },

  async deleteQuestion(questionId: string): Promise<void> {
    await apiClient.delete(`/questions/${questionId}`);
  },

  async reorderQuestions(formId: string, questionIds: string[]): Promise<Question[]> {
    const res = await apiClient.put<Question[]>(`/forms/${formId}/questions/reorder`, {
      question_ids: questionIds,
    });
    return res.data;
  },

  // --- Logic Rules ---
  async addLogicRule(
    formId: string,
    payload: {
      source_question_id: string;
      condition_operator: LogicOperator;
      condition_value?: unknown;
      action_type: LogicActionType;
      target_question_id?: string | null;
      target_url?: string | null;
    }
  ): Promise<LogicRule> {
    const res = await apiClient.post<LogicRule>(
      `/forms/${formId}/logic-rules`,
      payload
    );
    return res.data;
  },

  async updateLogicRule(
    formId: string,
    ruleId: string,
    payload: Partial<{
      source_question_id: string;
      condition_operator: LogicOperator;
      condition_value: unknown;
      action_type: LogicActionType;
      target_question_id: string | null;
      target_url: string | null;
    }>
  ): Promise<LogicRule> {
    const res = await apiClient.patch<LogicRule>(
      `/forms/${formId}/logic-rules/${ruleId}`,
      payload
    );
    return res.data;
  },

  async deleteLogicRule(formId: string, ruleId: string): Promise<void> {
    await apiClient.delete(`/forms/${formId}/logic-rules/${ruleId}`);
  },

  // --- Comments ---
  async addComment(
    formId: string,
    payload: { question_id?: string | null; author_name?: string; content: string }
  ): Promise<FormComment> {
    const res = await apiClient.post<FormComment>(
      `/forms/${formId}/comments`,
      payload
    );
    return res.data;
  },

  async toggleCommentResolved(
    formId: string,
    commentId: string
  ): Promise<FormComment> {
    const res = await apiClient.patch<FormComment>(
      `/forms/${formId}/comments/${commentId}/resolve`
    );
    return res.data;
  },

  async deleteComment(formId: string, commentId: string): Promise<void> {
    await apiClient.delete(`/forms/${formId}/comments/${commentId}`);
  },

  // --- Public ---
  async getPublicForm(shareId: string): Promise<PublicForm> {
    const res = await apiClient.get<PublicForm>(`/public/forms/${shareId}`);
    return res.data;
  },

  async submitPublicResponse(
    shareId: string,
    payload: ResponseSubmitPayload
  ): Promise<ResponseSubmitResult> {
    const res = await apiClient.post<ResponseSubmitResult>(
      `/public/forms/${shareId}/responses`,
      payload
    );
    return res.data;
  },

  async uploadPublicFile(
    shareId: string,
    file: File,
    questionId?: string
  ): Promise<UploadedAsset> {
    const formData = new FormData();
    formData.append("file", file);
    if (questionId) formData.append("question_id", questionId);
    const res = await apiClient.post<UploadedAsset>(
      `/public/forms/${shareId}/upload`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data;
  },

  // --- Results ---
  async listResponses(
    formId: string,
    params?: { limit?: number; offset?: number }
  ): Promise<FormResponseRecord[]> {
    const res = await apiClient.get<FormResponseRecord[]>(
      `/forms/${formId}/responses`,
      { params }
    );
    return res.data;
  },

  async getResponse(formId: string, responseId: string): Promise<FormResponseRecord> {
    const res = await apiClient.get<FormResponseRecord>(
      `/forms/${formId}/responses/${responseId}`
    );
    return res.data;
  },

  async getAnalytics(formId: string): Promise<FormAnalytics> {
    const res = await apiClient.get<FormAnalytics>(`/forms/${formId}/analytics`);
    return res.data;
  },

  getCsvExportUrl(formId: string): string {
    return `${API_BASE_URL}/forms/${formId}/responses/export`;
  },
};

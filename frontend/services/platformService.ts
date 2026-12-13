import { apiClient, API_BASE_URL } from "@/lib/api";
import type {
  AIGenerateResponse,
  Automation,
  AutomationActionStep,
  AutomationExecution,
  Contact,
  ContactList,
  InsightsData,
  Integration,
  IntegrationLog,
  LandingPage,
  LandingPageBlock,
  UploadedAsset,
  Workspace,
  WorkspaceMember,
} from "@/types/form";

export const platformService = {
  // --- Contacts ---
  async listContacts(params?: {
    search?: string;
    list_id?: string;
    consent?: boolean;
  }): Promise<Contact[]> {
    const res = await apiClient.get<Contact[]>("/contacts", { params });
    return res.data;
  },

  async createContact(payload: {
    email: string;
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
    company?: string | null;
    marketing_consent?: boolean;
    tags?: string[];
    list_ids?: string[];
  }): Promise<Contact> {
    const res = await apiClient.post<Contact>("/contacts", payload);
    return res.data;
  },

  async updateContact(
    contactId: string,
    payload: Partial<{
      email: string;
      first_name: string | null;
      last_name: string | null;
      phone: string | null;
      company: string | null;
      marketing_consent: boolean;
      tags: string[];
      list_ids: string[];
    }>
  ): Promise<Contact> {
    const res = await apiClient.patch<Contact>(`/contacts/${contactId}`, payload);
    return res.data;
  },

  async deleteContact(contactId: string): Promise<void> {
    await apiClient.delete(`/contacts/${contactId}`);
  },

  async listContactLists(): Promise<ContactList[]> {
    const res = await apiClient.get<ContactList[]>("/contacts/lists");
    return res.data;
  },

  async createContactList(payload: {
    name: string;
    description?: string | null;
  }): Promise<ContactList> {
    const res = await apiClient.post<ContactList>("/contacts/lists", payload);
    return res.data;
  },

  async deleteContactList(listId: string): Promise<void> {
    await apiClient.delete(`/contacts/lists/${listId}`);
  },

  async importContactsCsv(file: File): Promise<{
    imported: number;
    skipped_duplicates: number;
    invalid_rows: number;
  }> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiClient.post("/contacts/import", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  getContactsExportUrl(): string {
    return `${API_BASE_URL}/contacts/export`;
  },

  // --- Automations ---
  async listAutomations(): Promise<Automation[]> {
    const res = await apiClient.get<Automation[]>("/automations");
    return res.data;
  },

  async createAutomation(payload: {
    name: string;
    description?: string | null;
    enabled?: boolean;
    trigger_type: "form_submission" | "contact_created" | "scheduled_time";
    trigger_config?: Record<string, unknown>;
    actions: AutomationActionStep[];
  }): Promise<Automation> {
    const res = await apiClient.post<Automation>("/automations", payload);
    return res.data;
  },

  async updateAutomation(
    automationId: string,
    payload: Partial<{
      name: string;
      description: string | null;
      enabled: boolean;
      trigger_type: "form_submission" | "contact_created" | "scheduled_time";
      trigger_config: Record<string, unknown>;
      actions: AutomationActionStep[];
    }>
  ): Promise<Automation> {
    const res = await apiClient.patch<Automation>(
      `/automations/${automationId}`,
      payload
    );
    return res.data;
  },

  async deleteAutomation(automationId: string): Promise<void> {
    await apiClient.delete(`/automations/${automationId}`);
  },

  async runAutomation(
    automationId: string,
    context?: Record<string, unknown>
  ): Promise<AutomationExecution> {
    const res = await apiClient.post<AutomationExecution>(
      `/automations/${automationId}/run`,
      context ?? undefined
    );
    return res.data;
  },

  async listExecutions(automationId: string): Promise<AutomationExecution[]> {
    const res = await apiClient.get<AutomationExecution[]>(
      `/automations/${automationId}/executions`
    );
    return res.data;
  },

  async retryExecution(executionId: string): Promise<AutomationExecution> {
    const res = await apiClient.post<AutomationExecution>(
      `/automation-executions/${executionId}/retry`
    );
    return res.data;
  },

  // --- Integrations ---
  async listIntegrations(): Promise<Integration[]> {
    const res = await apiClient.get<Integration[]>("/integrations");
    return res.data;
  },

  async updateIntegration(
    integrationId: string,
    payload: {
      name?: string;
      config?: Record<string, unknown>;
      credentials?: Record<string, string>;
      enabled?: boolean;
    }
  ): Promise<Integration> {
    const res = await apiClient.patch<Integration>(
      `/integrations/${integrationId}`,
      payload
    );
    return res.data;
  },

  async testIntegration(integrationId: string): Promise<IntegrationLog> {
    const res = await apiClient.post<IntegrationLog>(
      `/integrations/${integrationId}/test`
    );
    return res.data;
  },

  async listIntegrationLogs(integrationId: string): Promise<IntegrationLog[]> {
    const res = await apiClient.get<IntegrationLog[]>(
      `/integrations/${integrationId}/logs`
    );
    return res.data;
  },

  // --- Landing Pages ---
  async listPages(): Promise<LandingPage[]> {
    const res = await apiClient.get<LandingPage[]>("/pages");
    return res.data;
  },

  async createPage(payload: {
    title: string;
    slug?: string;
    description?: string | null;
    blocks?: LandingPageBlock[];
  }): Promise<LandingPage> {
    const res = await apiClient.post<LandingPage>("/pages", payload);
    return res.data;
  },

  async getPage(pageId: string): Promise<LandingPage> {
    const res = await apiClient.get<LandingPage>(`/pages/${pageId}`);
    return res.data;
  },

  async updatePage(
    pageId: string,
    payload: Partial<{
      title: string;
      slug: string;
      description: string | null;
      status: "draft" | "published";
      blocks: LandingPageBlock[];
      theme: Record<string, string>;
    }>
  ): Promise<LandingPage> {
    const res = await apiClient.patch<LandingPage>(`/pages/${pageId}`, payload);
    return res.data;
  },

  async deletePage(pageId: string): Promise<void> {
    await apiClient.delete(`/pages/${pageId}`);
  },

  async getPublicPage(slug: string): Promise<LandingPage> {
    const res = await apiClient.get<LandingPage>(`/public/pages/${slug}`);
    return res.data;
  },

  // --- Workspace & Team ---
  async getWorkspace(): Promise<Workspace> {
    const res = await apiClient.get<Workspace>("/workspace");
    return res.data;
  },

  async updateWorkspace(name: string): Promise<Workspace> {
    const res = await apiClient.patch<Workspace>("/workspace", { name });
    return res.data;
  },

  async listMembers(): Promise<WorkspaceMember[]> {
    const res = await apiClient.get<WorkspaceMember[]>("/workspace/members");
    return res.data;
  },

  async addMember(payload: {
    name: string;
    email: string;
    role: string;
  }): Promise<WorkspaceMember> {
    const res = await apiClient.post<WorkspaceMember>(
      "/workspace/members",
      payload
    );
    return res.data;
  },

  async updateMember(
    memberId: string,
    payload: { role?: string; status?: string }
  ): Promise<WorkspaceMember> {
    const res = await apiClient.patch<WorkspaceMember>(
      `/workspace/members/${memberId}`,
      payload
    );
    return res.data;
  },

  async deleteMember(memberId: string): Promise<void> {
    await apiClient.delete(`/workspace/members/${memberId}`);
  },

  // --- Insights & AI ---
  async getInsights(params?: {
    days?: number;
    form_id?: string;
  }): Promise<InsightsData> {
    const res = await apiClient.get<InsightsData>("/insights", { params });
    return res.data;
  },

  async aiAssist(payload: {
    prompt: string;
    mode:
      | "generate_form"
      | "suggest_questions"
      | "improve_wording"
      | "summarize_responses";
    form_id?: string;
  }): Promise<AIGenerateResponse> {
    const res = await apiClient.post<AIGenerateResponse>("/ai/assist", payload);
    return res.data;
  },

  async uploadAsset(file: File, formId?: string): Promise<UploadedAsset> {
    const fd = new FormData();
    fd.append("file", file);
    if (formId) fd.append("form_id", formId);
    const res = await apiClient.post<UploadedAsset>("/uploads", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
};

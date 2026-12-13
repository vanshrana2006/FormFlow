export type FormStatus = "draft" | "published";

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating"
  | "phone"
  | "website"
  | "date"
  | "opinion_scale"
  | "nps"
  | "checkbox"
  | "picture_choice"
  | "legal"
  | "statement"
  | "file_upload"
  | "address"
  | "ranking"
  | "matrix";

export type LogicOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "greater_than"
  | "less_than"
  | "is_answered"
  | "is_empty";

export type LogicActionType =
  | "jump_to_question"
  | "skip_to_end"
  | "redirect_url";

export interface ThemeConfig {
  background_color: string;
  text_color?: string;
  accent_color: string;
  button_text_color?: string;
  font_family: string;
  font_size?: "sm" | "md" | "lg" | string;
  alignment?: "left" | "center" | string;
  form_width?: "narrow" | "medium" | "wide" | string;
  button_style?: "rounded" | "pill" | "square" | string;
  button_text?: string | null;
  logo_url?: string | null;
  background_image_url?: string | null;
}

export interface WelcomeScreenConfig {
  enabled: boolean;
  title: string;
  description?: string | null;
  button_text: string;
}

export interface FormSettingsConfig {
  show_progress_bar: boolean;
  show_question_numbers: boolean;
  redirect_url?: string | null;
  collect_contact: boolean;
  consent_required: boolean;
}

export interface FormPage {
  id: string;
  form_id: string;
  title: string;
  description: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface LogicRule {
  id: string;
  form_id: string;
  source_question_id: string;
  condition_operator: LogicOperator;
  condition_value: unknown;
  action_type: LogicActionType;
  target_question_id: string | null;
  target_url: string | null;
  position: number;
  created_at: string;
}

export interface FormComment {
  id: string;
  form_id: string;
  question_id: string | null;
  author_name: string;
  content: string;
  resolved: boolean;
  created_at: string;
}

export interface QuestionOption {
  id: string;
  question_id: string;
  label: string;
  value: string;
  position: number;
}

export interface QuestionSettings {
  placeholder?: string;
  max_length?: number | null;
  min_value?: number | null;
  max_value?: number | null;
  rating_scale?: number;
  shape?: "star" | "number";
  yes_label?: string;
  no_label?: string;
  left_label?: string;
  right_label?: string;
  min_selections?: number | null;
  max_selections?: number | null;
  min_date?: string | null;
  max_date?: string | null;
  consent_text?: string;
  button_text?: string;
  max_size_mb?: number;
  rows?: string[];
  columns?: string[];
  [key: string]: unknown;
}

export interface Question {
  id: string;
  form_id: string;
  page_id?: string | null;
  title: string;
  description: string | null;
  type: QuestionType;
  position: number;
  required: boolean;
  settings: QuestionSettings;
  options: QuestionOption[];
  created_at: string;
  updated_at: string;
}

export interface FormSummary {
  id: string;
  workspace_id?: string | null;
  title: string;
  description: string | null;
  status: FormStatus;
  share_id: string | null;
  theme: ThemeConfig;
  welcome_screen?: WelcomeScreenConfig;
  settings?: FormSettingsConfig;
  thank_you_message: string;
  question_count: number;
  response_count: number;
  created_at: string;
  updated_at: string;
}

export interface FormDetail {
  id: string;
  workspace_id?: string | null;
  title: string;
  description: string | null;
  status: FormStatus;
  share_id: string | null;
  theme: ThemeConfig;
  welcome_screen: WelcomeScreenConfig;
  settings: FormSettingsConfig;
  thank_you_message: string;
  pages: FormPage[];
  questions: Question[];
  logic_rules: LogicRule[];
  comments: FormComment[];
  response_count: number;
  created_at: string;
  updated_at: string;
}

export interface PublicForm {
  id: string;
  title: string;
  description: string | null;
  share_id: string;
  theme: ThemeConfig;
  welcome_screen: WelcomeScreenConfig;
  settings: FormSettingsConfig;
  thank_you_message: string;
  pages: FormPage[];
  questions: Question[];
  logic_rules: LogicRule[];
}

export interface AnswerItem {
  id: string;
  response_id: string;
  question_id: string;
  answer_value: unknown;
}

export interface FormResponseRecord {
  id: string;
  form_id: string;
  submitted_at: string;
  completion_status: string;
  answers: AnswerItem[];
}

export interface ResponseSubmitPayload {
  answers: Array<{
    question_id: string;
    value: unknown;
  }>;
  client_submission_id?: string;
}

export interface ResponseSubmitResult {
  id: string;
  form_id: string;
  submitted_at: string;
  completion_status: string;
  thank_you_message: string;
  redirect_url?: string | null;
}

export interface OptionCountStat {
  label: string;
  value: string;
  count: number;
  percentage: number;
}

export interface RatingDistributionStat {
  rating: number;
  count: number;
  percentage: number;
}

export interface QuestionAnalytics {
  question_id: string;
  title: string;
  type: QuestionType;
  required: boolean;
  total_answers: number;
  option_counts: OptionCountStat[];
  average_rating: number | null;
  rating_scale: number | null;
  rating_distribution: RatingDistributionStat[];
  min_number: number | null;
  max_number: number | null;
  average_number: number | null;
  nps_score?: number | null;
  promoters?: number | null;
  passives?: number | null;
  detractors?: number | null;
  sample_values: unknown[];
}

export interface TrendPoint {
  date: string;
  count: number;
}

export interface FormAnalytics {
  form_id: string;
  form_title: string;
  total_responses: number;
  completed_responses: number;
  completion_rate: number;
  last_submitted_at: string | null;
  daily_trend?: TrendPoint[];
  questions: QuestionAnalytics[];
}

// --- Platform Types ---
export interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "editor" | "viewer";
  status: "active" | "invited" | "inactive";
  created_at: string;
}

export interface Contact {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  company: string | null;
  marketing_consent: boolean;
  tags: string[];
  list_ids: string[];
  source_form_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactList {
  id: string;
  name: string;
  description: string | null;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface AutomationActionStep {
  type:
    | "internal_notification"
    | "update_contact"
    | "add_to_list"
    | "send_webhook"
    | "delay";
  config: Record<string, unknown>;
}

export interface Automation {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
  trigger_type: "form_submission" | "contact_created" | "scheduled_time";
  trigger_config: Record<string, unknown>;
  actions: AutomationActionStep[];
  execution_count: number;
  last_status: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationExecution {
  id: string;
  automation_id: string;
  trigger_event_id: string | null;
  status: string;
  attempts: number;
  step_results: Array<Record<string, unknown>>;
  error_message: string | null;
  executed_at: string;
}

export interface Integration {
  id: string;
  provider: string;
  name: string;
  status: "unconfigured" | "configured" | "error";
  config: Record<string, unknown>;
  has_credentials: boolean;
  enabled: boolean;
  requires_external_credentials: boolean;
  last_tested_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IntegrationLog {
  id: string;
  integration_id: string;
  event_type: string;
  status: string;
  http_status: number | null;
  request_summary: Record<string, unknown>;
  response_summary: string | null;
  error_message: string | null;
  attempts: number;
  created_at: string;
}

export interface LandingPageBlock {
  id: string;
  type: "hero" | "text" | "image" | "form_embed" | "cta";
  data: Record<string, unknown>;
}

export interface LandingPage {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  status: "draft" | "published";
  blocks: LandingPageBlock[];
  theme: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface InsightsData {
  total_forms: number;
  published_forms: number;
  total_responses: number;
  average_completion_rate: number;
  daily_trend: TrendPoint[];
  form_comparison: Array<{
    form_id: string;
    title: string;
    status: string;
    total_responses: number;
    completion_rate: number;
    last_submitted_at: string | null;
  }>;
}

export interface AIGenerateResponse {
  provider_mode: string;
  external_llm_configured: boolean;
  message: string;
  suggested_title: string | null;
  suggested_description: string | null;
  questions: Array<{
    title: string;
    description: string | null;
    type: QuestionType;
    required: boolean;
    options: string[];
  }>;
  summary_points: string[];
}

export interface UploadedAsset {
  id: string;
  form_id: string | null;
  question_id: string | null;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  download_url: string;
  created_at: string;
}

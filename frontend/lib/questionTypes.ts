import type { QuestionType } from "@/types/form";

export type QuestionCategory =
  | "Text"
  | "Choices"
  | "Contact & Numbers"
  | "Rating & Ranking"
  | "Structure & Legal"
  | "Advanced";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  shortLabel: string;
  description: string;
  category: QuestionCategory;
  bgColor: string;
  textColor: string;
  defaultTitle: string;
}

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short Text",
    shortLabel: "Short text",
    description: "Names, titles, or brief single-line answers",
    category: "Text",
    bgColor: "#EBF3FE",
    textColor: "#1D63DC",
    defaultTitle: "What is your answer?",
  },
  {
    type: "long_text",
    label: "Long Text",
    shortLabel: "Long text",
    description: "Detailed feedback, stories, or multi-line responses",
    category: "Text",
    bgColor: "#EEF0FF",
    textColor: "#4F46E5",
    defaultTitle: "Tell us more about this...",
  },
  {
    type: "multiple_choice",
    label: "Multiple Choice",
    shortLabel: "Multiple choice",
    description: "Pick one option from a visible list of choices",
    category: "Choices",
    bgColor: "#F4EEFE",
    textColor: "#7C3AED",
    defaultTitle: "Which option do you prefer?",
  },
  {
    type: "checkbox",
    label: "Checkboxes",
    shortLabel: "Checkboxes",
    description: "Select multiple options from a checklist",
    category: "Choices",
    bgColor: "#F5F0FF",
    textColor: "#6D28D9",
    defaultTitle: "Select all that apply",
  },
  {
    type: "dropdown",
    label: "Dropdown",
    shortLabel: "Dropdown",
    description: "Compact selectable list of options",
    category: "Choices",
    bgColor: "#E8F7F5",
    textColor: "#0D9488",
    defaultTitle: "Select an option from the list",
  },
  {
    type: "picture_choice",
    label: "Picture Choice",
    shortLabel: "Picture choice",
    description: "Visual choice cards for clear side-by-side selection",
    category: "Choices",
    bgColor: "#FDF2F8",
    textColor: "#DB2777",
    defaultTitle: "Choose an option below",
  },
  {
    type: "yes_no",
    label: "Yes/No",
    shortLabel: "Yes/No",
    description: "Simple binary choice with quick keyboard shortcuts",
    category: "Choices",
    bgColor: "#FCEEF2",
    textColor: "#E11D48",
    defaultTitle: "Do you agree with this?",
  },
  {
    type: "email",
    label: "Email",
    shortLabel: "Email",
    description: "Validated email address input",
    category: "Contact & Numbers",
    bgColor: "#FEF3E2",
    textColor: "#D97706",
    defaultTitle: "What's your email address?",
  },
  {
    type: "phone",
    label: "Phone Number",
    shortLabel: "Phone",
    description: "Validated international or local phone number",
    category: "Contact & Numbers",
    bgColor: "#FFF7ED",
    textColor: "#EA580C",
    defaultTitle: "What's your phone number?",
  },
  {
    type: "website",
    label: "Website",
    shortLabel: "Website",
    description: "Validated http:// or https:// web URL",
    category: "Contact & Numbers",
    bgColor: "#ECFEFF",
    textColor: "#0891B2",
    defaultTitle: "Share your website URL",
  },
  {
    type: "address",
    label: "Address",
    shortLabel: "Address",
    description: "Structured street, city, state, postal code, and country",
    category: "Contact & Numbers",
    bgColor: "#F0FDF4",
    textColor: "#15803D",
    defaultTitle: "What is your mailing address?",
  },
  {
    type: "number",
    label: "Number",
    shortLabel: "Number",
    description: "Numeric values with optional min and max bounds",
    category: "Contact & Numbers",
    bgColor: "#EAF7EE",
    textColor: "#059669",
    defaultTitle: "Enter a number",
  },
  {
    type: "date",
    label: "Date",
    shortLabel: "Date",
    description: "Calendar date picker with optional date range",
    category: "Contact & Numbers",
    bgColor: "#EFF6FF",
    textColor: "#2563EB",
    defaultTitle: "Select a date",
  },
  {
    type: "rating",
    label: "Rating",
    shortLabel: "Rating",
    description: "Customizable star or numeric satisfaction scale",
    category: "Rating & Ranking",
    bgColor: "#FEF8E1",
    textColor: "#CA8A04",
    defaultTitle: "How would you rate your experience?",
  },
  {
    type: "opinion_scale",
    label: "Opinion Scale",
    shortLabel: "Opinion scale",
    description: "Numbered rating scale with low and high labels",
    category: "Rating & Ranking",
    bgColor: "#FEFCE8",
    textColor: "#A16207",
    defaultTitle: "How strongly do you agree?",
  },
  {
    type: "nps",
    label: "Net Promoter Score",
    shortLabel: "NPS",
    description: "Standard 0–10 loyalty scale with Promoter analytics",
    category: "Rating & Ranking",
    bgColor: "#F0FDF4",
    textColor: "#16A34A",
    defaultTitle: "How likely are you to recommend us to a friend or colleague?",
  },
  {
    type: "ranking",
    label: "Ranking",
    shortLabel: "Ranking",
    description: "Order options from highest to lowest priority",
    category: "Rating & Ranking",
    bgColor: "#F5F3FF",
    textColor: "#7C3AED",
    defaultTitle: "Rank these options in order of preference",
  },
  {
    type: "matrix",
    label: "Matrix",
    shortLabel: "Matrix",
    description: "Evaluate multiple items across consistent rating columns",
    category: "Advanced",
    bgColor: "#F1F5F9",
    textColor: "#334155",
    defaultTitle: "Rate each aspect below",
  },
  {
    type: "file_upload",
    label: "File Upload",
    shortLabel: "File upload",
    description: "Accept documents or images up to 5 MB stored securely",
    category: "Advanced",
    bgColor: "#ECFDF5",
    textColor: "#047857",
    defaultTitle: "Upload your file",
  },
  {
    type: "legal",
    label: "Legal / Consent",
    shortLabel: "Legal",
    description: "Capture explicit terms or privacy policy consent",
    category: "Structure & Legal",
    bgColor: "#FEF2F2",
    textColor: "#B91C1C",
    defaultTitle: "Consent & Terms",
  },
  {
    type: "statement",
    label: "Statement",
    shortLabel: "Statement",
    description: "Display section intro or helpful context with no input",
    category: "Structure & Legal",
    bgColor: "#F4F4F5",
    textColor: "#3F3F46",
    defaultTitle: "Welcome to the next section",
  },
];

export const QUESTION_TYPE_MAP: Record<QuestionType, QuestionTypeMeta> =
  QUESTION_TYPES.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<QuestionType, QuestionTypeMeta>
  );

export const QUESTION_CATEGORIES: QuestionCategory[] = [
  "Text",
  "Choices",
  "Contact & Numbers",
  "Rating & Ranking",
  "Structure & Legal",
  "Advanced",
];

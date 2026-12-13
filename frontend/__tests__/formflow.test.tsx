import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/components/common/ToastProvider";
import { FormFlowLogo, FormFlowMark } from "@/components/common/FormFlowLogo";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { CreateFormModal } from "@/components/dashboard/CreateFormModal";
import { AddContentModal } from "@/components/builder/AddContentModal";
import { BuilderRightPanel } from "@/components/builder/BuilderRightPanel";
import { BuilderLeftPanel } from "@/components/builder/BuilderLeftPanel";
import { WorkflowEditor } from "@/components/builder/WorkflowEditor";
import { ConversationalFormPlayer } from "@/components/respondent/ConversationalFormPlayer";
import { ResultsClient } from "@/components/results/ResultsClient";
import { InteractiveFormDemo } from "@/components/landing/InteractiveFormDemo";
import { LandingUniverseClient } from "@/components/landing/LandingUniverseClient";
import LoginPage from "@/app/login/page";
import { formatRelativeTime } from "@/lib/formatters";
import { isSafeAssetUrl, isSafeHttpUrl } from "@/lib/validation";
import { authService } from "@/services/authService";
import { formsService } from "@/services/formsService";
import type { FormDetail, FormSummary, Question } from "@/types/form";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
}));

const sampleTheme = {
  background_color: "#FFFFFF",
  text_color: "#191919",
  accent_color: "#0445AF",
  button_text_color: "#FFFFFF",
  font_family: "Inter",
  font_size: "md",
  alignment: "left",
  form_width: "medium",
  button_style: "rounded",
  button_text: "Continue",
  logo_url: null,
  background_image_url: null,
};

const sampleWelcome = {
  enabled: false,
  title: "Welcome!",
  description: "Intro",
  button_text: "Start",
};

const sampleSettings = {
  show_progress_bar: true,
  show_question_numbers: true,
  redirect_url: null,
  collect_contact: true,
  consent_required: false,
};

const sampleQuestions: Question[] = [
  {
    id: "q-1",
    form_id: "f-1",
    page_id: "p-1",
    title: "What is your name?",
    description: "Required field",
    type: "short_text",
    position: 0,
    required: true,
    settings: { placeholder: "Jane Doe", max_length: 100 },
    options: [],
    created_at: "2026-12-10T10:00:00Z",
    updated_at: "2026-12-10T10:00:00Z",
  },
  {
    id: "q-2",
    form_id: "f-1",
    page_id: "p-1",
    title: "What is your email?",
    description: null,
    type: "email",
    position: 1,
    required: true,
    settings: { placeholder: "name@example.com" },
    options: [],
    created_at: "2026-12-10T10:00:00Z",
    updated_at: "2026-12-10T10:00:00Z",
  },
  {
    id: "q-3",
    form_id: "f-1",
    page_id: "p-1",
    title: "Years of experience",
    description: null,
    type: "number",
    position: 2,
    required: true,
    settings: { placeholder: "Enter years", min_value: 1, max_value: 50 },
    options: [],
    created_at: "2026-12-10T10:00:00Z",
    updated_at: "2026-12-10T10:00:00Z",
  },
];

const sampleFormDetail: FormDetail = {
  id: "f-1",
  title: "Customer Feedback Survey",
  description: "Tell us what you think",
  status: "published",
  share_id: "custfeed",
  theme: sampleTheme,
  welcome_screen: sampleWelcome,
  settings: sampleSettings,
  thank_you_message: "Thanks for completing our survey!",
  pages: [
    {
      id: "p-1",
      form_id: "f-1",
      title: "Page 1",
      description: null,
      position: 0,
      created_at: "2026-12-10T10:00:00Z",
      updated_at: "2026-12-10T10:00:00Z",
    },
  ],
  questions: sampleQuestions,
  logic_rules: [],
  comments: [],
  response_count: 2,
  created_at: "2026-12-10T10:00:00Z",
  updated_at: "2026-12-10T10:00:00Z",
};

const sampleFormSummary: FormSummary = {
  id: "f-1",
  title: "Customer Feedback Survey",
  description: "Tell us what you think",
  status: "published",
  share_id: "custfeed",
  theme: sampleTheme,
  thank_you_message: "Thanks for completing our survey!",
  question_count: 3,
  response_count: 2,
  created_at: "2026-12-10T10:00:00Z",
  updated_at: "2026-12-10T10:00:00Z",
};

beforeEach(() => {
  vi.restoreAllMocks();
  pushMock.mockReset();
});

describe("Timestamp UTC formatting", () => {
  it("formats recent UTC timestamps as Just now even without trailing Z", () => {
    const tenSecondsAgoUtc = new Date(Date.now() - 10000)
      .toISOString()
      .replace("Z", "");
    expect(formatRelativeTime(tenSecondsAgoUtc)).toBe("Just now");
  });
});

describe("Dashboard operations", () => {
  it("lists forms, creates a new form, duplicates, and deletes", async () => {
    const user = userEvent.setup();
    vi.spyOn(formsService, "listForms").mockResolvedValue([sampleFormSummary]);
    const createSpy = vi.spyOn(formsService, "createForm").mockResolvedValue({
      ...sampleFormDetail,
      id: "f-new",
      title: "Product Survey",
    });
    const dupSpy = vi.spyOn(formsService, "duplicateForm").mockResolvedValue({
      ...sampleFormDetail,
      id: "f-copy",
      title: "Customer Feedback Survey (Copy)",
      status: "draft",
      share_id: null,
    });
    const delSpy = vi.spyOn(formsService, "deleteForm").mockResolvedValue();

    render(
      <ToastProvider>
        <DashboardClient />
      </ToastProvider>
    );

    expect(
      await screen.findByRole("heading", { name: "Customer Feedback Survey" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /create new form/i }));
    const nameInput = screen.getByLabelText(/form name/i);
    await user.type(nameInput, "Product Survey");
    await user.click(screen.getByRole("button", { name: /^create form$/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        title: "Product Survey",
        description: null,
      });
      expect(pushMock).toHaveBeenCalledWith("/forms/f-new/edit");
    });

    await user.click(
      screen.getByRole("button", { name: /actions for customer feedback survey/i })
    );
    await user.click(screen.getByRole("button", { name: /duplicate/i }));
    await waitFor(() => expect(dupSpy).toHaveBeenCalledWith("f-1"));
    expect(
      await screen.findByRole("heading", {
        name: "Customer Feedback Survey (Copy)",
      })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /actions for customer feedback survey$/i })
    );
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    await user.click(screen.getByRole("button", { name: /delete form/i }));
    await waitFor(() => expect(delSpy).toHaveBeenCalledWith("f-1"));
  });
});

describe("Add Content Modal & Question Editing", () => {
  it("filters question types and triggers selection", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <AddContentModal open onSelectType={onSelect} onClose={onClose} />
    );

    const search = screen.getByLabelText(/search question types/i);
    await user.type(search, "Net Promoter");
    expect(screen.getByText("Net Promoter Score")).toBeInTheDocument();
    expect(screen.queryByText("Short Text")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /net promoter score/i })
    );
    expect(onSelect).toHaveBeenCalledWith("nps");
    expect(onClose).toHaveBeenCalled();
  });

  it("renders type-specific settings and updates required & number bounds", async () => {
    const user = userEvent.setup();
    const onChangeQuestion = vi.fn();

    render(
      <BuilderRightPanel
        form={sampleFormDetail}
        selectedQuestion={sampleQuestions[2]}
        selectedWelcome={false}
        selectedEnding={false}
        onChangeQuestion={onChangeQuestion}
        onChangeQuestionType={vi.fn()}
        onChangeWelcome={vi.fn()}
        onChangeThankYou={vi.fn()}
        onDuplicateQuestion={vi.fn()}
        onDeleteQuestion={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/min value/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/max characters/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("switch", { name: /required question/i }));
    expect(onChangeQuestion).toHaveBeenCalledWith({ required: false });
  });

  it("supports keyboard drag-and-drop reordering in left panel", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        const text = this.textContent || "";
        let index = 0;
        if (text.includes("What is your email?")) index = 1;
        else if (text.includes("Years of experience")) index = 2;
        const top = index * 48;
        return {
          top,
          bottom: top + 44,
          left: 0,
          right: 240,
          width: 240,
          height: 44,
          x: 0,
          y: top,
          toJSON: () => {},
        } as DOMRect;
      });

    render(
      <BuilderLeftPanel
        pages={sampleFormDetail.pages}
        questions={sampleQuestions}
        selectedId="q-1"
        onSelectQuestion={vi.fn()}
        onSelectEnding={vi.fn()}
        onOpenAddContent={vi.fn()}
        onReorder={onReorder}
        onDuplicateQuestion={vi.fn()}
        onDeleteQuestion={vi.fn()}
      />
    );

    const dragHandle = screen.getByRole("button", {
      name: /reorder question 1/i,
    });
    dragHandle.focus();
    await user.keyboard(" ");
    await user.keyboard("{ArrowDown}");
    await user.keyboard(" ");

    await waitFor(() => {
      expect(onReorder).toHaveBeenCalledWith(["q-2", "q-1", "q-3"]);
    });

    rectSpy.mockRestore();
  });
});

describe("Preview, Conditional Logic & Public Respondent Experience", () => {
  it("supports live preview mode without submitting to backend", async () => {
    const user = userEvent.setup();
    const submitSpy = vi.spyOn(formsService, "submitPublicResponse");

    render(
      <ConversationalFormPlayer
        form={{
          ...sampleFormDetail,
          questions: [sampleQuestions[0]],
        }}
        mode="preview"
      />
    );

    expect(screen.getByText("Live Preview")).toBeInTheDocument();
    await user.type(screen.getByLabelText("What is your name?"), "Alice");
    await user.click(screen.getByRole("button", { name: /submit/i }));

    expect(
      await screen.findByText("Thanks for completing our survey!")
    ).toBeInTheDocument();
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it("evaluates conditional logic jumps and jumps back cleanly along visited history", async () => {
    const user = userEvent.setup();
    render(
      <ConversationalFormPlayer
        form={{
          ...sampleFormDetail,
          logic_rules: [
            {
              id: "rule-1",
              form_id: "f-1",
              source_question_id: "q-1",
              condition_operator: "equals",
              condition_value: "skip",
              action_type: "jump_to_question",
              target_question_id: "q-3",
              target_url: null,
              position: 0,
              created_at: "2026-12-10T10:00:00Z",
            },
          ],
        }}
        mode="preview"
      />
    );

    await user.type(screen.getByLabelText("What is your name?"), "skip");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Should land directly on Q3, skipping Q2
    expect(await screen.findByLabelText("Years of experience")).toBeInTheDocument();

    // Going back should jump straight back to Q1
    await user.click(screen.getByRole("button", { name: /previous question/i }));
    expect(await screen.findByLabelText("What is your name?")).toHaveValue("skip");
  });

  it("validates required, email, and number bounds, preserves answers on back navigation, and submits", async () => {
    const user = userEvent.setup();
    const submitSpy = vi
      .spyOn(formsService, "submitPublicResponse")
      .mockResolvedValue({
        id: "resp-1",
        form_id: "f-1",
        submitted_at: "2026-12-10T10:05:00Z",
        completion_status: "completed",
        thank_you_message: "Thanks for completing our survey!",
      });

    render(<ConversationalFormPlayer form={sampleFormDetail} mode="public" />);

    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/please fill this in/i);

    await user.type(screen.getByLabelText("What is your name?"), "Elena");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const emailInput = await screen.findByLabelText("What is your email?");
    await user.type(emailInput, "invalid-email");
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/email/i);

    await user.click(screen.getByRole("button", { name: /previous question/i }));
    expect(
      await screen.findByLabelText("What is your name?")
    ).toHaveValue("Elena");

    await user.click(screen.getByRole("button", { name: /continue/i }));
    const emailInput2 = await screen.findByLabelText("What is your email?");
    await user.clear(emailInput2);
    await user.type(emailInput2, "elena@example.com");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const numInput = await screen.findByLabelText("Years of experience");
    await user.type(numInput, "0");
    await user.click(screen.getByRole("button", { name: /submit/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 1/i);

    await user.clear(numInput);
    await user.type(numInput, "5");
    await user.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        "custfeed",
        expect.objectContaining({
          answers: [
            { question_id: "q-1", value: "Elena" },
            { question_id: "q-2", value: "elena@example.com" },
            { question_id: "q-3", value: "5" },
          ],
          client_submission_id: expect.any(String),
        })
      );
    });

    expect(
      await screen.findByText("Thanks for completing our survey!")
    ).toBeInTheDocument();
  });
});

describe("Results & Analytics Display", () => {
  it("renders summary metrics, responses table, response drawer, and CSV export link", async () => {
    const user = userEvent.setup();
    vi.spyOn(formsService, "getForm").mockResolvedValue(sampleFormDetail);
    vi.spyOn(formsService, "getAnalytics").mockResolvedValue({
      form_id: "f-1",
      form_title: "Customer Feedback Survey",
      total_responses: 2,
      completed_responses: 2,
      completion_rate: 100,
      last_submitted_at: "2026-12-10T10:05:00Z",
      questions: [
        {
          question_id: "q-1",
          title: "What is your name?",
          type: "short_text",
          required: true,
          total_answers: 2,
          option_counts: [],
          average_rating: null,
          rating_scale: null,
          rating_distribution: [],
          min_number: null,
          max_number: null,
          average_number: null,
          sample_values: ["Elena", "Marcus"],
        },
      ],
    });
    vi.spyOn(formsService, "listResponses").mockResolvedValue([
      {
        id: "r-1",
        form_id: "f-1",
        submitted_at: "2026-12-10T10:05:00Z",
        completion_status: "completed",
        answers: [
          {
            id: "a-1",
            response_id: "r-1",
            question_id: "q-1",
            answer_value: "Elena",
          },
        ],
      },
    ]);
    vi.spyOn(formsService, "getResponse").mockResolvedValue({
      id: "r-1",
      form_id: "f-1",
      submitted_at: "2026-12-10T10:05:00Z",
      completion_status: "completed",
      answers: [
        {
          id: "a-1",
          response_id: "r-1",
          question_id: "q-1",
          answer_value: "Elena",
        },
      ],
    });

    render(<ResultsClient formId="f-1" />);

    expect(
      await screen.findByRole("heading", { name: "Customer Feedback Survey" })
    ).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("Elena")).toBeInTheDocument();

    const csvLink = screen.getByRole("link", { name: /export csv/i });
    expect(csvLink).toHaveAttribute(
      "href",
      expect.stringContaining("/forms/f-1/responses/export")
    );

    await user.click(screen.getByRole("button", { name: /responses \(1\)/i }));
    await user.click(screen.getByRole("button", { name: /view/i }));

    const drawer = await screen.findByRole("dialog", {
      name: /response details/i,
    });
    expect(within(drawer).getByText("Submission details")).toBeInTheDocument();
    expect(within(drawer).getByText("Elena")).toBeInTheDocument();
  });
});

describe("Welcome Screen, Start Button & Double-Submit Protection", () => {
  it("opens on Welcome Screen, navigates to Q1 on Start click, and prevents duplicate submission", async () => {
    const user = userEvent.setup();
    let resolveSubmit: ((val: {
      id: string;
      form_id: string;
      submitted_at: string;
      completion_status: string;
      thank_you_message: string;
    }) => void) | null = null;
    const submitSpy = vi.spyOn(formsService, "submitPublicResponse").mockImplementation(
      () =>
        new Promise((res) => {
          resolveSubmit = res;
        })
    );

    const welcomeForm: FormDetail = {
      ...sampleFormDetail,
      welcome_screen: {
        enabled: true,
        title: "Welcome to our Feedback Survey",
        description: "Takes 1 minute",
        button_text: "Start",
      },
      questions: [sampleQuestions[0]],
    };

    render(<ConversationalFormPlayer form={welcomeForm} mode="public" />);

    expect(
      screen.getByText("Welcome to our Feedback Survey")
    ).toBeInTheDocument();
    const startBtn = screen.getByTestId("welcome-start-btn");
    await user.click(startBtn);

    expect(
      await screen.findByText("What is your name?")
    ).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText("Jane Doe");
    await user.type(nameInput, "Maya");

    const submitBtn = screen.getByRole("button", { name: /submit/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(submitSpy).toHaveBeenCalledTimes(1);

    resolveSubmit!({
      id: "resp-1",
      form_id: "f-1",
      submitted_at: "2026-12-10T10:05:00Z",
      completion_status: "completed",
      thank_you_message: "Thanks for completing our survey!",
    });

    expect(
      await screen.findByText("Thanks for completing our survey!")
    ).toBeInTheDocument();
  });

  it("shows empty-form state on public form when no questions exist", () => {
    const emptyForm: FormDetail = {
      ...sampleFormDetail,
      welcome_screen: {
        enabled: true,
        title: "Welcome",
        description: "Intro",
        button_text: "Start",
      },
      questions: [],
    };
    render(<ConversationalFormPlayer form={emptyForm} mode="public" />);
    expect(
      screen.getByText(/No questions available/i)
    ).toBeInTheDocument();
    expect(screen.queryByTestId("welcome-start-btn")).not.toBeInTheDocument();
  });
});

describe("Login & Authentication", () => {
  it("submits credentials via authService.login and navigates home", async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authService, "login").mockResolvedValue({
      user_id: "u-1",
      email: "creator@formflow.local",
      name: "Creator Admin",
      workspace_id: "ws-1",
      workspace_name: "My Workspace",
      role: "owner",
      access_token: "tok-123",
    });

    render(
      <ToastProvider>
        <LoginPage />
      </ToastProvider>
    );

    await user.click(screen.getByRole("button", { name: /use demo/i }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith(
        "creator@formflow.local",
        "formflow123"
      );
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("supports forgot-password Send OTP, Verify OTP, and Reset Password", async () => {
    const user = userEvent.setup();
    const forgotSpy = vi
      .spyOn(authService, "forgotPassword")
      .mockResolvedValue({
        sent: true,
        delivery_mode: "dev_preview",
        expires_in_seconds: 600,
        message: "Use preview code",
        dev_otp: "482910",
      });
    const verifySpy = vi.spyOn(authService, "verifyOtp").mockResolvedValue({
      valid: true,
      message: "Verification code accepted.",
    });
    const resetSpy = vi
      .spyOn(authService, "resetPassword")
      .mockResolvedValue({
        user_id: "u-2",
        email: "alex@studio.io",
        name: "Alex",
        workspace_id: "ws-2",
        workspace_name: "Alex Workspace",
        role: "owner",
        access_token: "tok-reset",
      });

    render(
      <ToastProvider>
        <LoginPage />
      </ToastProvider>
    );

    await user.click(screen.getByRole("button", { name: /forgot password\?/i }));
    await user.type(
      screen.getByPlaceholderText("you@company.com"),
      "alex@studio.io"
    );
    await user.click(screen.getByRole("button", { name: /send otp code/i }));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith("alex@studio.io");
    });

    expect(await screen.findByText("482910")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /fill code/i }));
    await user.click(screen.getByRole("button", { name: /verify code/i }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith("alex@studio.io", "482910");
    });

    const newPw = await screen.findByPlaceholderText("Min 6 characters");
    const confirmPw = screen.getByPlaceholderText("Repeat new password");
    await user.type(newPw, "newsecret123");
    await user.type(confirmPw, "newsecret123");
    await user.click(
      screen.getByRole("button", { name: /reset password & sign in/i })
    );

      await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        email: "alex@studio.io",
        otp: "482910",
        new_password: "newsecret123",
      });
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });
  });
});

describe("Deep Audit Regression Tests", () => {
  it("validates safe URL schemes and rejects javascript: URLs", () => {
    expect(isSafeHttpUrl("https://example.com/thanks")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>1</script>")).toBe(false);
    expect(isSafeAssetUrl("/api/uploads/abc123")).toBe(true);
    expect(isSafeAssetUrl("javascript:alert(1)")).toBe(false);
  });

  it("seeds default ranking order on mount so required ranking submits cleanly", async () => {
    const user = userEvent.setup();
    const submitSpy = vi.spyOn(formsService, "submitPublicResponse").mockResolvedValue({
      id: "r-rank",
      form_id: "f-1",
      submitted_at: "2026-12-12T10:00:00Z",
      completion_status: "completed",
      thank_you_message: "Ranked!",
    });

    const rankingForm: FormDetail = {
      ...sampleFormDetail,
      welcome_screen: {
        enabled: false,
        title: "Welcome",
        description: null,
        button_text: "Start",
      },
      questions: [
        {
          id: "q-rank",
          form_id: "f-1",
          page_id: "p-1",
          title: "Rank your priorities",
          description: null,
          type: "ranking",
          position: 0,
          required: true,
          settings: {},
          options: [
            { id: "o-1", question_id: "q-rank", label: "Speed", value: "speed", position: 0 },
            { id: "o-2", question_id: "q-rank", label: "Quality", value: "quality", position: 1 },
          ],
          created_at: "2026-12-10T10:00:00Z",
          updated_at: "2026-12-10T10:00:00Z",
        },
      ],
    };

    render(<ConversationalFormPlayer form={rankingForm} mode="public" />);
    await user.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        "custfeed",
        expect.objectContaining({
          answers: [{ question_id: "q-rank", value: ["speed", "quality"] }],
        })
      );
    });
    expect(await screen.findByText("Ranked!")).toBeInTheDocument();
  });

  it("switches WorkflowEditor action to skip_to_end when last question is chosen", async () => {
    const user = userEvent.setup();
    const onAddRule = vi.fn().mockResolvedValue(undefined);
    render(
      <WorkflowEditor
        questions={sampleQuestions}
        logicRules={[]}
        onAddRule={onAddRule}
        onDeleteRule={vi.fn()}
      />
    );

    const combos = screen.getAllByRole("combobox");
    // Last question in sampleQuestions is q-3 (sampleQuestions[2], type "number")
    await user.selectOptions(combos[0], sampleQuestions[2].id);
    await user.type(screen.getByPlaceholderText("Enter comparison value..."), "5");
    await user.click(screen.getByRole("button", { name: /add logic rule/i }));

    await waitFor(() => {
      expect(onAddRule).toHaveBeenCalledWith(
        expect.objectContaining({
          source_question_id: sampleQuestions[2].id,
          action_type: "skip_to_end",
        })
      );
    });
  });

  it("shows empty search row and closes response drawer on Escape in ResultsClient", async () => {
    const user = userEvent.setup();
    vi.spyOn(formsService, "getForm").mockResolvedValue(sampleFormDetail);
    vi.spyOn(formsService, "getAnalytics").mockResolvedValue({
      form_id: "f-1",
      form_title: "Customer Feedback Survey",
      total_responses: 1,
      completed_responses: 1,
      completion_rate: 100,
      last_submitted_at: "2026-12-10T10:05:00Z",
      daily_trend: [],
      questions: [],
    });
    vi.spyOn(formsService, "listResponses").mockResolvedValue([
      {
        id: "r-1",
        form_id: "f-1",
        submitted_at: "2026-12-10T10:05:00Z",
        completion_status: "completed",
        answers: [
          {
            id: "a-1",
            response_id: "r-1",
            question_id: "q-1",
            answer_value: "Elena",
          },
        ],
      },
    ]);
    vi.spyOn(formsService, "getResponse").mockResolvedValue({
      id: "r-1",
      form_id: "f-1",
      submitted_at: "2026-12-10T10:05:00Z",
      completion_status: "completed",
      answers: [
        {
          id: "a-1",
          response_id: "r-1",
          question_id: "q-1",
          answer_value: "Elena",
        },
      ],
    });

    render(<ResultsClient formId="f-1" />);
    await screen.findByText("Customer Feedback Survey");

    await user.click(screen.getByRole("button", { name: /responses \(1\)/i }));
    await user.click(screen.getByRole("button", { name: /view/i }));
    expect(
      await screen.findByRole("dialog", { name: /response details/i })
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: /response details/i })
      ).not.toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("Filter responses..."), "nonexistent-xyz");
    expect(screen.getByText(/no responses match your current filter/i)).toBeInTheDocument();
  });

  it("does not steal focus away from CreateFormModal description field during opening", async () => {
    render(
      <CreateFormModal
        open={true}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />
    );
    const descField = screen.getByLabelText(/description/i);
    descField.focus();
    expect(document.activeElement).toBe(descField);
    await new Promise((r) => setTimeout(r, 45));
    expect(document.activeElement).toBe(descField);
  });
});

describe("3D Landing Universe & Interactive Demo", () => {
  it("walks through InteractiveFormDemo steps and finishes cleanly", async () => {
    const user = userEvent.setup();
    render(<InteractiveFormDemo />);

    expect(
      screen.getByText("What are you building first with FormFlow?")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(
      await screen.findByText(/how important is spatial motion/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const input = await screen.findByPlaceholderText(/type anything or leave blank/i);
    await user.type(input, "Amazing 3D UX");
    await user.click(screen.getByRole("button", { name: /finish demo/i }));

    expect(await screen.findByText(/signal captured cleanly/i)).toBeInTheDocument();
    expect(screen.getByText(/Amazing 3D UX/)).toBeInTheDocument();
  });

  it("renders LandingUniverseClient with WebGL fallback and 4 architectural destination switcher", async () => {
    const user = userEvent.setup();
    render(<LandingUniverseClient />);

    expect(
      screen.getByRole("heading", { name: /forms are just the beginning\./i })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /start creating/i }).length
    ).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole("tab", { name: /understand/i }));
    expect(screen.getAllByText("Telemetry & Response Matrix").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: /explore live insights/i })).toHaveAttribute(
      "href",
      "/insights"
    );

    await user.click(screen.getByRole("tab", { name: /connect/i }));
    expect(screen.getAllByText("Signal Dispatch & CRM Sync").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("link", { name: /configure integrations/i })
    ).toHaveAttribute("href", "/integrations");
  });

  it("renders FormFlowLogo and FormFlowMark across dark, light, collapsed, and auto surfaces", () => {
    const { rerender } = render(
      <FormFlowLogo surface="dark" subtitle="STUDIO // V2" />
    );
    expect(screen.getByText("FormFlow")).toHaveClass("text-[#F4F3EE]");
    expect(screen.getByText("STUDIO // V2")).toBeInTheDocument();

    rerender(<FormFlowLogo surface="light" />);
    expect(screen.getByText("FormFlow")).toHaveClass("text-[#111113]");

    rerender(<FormFlowLogo surface="dark" collapsed />);
    expect(screen.queryByText("FormFlow")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "FormFlow" })).toBeInTheDocument();

    rerender(<FormFlowMark variant="glyph" surface="auto" decorative={false} />);
    const glyphSvg = screen.getByRole("img", { name: "FormFlow" });
    expect(glyphSvg.querySelector("path")).toHaveAttribute("fill", "currentColor");
  });
});

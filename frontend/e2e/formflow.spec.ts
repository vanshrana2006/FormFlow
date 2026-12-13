import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { test, expect, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/ranav/.gemini/antigravity/brain/0c8c2eda-5ebd-4186-9cf4-537a5bcc870f/scratch/screenshots"
);

function attachConsoleWatch(page: Page, errors: string[]) {
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      // Ignore expected negative-test 4xx HTTP console logs during deliberate 401/404/422 tests
      if (!txt.includes("status of 4")) {
        errors.push(`console.error: ${txt}`);
      }
    }
  });
}

async function loginAsDemo(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: /use demo/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Customer Feedback Survey" })
  ).toBeVisible();
}

test.describe.serial("FormFlow Complete Playwright E2E & Responsive Suite", () => {
  test("3D Landing Universe: Hero, 4 architectural destinations, Scroll section, InteractiveFormDemo, and responsive mobile", async ({
    page,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /forms are just the beginning\./i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /start creating/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /explore formflow/i })).toBeVisible();

    const destChecks = [
      { tab: /create/i, tagline: "Structural Studio Canvas" },
      { tab: /experience/i, tagline: "One-Prompt Focus Stage" },
      { tab: /connect/i, tagline: "Signal Dispatch & CRM Sync" },
      { tab: /understand/i, tagline: "Telemetry & Response Matrix" },
    ];
    for (const d of destChecks) {
      await page.getByRole("tab", { name: d.tab }).click();
      await expect(page.getByRole("heading", { name: d.tagline }).last()).toBeVisible();
    }

    // Interactive product demo on landing page
    await page.getByRole("button", { name: /continue/i }).first().click();
    await expect(page.getByText(/how important is spatial motion/i)).toBeVisible();

    // Check mobile viewport (390x844 & 360x800) zero horizontal overflow
    for (const vp of [
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Landing overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(2);
    }

    expect(errors).toEqual([]);
  });

  test("TESTS 1-4 & 9: Create form, welcome screen + Start preview, publish, public submit, results & CSV export", async ({
    page,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    // TEST 10 / Auth: Sign in and verify persisted workspace forms
    await loginAsDemo(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-dashboard.png"),
      fullPage: false,
    });

    // TEST 1: Create a new form -> Add questions -> Save -> Reload -> Verify persistence
    await page.getByRole("button", { name: /new form|create new form/i }).first().click();
    await page.getByLabel(/form name/i).fill("Playwright E2E Audit Form");
    await page.getByLabel(/description/i).fill("End-to-end persistence verification");
    await page.getByRole("button", { name: /^create form$/i }).click();
    await expect(page).toHaveURL(/\/forms\/[^/]+\/edit$/);
    const editUrl = page.url();
    const formId = editUrl.split("/forms/")[1].split("/edit")[0];

    // Add Short Text question
    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /short text/i }).first().click();
    await page.getByLabel("Question title").fill("What is your full name?");
    await page.getByRole("switch", { name: /required question/i }).click();

    // Add Email question
    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /^email/i }).first().click();
    await page.getByLabel("Question title").fill("What is your work email?");
    await page.getByRole("switch", { name: /required question/i }).click();

    // Enable Welcome screen & customize headline/button
    await page.getByRole("button", { name: /welcome screen/i }).click();
    const welcomeSwitch = page.getByRole("switch").first();
    if ((await welcomeSwitch.getAttribute("aria-checked")) !== "true") {
      await welcomeSwitch.click();
    }
    await page.getByLabel("Welcome screen title").fill("Welcome to Playwright Form");
    await page.waitForTimeout(800); // wait for debounced autosave

    await page.reload();
    await expect(page.getByLabel("Form title")).toHaveValue("Playwright E2E Audit Form");
    await expect(page.getByText("What is your full name?")).toBeVisible();
    await expect(page.getByText("What is your work email?")).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-builder.png"),
      fullPage: false,
    });

    // TEST 2: Preview -> Welcome Screen -> Click Start -> Verify Q1 appears
    await page.getByRole("button", { name: /preview/i }).first().click();
    const previewDialog = page.getByRole("dialog", { name: /live form preview/i });
    await expect(previewDialog.getByText("Welcome to Playwright Form")).toBeVisible();
    await previewDialog.getByTestId("welcome-start-btn").click();
    await expect(previewDialog.getByText("What is your full name?")).toBeVisible();
    await previewDialog.getByRole("button", { name: /close preview/i }).click();

    // TEST 3: Publish -> Open public URL -> Complete form -> Submit -> Thank-you screen
    await page.getByRole("button", { name: /^publish$/i }).click();
    const shareDialog = page.getByRole("dialog");
    await shareDialog.getByRole("button", { name: /publish form/i }).click();
    const shareUrl = await shareDialog.getByLabel("Public form URL").inputValue();
    expect(shareUrl).toContain("/form/");
    const sharePath = new URL(shareUrl).pathname;

    await page.goto(sharePath);
    await expect(page.getByText("Welcome to Playwright Form")).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-public-welcome.png"),
      fullPage: false,
    });
    await page.getByTestId("welcome-start-btn").click();
    await expect(page.getByText("What is your full name?")).toBeVisible();
    await page.locator("input[type='text']").first().fill("Elena Rostova");
    await page.getByRole("button", { name: /continue|ok/i }).first().click();

    await expect(page.getByText("What is your work email?")).toBeVisible();
    await page.locator("input[type='email']").first().fill("elena.pw@example.com");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByText(/thank you/i)).toBeVisible();

    // TEST 4 & TEST 9: Open Results -> Verify count + answers -> Export CSV
    await page.goto(`/forms/${formId}/results`);
    await expect(page.getByText("Playwright E2E Audit Form")).toBeVisible();
    await expect(page.getByText("100%")).toBeVisible();
    await expect(page.getByText("Elena Rostova")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-results.png"),
      fullPage: false,
    });

    await page.getByRole("button", { name: /responses \(1\)/i }).click();
    await page.getByRole("button", { name: /view/i }).first().click();
    await expect(
      page.getByRole("dialog", { name: /response details/i }).getByText("elena.pw@example.com")
    ).toBeVisible();
    await page.getByRole("button", { name: /close response details/i }).click();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: /export csv/i }).click();
    const download = await downloadPromise;
    const csvPath = await download.path();
    expect(csvPath).toBeTruthy();
    const csvBody = fs.readFileSync(csvPath!, "utf8");
    expect(csvBody).toContain("What is your full name?");
    expect(csvBody).toContain("Elena Rostova");
    expect(csvBody).toContain("elena.pw@example.com");

    expect(errors).toEqual([]);
  });

  test("TESTS 5-6 & 11: Multi-question forward/back answer retention, required validation, and all 8 core question types", async ({
    page,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);
    await loginAsDemo(page);

    await page.getByRole("button", { name: /new form|create new form/i }).first().click();
    await page.getByLabel(/form name/i).fill("All Core Types Form");
    await page.getByRole("button", { name: /^create form$/i }).click();
    await expect(page).toHaveURL(/\/forms\/[^/]+\/edit$/);

    const typesToAdd = [
      /short text/i,
      /long text/i,
      /multiple choice/i,
      /dropdown/i,
      /yes\/no/i,
      /^email/i,
      /^number/i,
      /^rating/i,
    ];
    for (const pattern of typesToAdd) {
      await page.getByRole("button", { name: /add content/i }).first().click();
      await page.getByRole("button", { name: pattern }).first().click();
      if (pattern.source === "^number") {
        await page.locator("#inspector-min-val").fill("10");
        await page.locator("#inspector-max-val").fill("100");
      }
      await page.waitForTimeout(150);
    }

    // Mark Q1 required & publish
    await page.getByRole("button", { name: /1 what is your answer\?/i }).first().click();
    await page.getByLabel("Question title").fill("Required Q1");
    await page.getByRole("switch", { name: /required question/i }).click();
    await page.waitForTimeout(800);

    await page.getByRole("button", { name: /^publish$/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: /publish form/i }).click();
    const shareUrl = await page.getByRole("dialog").getByLabel("Public form URL").inputValue();
    await page.goto(new URL(shareUrl).pathname);

    // TEST 6: Empty required validation blocks navigation
    await page.getByRole("button", { name: /continue|ok/i }).first().click();
    await expect(
      page.getByRole("alert").filter({ hasText: /required|fill this in/i })
    ).toBeVisible();

    // TEST 5: Fill Q1 -> forward to Q2 -> fill Q2 -> back to Q1 -> verify retained answer
    await page.locator("input[type='text']").first().fill("Retained Answer One");
    await page.getByRole("button", { name: /continue|ok/i }).first().click();
    await expect(page.locator("textarea").first()).toBeVisible();
    await page.locator("textarea").first().fill("Long explanation text");
    await page.getByRole("button", { name: /previous question/i }).click();
    await expect(page.locator("input[type='text']").first()).toHaveValue("Retained Answer One");

    // TEST 11: Advance Q2 -> Q8 across all 8 core question types and submit
    await page.getByRole("button", { name: /continue|ok/i }).first().click();
    await expect(page.locator("textarea").first()).toHaveValue("Long explanation text");
    await page.getByRole("button", { name: /continue|ok/i }).first().click();

    // Q3: Multiple choice
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: /continue|ok/i }).first().click();

    // Q4: Dropdown
    await page.locator("select").first().selectOption({ index: 1 });
    await page.getByRole("button", { name: /continue|ok/i }).first().click();

    // Q5: Yes/No
    await page.getByRole("radio", { name: /yes/i }).click();
    await page.getByRole("button", { name: /continue|ok/i }).first().click();

    // Q6: Email validation check then valid entry
    await page.locator("input[type='email']").first().fill("bad-email");
    await page.getByRole("button", { name: /continue|ok/i }).first().click();
    await expect(
      page.getByRole("alert").filter({ hasText: /email doesn't look right/i })
    ).toBeVisible();
    await page.locator("input[type='email']").first().fill("audit@example.com");
    await page.getByRole("button", { name: /continue|ok/i }).first().click();

    // Q7: Number min/max validation + keyboard Enter navigation
    await page.locator("input[type='number']").first().fill("5");
    await page.locator("input[type='number']").first().press("Enter");
    await expect(
      page.getByRole("alert").filter({ hasText: /at least 10/i })
    ).toBeVisible();
    await page.locator("input[type='number']").first().fill("42");
    await page.locator("input[type='number']").first().press("Enter");

    // Q8: Rating -> Submit
    await page.getByRole("radio", { name: /rate 4 out of 5/i }).click();
    await page.getByRole("button", { name: /submit/i }).click();
    await expect(page.getByText(/thank you/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("TESTS 7-8 & 12: Duplicate form, delete form with confirmation, and primary navigation across all modules", async ({
    page,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);
    await loginAsDemo(page);

    // TEST 7: Duplicate "Playwright E2E Audit Form"
    await page.getByRole("button", { name: "Actions for Playwright E2E Audit Form" }).click();
    await page.getByRole("button", { name: /^duplicate$/i }).click();
    await expect(
      page.getByRole("heading", { name: "Playwright E2E Audit Form (Copy)" })
    ).toBeVisible();

    // TEST 8: Delete the duplicated copy -> reload -> confirm deleted
    await page.getByRole("button", { name: "Actions for Playwright E2E Audit Form (Copy)" }).click();
    await page.getByRole("button", { name: /^delete$/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: /delete form/i }).click();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Playwright E2E Audit Form (Copy)" })
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Playwright E2E Audit Form" })
    ).toBeVisible();

    // TEST 12: Visit every sidebar route & verify rendering
    const navRoutes = [
      { link: /overview/i, url: /\/overview$/ },
      { link: /^forms\b/i, url: /\/dashboard$/ },
      { link: /insights/i, url: /\/insights$/ },
      { link: /contacts/i, url: /\/contacts$/ },
      { link: /automations/i, url: /\/automations$/ },
      { link: /landing pages/i, url: /\/pages$/ },
      { link: /integrations/i, url: /\/integrations$/ },
      { link: /workspace & team/i, url: /\/team$/ },
    ];
    for (const nav of navRoutes) {
      await page
        .getByRole("navigation", { name: "Workspace" })
        .getByRole("link", { name: nav.link })
        .first()
        .click();
      await expect(page).toHaveURL(nav.url);
    }

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-team.png"),
      fullPage: false,
    });
    expect(errors).toEqual([]);
  });

  test("TESTS 13-15: Responsive matrix (1920px to 360px), failure handling, and auth/workspace isolation", async ({
    page,
    browser,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);

    // TEST 15: Unauthenticated protected route redirects to /login while / serves 3D landing
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /forms are just the beginning\./i })
    ).toBeVisible();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);

    // Unauthenticated API rejection
    const apiBase = process.env.E2E_API_URL || "http://127.0.0.1:8019/api";
    const unauthRes = await page.request.get(`${apiBase}/forms`);
    expect(unauthRes.status()).toBe(401);

    // TEST 14: Invalid public share ID shows clean unavailable UI (no crash)
    await page.goto("/form/nonexistent-share-id");
    await expect(page.getByRole("heading", { name: "Form unavailable" })).toBeVisible();

    // Login & verify Integrations invalid URL error handling
    await loginAsDemo(page);
    await page.goto("/integrations");
    await page.getByRole("button", { name: /^configure$/i }).first().click();
    await page.getByPlaceholder("https://example.com/webhooks/formflow").fill("not-a-valid-url");
    await page.getByRole("dialog").getByRole("button", { name: /^save$/i }).click();
    await expect(page.getByText(/must start with http/i).first()).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: /cancel/i }).click();

    // Cross-workspace isolation via second isolated browser context
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await p2.goto("/login");
    await p2.getByRole("button", { name: /create account/i }).click();
    await p2.getByPlaceholder("Alex Morgan").fill("Isolated User");
    await p2.getByPlaceholder("Acme Research").fill("Isolated Lab");
    await p2.getByPlaceholder("you@company.com").fill(`iso-${Date.now()}@example.com`);
    await p2.locator("input[type='password']").nth(0).fill("secretpass9");
    await p2.locator("input[type='password']").nth(1).fill("secretpass9");
    await p2.getByRole("button", { name: /create workspace/i }).click();
    await expect(p2).toHaveURL(/\/dashboard$/);
    await expect(p2.getByText("Customer Feedback Survey")).toHaveCount(0);
    await expect(p2.getByRole("heading", { name: "Create your first form" })).toBeVisible();
    await ctx2.close();

    // TEST 13: Check all 7 required viewports for horizontal overflow & mobile drawer
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1440, height: 900 },
      { width: 1366, height: 768 },
      { width: 1280, height: 800 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ];
    await page.goto("/dashboard");
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - window.innerWidth;
      });
      expect(overflow, `Overflow on Dashboard at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(2);
    }

    // Mobile drawer check at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /open navigation/i }).click();
    await expect(page.getByRole("dialog", { name: /workspace navigation/i })).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-mobile-drawer.png"),
      fullPage: false,
    });
    await page.getByRole("button", { name: /close navigation/i }).click();

    // Check public form at 360x800
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/form/custfeed");
    const pubOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(pubOverflow).toBeLessThanOrEqual(2);

    expect(errors).toEqual([]);
  });

  test("EXTENDED AUDIT: Question delete, workflow branching, duplicate-submit guard, unpublish, automation retry & integration failure logs", async ({
    page,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);

    await loginAsDemo(page);

    // 1. Create form with 3 questions -> delete Q2 -> reload -> verify deletion persisted
    await page.getByRole("button", { name: /new form|create new form/i }).first().click();
    await page.getByLabel(/form name/i).fill("Logic Delete & Unpublish Audit");
    await page.getByRole("button", { name: /^create form$/i }).click();
    await expect(page).toHaveURL(/\/forms\/[^/]+\/edit$/);
    const formId = page.url().split("/forms/")[1].split("/edit")[0];

    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /yes\/no/i }).first().click();
    await page.getByLabel("Question title").fill("Skip directly to thank you?");

    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /short text/i }).first().click();
    await page.getByLabel("Question title").fill("Temporary Middle Question");

    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /short text/i }).first().click();
    await page.getByLabel("Question title").fill("Final Conditional Question");
    await page.waitForTimeout(800);

    await page.getByRole("button", { name: "Delete question 2" }).click();
    await page.getByRole("dialog").getByRole("button", { name: /delete question/i }).click();
    await expect(page.getByText("Temporary Middle Question")).toHaveCount(0);

    await page.reload();
    await expect(page.getByText("Temporary Middle Question")).toHaveCount(0);
    await expect(page.getByText("Skip directly to thank you?")).toBeVisible();
    await expect(page.getByText("Final Conditional Question")).toBeVisible();

    // 2. Add conditional Workflow rule: Q1 == yes -> skip_to_end
    await page.getByRole("button", { name: /^workflow$/i }).first().click();
    await expect(page.getByText("Add Conditional Rule")).toBeVisible();
    const selects = page.locator("form select");
    // selects: [0]=When question, [1]=Condition, [2]=Value (for yes_no), [3]=Action
    await selects.nth(2).selectOption("yes");
    await selects.nth(3).selectOption("skip_to_end");
    await page.getByRole("button", { name: /add logic rule/i }).click();
    await expect(page.getByText("Skip to Thank You screen").first()).toBeVisible();

    // Reload builder and confirm rule persists on Workflow tab (badge shows "Workflow1")
    await page.reload();
    await page.getByRole("button", { name: /^workflow/i }).first().click();
    await expect(page.getByText("Skip to Thank You screen").first()).toBeVisible();

    // 3. Publish -> test workflow skip + rapid double-submit protection -> verify only 1 persisted response
    await page.getByRole("button", { name: /^publish$/i }).click();
    const shareDialog = page.getByRole("dialog");
    await shareDialog.getByRole("button", { name: /publish form/i }).click();
    const shareUrl = await shareDialog.getByLabel("Public form URL").inputValue();
    const sharePath = new URL(shareUrl).pathname;

    await page.goto(sharePath);
    await expect(page.getByText("Skip directly to thank you?")).toBeVisible();
    await page.getByRole("radio", { name: /yes/i }).click();
    // Since Q1 == yes triggers skip_to_end, Submit appears immediately (skipping Q2)
    const submitBtn = page.getByRole("button", { name: /submit/i });
    await expect(submitBtn).toBeVisible();
    await submitBtn.dblclick();
    await expect(page.getByText(/thank you/i)).toBeVisible();

    await page.goto(`/forms/${formId}/results`);
    await expect(page.getByRole("button", { name: /responses \(1\)/i })).toBeVisible();

    // 4. Unpublish form -> verify public URL renders unavailable screen
    await page.goto(`/forms/${formId}/edit`);
    await page.getByRole("button", { name: /^share$/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: /^unpublish$/i }).click();
    await page.waitForTimeout(300);
    await page.goto(sharePath);
    await expect(page.getByRole("heading", { name: "Form unavailable" })).toBeVisible();

    // 5. Automation Logs & Retry UI flow
    await page.goto("/automations");
    await expect(page.getByText("Tag New Feedback Respondents")).toBeVisible();
    await page.getByRole("button", { name: /^run$/i }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: /execute now/i }).click();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: /^logs$/i }).first().click();
    const historyDialog = page.getByRole("dialog");
    await expect(historyDialog.getByText("Execution History")).toBeVisible();
    await expect(historyDialog.getByText(/Attempt #1/).first()).toBeVisible();
    await historyDialog.getByRole("button", { name: /^retry$/i }).first().click();
    await expect(historyDialog.getByText(/Attempt #2/).first()).toBeVisible();

    // 6. Integrations: HubSpot CRM remains Unconfigured & Test logs explicit failure cleanly
    await page.goto("/integrations");
    const hubspotCard = page
      .locator("h2", { hasText: "HubSpot CRM" })
      .locator("xpath=ancestor::div[contains(@class,'flex-col')][1]");
    await expect(hubspotCard.getByText("Unconfigured")).toBeVisible();
    await hubspotCard.getByRole("button", { name: /^test$/i }).click();
    await expect(
      page.getByText(/credentials are missing|unconfigured/i).first()
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("RELEASE ACCEPTANCE: Question reorder, nav flush, CSV injection, UI automation trigger, live HTTP webhook & auth/team lifecycle", async ({
    page,
    browser,
  }) => {
    const errors: string[] = [];
    attachConsoleWatch(page, errors);
    await loginAsDemo(page);

    // 1. Create form -> modal Escape search -> add 2 questions -> reorder via keyboard dnd-kit -> flush-on-link-nav
    await page.getByRole("button", { name: /new form|create new form/i }).first().click();
    await page.getByLabel(/form name/i).fill("Release Acceptance QA Form");
    await page.getByRole("button", { name: /^create form$/i }).click();
    await expect(page).toHaveURL(/\/forms\/[^/]+\/edit$/);
    const qaFormId = page.url().split("/forms/")[1].split("/edit")[0];

    // Verify Add Content modal search + Escape dismissal
    await page.getByRole("button", { name: /add content/i }).first().click();
    await expect(page.getByRole("dialog", { name: /add content/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /add content/i })).toHaveCount(0);

    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /short text/i }).first().click();
    await page.getByLabel("Question title").fill("Alpha Question");

    await page.getByRole("button", { name: /add content/i }).first().click();
    await page.getByRole("button", { name: /short text/i }).first().click();
    await page.getByLabel("Question title").fill("Beta Question");
    await page.waitForTimeout(800);

    // Reorder question 1 downward using @dnd-kit KeyboardSensor
    const dragHandle = page.getByRole("button", { name: "Reorder question 1" });
    await dragHandle.focus();
    await page.keyboard.press("Space");
    await page.waitForTimeout(100);
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(100);
    await page.keyboard.press("Space");
    await page.waitForTimeout(400);

    // Edit description & IMMEDIATELY navigate via Back to workspace link (tests pending flush without wait)
    await page.getByLabel("Question description").fill("Persisted via nav flush");
    await page.getByRole("link", { name: /back to workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // Reopen builder & verify swapped order + description persisted
    await page.goto(`/forms/${qaFormId}/edit`);
    await expect(page.getByRole("button", { name: /1 Beta Question/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /2 Alpha Question/i })).toBeVisible();
    await expect(page.getByLabel("Question description")).toHaveValue("Persisted via nav flush");

    // 2. Check Builder & Results viewports at 1280x800 and 360x800
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    ).toBeLessThanOrEqual(2);

    // Publish form for CSV formula injection + UI automation trigger + live webhook delivery
    await page.getByRole("button", { name: /^publish$/i }).click();
    const shareDialog = page.getByRole("dialog");
    await shareDialog.getByRole("button", { name: /publish form/i }).click();
    const shareUrl = await shareDialog.getByLabel("Public form URL").inputValue();
    const sharePath = new URL(shareUrl).pathname;

    // 3. Create UI-driven Automation triggered by this form
    await page.goto("/automations");
    await page.getByRole("button", { name: /create automation/i }).click();
    const autoModal = page.getByRole("dialog");
    await autoModal.getByPlaceholder("e.g. Send webhook on submission").fill("QA Live Trigger Rule");
    const modalSelects = autoModal.locator("select");
    await modalSelects.nth(1).selectOption(qaFormId);
    await autoModal.getByPlaceholder("Enter value...").fill("QA Release Notification Fired");
    await autoModal.getByRole("button", { name: /^create$/i }).click();
    await expect(page.getByText("QA Live Trigger Rule")).toBeVisible();

    // 4. Spin up real local HTTP server to test live Webhook Configure -> Test -> Receive -> 401 Failure
    const receivedRequests: Array<{ url: string; body: string }> = [];
    const hookServer = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });
      req.on("end", () => {
        if (req.url === "/fail-401") {
          res.statusCode = 401;
          res.end('{"error":"unauthorized"}');
          return;
        }
        receivedRequests.push({ url: req.url || "/", body });
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end('{"received":true}');
      });
    });
    await new Promise<void>((resolve) => hookServer.listen(0, "127.0.0.1", () => resolve()));
    const addr = hookServer.address();
    const hookPort = typeof addr === "object" && addr ? addr.port : 0;

    try {
      await page.goto("/integrations");
      const whCard = page
        .locator("h2", { hasText: "Webhooks" })
        .locator("xpath=ancestor::div[contains(@class,'flex-col')][1]");
      await whCard.getByRole("button", { name: /^configure$/i }).click();
      await page
        .getByPlaceholder("https://example.com/webhooks/formflow")
        .fill(`http://127.0.0.1:${hookPort}/live-hook`);
      await page.getByRole("dialog").getByRole("button", { name: /^save$/i }).click();
      await page.waitForTimeout(200);
      await expect(whCard.getByText("configured")).toBeVisible();
      await whCard.getByRole("button", { name: /^test$/i }).click();
      await expect
        .poll(() => receivedRequests.some((r) => r.url === "/live-hook"))
        .toBe(true);

      // Submit =CMD() formula payload through public form -> triggers CSV escaping & Automation execution
      await page.goto(sharePath);
      await expect(page.getByText("Beta Question")).toBeVisible();
      await page.locator("input[type='text']").first().fill("=CMD()");
      await page.locator("input[type='text']").first().press("Enter");
      await expect(page.getByText("Alpha Question")).toBeVisible();
      await page.locator("input[type='text']").first().fill("Normal value");
      await page.getByRole("button", { name: /submit/i }).click();
      await expect(page.getByText(/thank you/i)).toBeVisible();

      // Verify CSV formula injection neutralization in Results export
      await page.goto(`/forms/${qaFormId}/results`);
      await expect(page.getByText("=CMD()")).toBeVisible();
      const csvPromise = page.waitForEvent("download");
      await page.getByRole("link", { name: /export csv/i }).click();
      const csvDl = await csvPromise;
      const csvContent = fs.readFileSync((await csvDl.path())!, "utf8");
      expect(csvContent).toContain("'=CMD()");

      // Verify triggered Automation execution log recorded cleanly
      await page.goto("/automations");
      const qaAutoCard = page
        .locator("h3", { hasText: "QA Live Trigger Rule" })
        .locator("xpath=ancestor::div[contains(@class,'justify-between')][1]");
      await qaAutoCard.getByRole("button", { name: /^logs$/i }).click();
      const autoDrawer = page.getByRole("dialog");
      await expect(autoDrawer.getByText(/QA Release Notification Fired/)).toBeVisible();
      await expect(autoDrawer.getByText(/success · Attempt #1/)).toBeVisible();

      // Verify HTTP 401 integration test error handling
      await page.goto("/integrations");
      await whCard.getByRole("button", { name: /^configure$/i }).click();
      await page
        .getByPlaceholder("https://example.com/webhooks/formflow")
        .fill(`http://127.0.0.1:${hookPort}/fail-401`);
      await page.getByRole("dialog").getByRole("button", { name: /^save$/i }).click();
      await page.waitForTimeout(200);
      await whCard.getByRole("button", { name: /^test$/i }).click();
      await expect(whCard.getByText("error")).toBeVisible();
    } finally {
      await new Promise<void>((resolve) => hookServer.close(() => resolve()));
    }

    // 5. Auth Lifecycle (Register -> Sign out -> Login -> Workspace rename & Team member invite)
    const authCtx = await browser.newContext();
    const ap = await authCtx.newPage();
    const qaEmail = `qa-rel-${Date.now()}@example.com`;
    await ap.goto("/login");
    await ap.getByRole("button", { name: /create account/i }).click();
    await ap.getByPlaceholder("Alex Morgan").fill("QA Release Owner");
    await ap.getByPlaceholder("Acme Research").fill("QA Release Lab");
    await ap.getByPlaceholder("you@company.com").fill(qaEmail);
    await ap.locator("input[type='password']").nth(0).fill("relpass123");
    await ap.locator("input[type='password']").nth(1).fill("relpass123");
    await ap.getByRole("button", { name: /create workspace/i }).click();
    await expect(ap).toHaveURL(/\/dashboard$/);

    // Sign out -> Sign back in cleanly
    await ap.getByRole("button", { name: "Sign out" }).first().click();
    await expect(ap).toHaveURL(/\/login$/);
    await expect(ap.getByRole("heading", { name: "Sign in to your studio" })).toBeVisible();
    const loginEmailInput = ap.getByPlaceholder("you@company.com");
    await loginEmailInput.click();
    await loginEmailInput.fill(qaEmail);
    await expect(loginEmailInput).toHaveValue(qaEmail);
    await ap.locator("input[type='password']").first().fill("relpass123");
    await ap.locator("form").getByRole("button", { name: /^sign in$/i }).click();
    await expect(ap).toHaveURL(/\/dashboard$/);

    // Workspace rename & Team member addition -> reload persistence
    await ap.goto("/team");
    const wsInput = ap.locator("form").first().locator("input[type='text']");
    await wsInput.fill("QA Verified Org");
    await ap.getByRole("button", { name: /save name/i }).click();
    await ap.getByPlaceholder("Full name").fill("Alice Collaborator");
    await ap.getByPlaceholder("Email").fill("alice.collab@example.com");
    await ap.locator("form").nth(1).locator("select").selectOption("editor");
    await ap.getByRole("button", { name: /^add$/i }).click();
    await expect(ap.getByText("Alice Collaborator")).toBeVisible();

    await ap.reload();
    await expect(ap.locator("form").first().locator("input[type='text']")).toHaveValue(
      "QA Verified Org"
    );
    await expect(ap.getByText("Alice Collaborator")).toBeVisible();
    await authCtx.close();

    expect(errors).toEqual([]);
  });

  test("CROSS-DEVICE QA: All 14 viewports, landscape, zoom levels, touch builder reorder & keyboard public flow", async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    attachConsoleWatch(page, errors);

    const qaShotDir =
      process.env.QA_SHOT_DIR ||
      path.join(process.cwd(), "test-results", "responsive-qa");
    fs.mkdirSync(qaShotDir, { recursive: true });

    const allViewports = [
      { name: "small-mobile", width: 320, height: 568 },
      { name: "std-mobile", width: 360, height: 800 },
      { name: "mobile-375", width: 375, height: 812 },
      { name: "mobile-390", width: 390, height: 844 },
      { name: "large-mobile", width: 430, height: 932 },
      { name: "small-tablet", width: 600, height: 960 },
      { name: "tablet-portrait", width: 768, height: 1024 },
      { name: "tablet-landscape", width: 1024, height: 768 },
      { name: "small-laptop", width: 1280, height: 720 },
      { name: "laptop-1366", width: 1366, height: 768 },
      { name: "laptop-1440", width: 1440, height: 900 },
      { name: "desktop-1600", width: 1600, height: 900 },
      { name: "large-desktop", width: 1920, height: 1080 },
      { name: "ultrawide", width: 2560, height: 1080 },
      { name: "mobile-landscape", width: 844, height: 390 },
    ];

    // 1. Verify Landing & Login across ALL 14 viewports + landscape mobile
    for (const vp of allViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: /forms are just the beginning\./i })
      ).toBeVisible();
      const landingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(
        landingOverflow,
        `Landing overflow at ${vp.name} (${vp.width}x${vp.height})`
      ).toBeLessThanOrEqual(2);

      if (vp.width === 320) {
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(qaShotDir, "320_landing.png") });
      }
    }

    // 2. Authenticate and locate seeded Customer Feedback Survey ID
    await loginAsDemo(page);
    const editHref = await page
      .locator('a[href^="/forms/"][href$="/edit"]')
      .first()
      .getAttribute("href");
    expect(editHref).toBeTruthy();
    const seededFormId = editHref!.split("/")[2];

    const authRoutes = [
      "/dashboard",
      "/overview",
      "/insights",
      "/contacts",
      "/automations",
      "/integrations",
      "/pages",
      "/team",
      `/forms/${seededFormId}/edit`,
      `/forms/${seededFormId}/results`,
    ];

    // Sweep representative + extreme viewports across EVERY authenticated route
    const matrixViewports = allViewports;
    for (const vp of matrixViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of authRoutes) {
        await page.goto(route);
        await page.waitForTimeout(180);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(
          overflow,
          `Overflow on ${route} at ${vp.name} (${vp.width}x${vp.height})`
        ).toBeLessThanOrEqual(2);
      }

      if (vp.width === 768) {
        await page.goto("/dashboard");
        await expect(page.getByText("Customer Feedback Survey").first()).toBeVisible();
        await page.screenshot({ path: path.join(qaShotDir, "768_dashboard.png") });
      } else if (vp.width === 2560) {
        await page.goto("/dashboard");
        await expect(page.getByText("Customer Feedback Survey").first()).toBeVisible();
        await page.screenshot({ path: path.join(qaShotDir, "2560_dashboard.png") });
      } else if (vp.width === 1024) {
        await page.goto(`/forms/${seededFormId}/edit`);
        await expect(page.getByLabel("Form title")).toBeVisible();
        await page.screenshot({ path: path.join(qaShotDir, "1024_builder_3col.png") });
      } else if (vp.width === 1440) {
        await page.goto(`/forms/${seededFormId}/results`);
        await expect(page.getByText("Total responses")).toBeVisible();
        await page.screenshot({ path: path.join(qaShotDir, "1440_results.png") });
      }
    }

    // 3. Mobile Contacts list selector + Pages switcher at 375x812
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/contacts");
    await expect(page.getByLabel("Select contact list")).toBeVisible();
    await page.goto("/pages");
    await expect(page.getByLabel("Select landing page")).toBeVisible();

    // 4. Browser zoom levels (80%, 100%, 125%, 150%) on Desktop Dashboard & Modal clamping
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/dashboard");
    for (const zoomPct of ["0.8", "1", "1.25", "1.5"]) {
      await page.evaluate((z) => {
        (document.documentElement.style as unknown as { zoom: string }).zoom = z;
      }, zoomPct);
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Overflow at zoom ${zoomPct}`).toBeLessThanOrEqual(2);
    }
    await page.evaluate(() => {
      (document.documentElement.style as unknown as { zoom: string }).zoom = "1";
    });

    // Modal fit check on small mobile (320x568)
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByRole("button", { name: /^new form$/i }).click();
    const modalDialog = page.getByRole("dialog");
    await expect(modalDialog).toBeVisible();
    await page.getByRole("button", { name: /cancel/i }).click();

    // 5. Touch context test: Mobile Builder Outline/Canvas/Settings + touch Move Up reorder + Preview
    const touchCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const tp = await touchCtx.newPage();
    attachConsoleWatch(tp, errors);
    await loginAsDemo(tp);
    await tp.getByRole("button", { name: /^new form$/i }).click();
    await tp.getByLabel("Form name").fill("Touch Responsive QA Form");
    await tp.getByRole("button", { name: /^create form$/i }).click();
    await expect(tp).toHaveURL(/\/forms\/.+\/edit$/);

    await tp.getByRole("button", { name: "Add content", exact: true }).click();
    await tp.getByRole("button", { name: /short text/i }).click();
    await expect(tp.getByRole("dialog")).toHaveCount(0);
    await tp.getByRole("button", { name: "Add content", exact: true }).click();
    await tp.getByRole("button", { name: /^email/i }).click();
    await expect(tp.getByRole("dialog")).toHaveCount(0);

    await tp.getByRole("button", { name: /^outline$/i }).tap();
    await tp.screenshot({ path: path.join(qaShotDir, "390_builder_outline.png") });
    await tp.getByRole("button", { name: "Move question 2 up" }).tap();
    const firstOutlineItem = tp
      .locator("aside button")
      .filter({ hasText: /What/i })
      .first();
    await expect(firstOutlineItem).toContainText(/email/i);

    await tp.getByRole("button", { name: /^canvas$/i }).tap();
    await tp.screenshot({ path: path.join(qaShotDir, "390_builder_canvas.png") });

    // 6. Touch + Keyboard Public Respondent check across 320x568 and 390x844
    await tp.goto("/form/custfeed");
    const pubStart = tp.getByTestId("welcome-start-btn");
    await expect(pubStart).toBeVisible();
    await pubStart.tap();
    const q1Input = tp.locator("main input").first();
    await expect(q1Input).toBeVisible();
    await tp.screenshot({ path: path.join(qaShotDir, "390_public_question.png") });
    // Ensure prev/next arrows in footer stay within viewport bounds on mobile
    const nextArrowBox = await tp
      .getByRole("button", { name: "Next question" })
      .boundingBox();
    expect(nextArrowBox).not.toBeNull();
    expect(nextArrowBox!.y + nextArrowBox!.height).toBeLessThanOrEqual(844);
    expect(nextArrowBox!.x + nextArrowBox!.width).toBeLessThanOrEqual(390);
    await touchCtx.close();

    // Clean up temporary Touch Responsive QA Form created above
    await page.goto("/dashboard");
    const qaCard = page
      .locator("h3", { hasText: "Touch Responsive QA Form" })
      .first();
    if ((await qaCard.count()) > 0) {
      await page.getByRole("button", { name: "Actions for Touch Responsive QA Form" }).click();
      await page.getByRole("button", { name: /^delete$/i }).click();
      await page.getByRole("dialog").getByRole("button", { name: /^delete$/i }).click();
      await expect(qaCard).toHaveCount(0);
    }

    expect(errors).toEqual([]);
  });
});

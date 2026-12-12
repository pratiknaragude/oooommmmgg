import { test, expect } from "@playwright/test";

test("all breakpoints render without overflow; desktop and mobile visual captures", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `overflow at ${width}`,
    ).toBeTruthy();
    if (width === 390 || width === 1440) {
      await page
        .locator(".scene.current img")
        .evaluate((el) =>
          Promise.all(el.getAnimations().map((a) => a.finished)),
        );
      await page.evaluate(async () => {
        await Promise.all(Array.from(document.images, image => {
          image.loading = "eager";
          return image.decode();
        }));
      });
      await page.screenshot({
        path: `qa/${width === 390 ? "mobile" : "desktop"}.png`,
        fullPage: true,
      });
    }
  }
  expect(errors).toEqual([]);
});
test("demo preserves human assessment and invalidates approval on edits", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#severity").selectOption("Significant");
  await page.getByRole("button", { name: "Approve finding" }).click();
  await expect(page.locator(".approval")).toHaveText("Finding approved by you");
  await expect(page.locator("#severity")).toHaveValue("Significant");
  await page.locator("#severity").selectOption("Minor");
  await expect(page.locator(".approval")).toHaveText("Awaiting your review");
});
test("mobile navigation, keyboard skip link, FAQ, and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await expect(page.locator("#nav-links")).toBeVisible();
  await page.locator("#nav-links").getByText("How it works").click();
  await expect(page.locator("#nav-links")).toBeHidden();
  await expect(page).toHaveURL(/#how-it-works/);
  await page.getByText("Will I need internet on board?").click();
  await expect(
    page.getByText("The planned workflow supports offline field capture", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    await page
      .locator(".scene.current img")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.reload();
  await expect(
    page.getByRole("img", { name: /orange bulk carrier/ }),
  ).toBeVisible();
});
test("the form validates, retains failed submissions and sends all fields to the test webhook", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as any).events = [];
    window.addEventListener("surveylens:analytics", (e: any) =>
      (window as any).events.push(e.detail),
    );
  });
  const requests: URLSearchParams[] = [];
  await page.route("https://melodic-agouti.pikapod.net/webhook-test/0403d729-8332-4bba-a8bb-205924e46f22", async (route) => {
    expect(route.request().method()).toBe("POST");
    requests.push(new URLSearchParams(route.request().postData() ?? ""));
    await route.fulfill({ status: requests.length === 1 ? 404 : 200, body: "" });
  });
  await page.goto("/");
  await page.locator(".hero-actions").getByText("Join early access").click();
  const submit = page.getByRole("button", { name: "Send test response" });
  await submit.click();
  expect(requests).toHaveLength(0);
  expect(
    await page
      .locator('input[name="name"]')
      .evaluate((el: HTMLInputElement) => el.validity.valid),
  ).toBe(false);
  await page.locator('input[name="name"]').fill("Test Surveyor");
  await page.locator('input[name="email"]').fill("surveyor@example.test");
  await page
    .locator('select[name="role"]')
    .selectOption("Independent surveyor");
  await page.locator('select[name="surveyType"]').selectOption("Hatch / bilge");
  await page.locator('select[name="reportTime"]').selectOption("2–4 hours");
  await page.locator('input[name="reports"]').fill("12");
  await page.locator('textarea[name="pain"]').fill("Test data only");
  await submit.click();
  await expect(page.getByRole("status").filter({hasText: "couldn’t confirm receipt"})).toBeVisible();
  await expect(page.locator('[name="pain"]')).toHaveValue("Test data only");
  expect(requests[0].get("consent")).toBe("false");
  await page.locator('[name="consent"]').check();
  await submit.click();
  await expect(page.locator(".form-message")).toHaveText("Your test response was received.");
  expect(requests).toHaveLength(2);
  expect(Object.fromEntries(requests[1])).toEqual({
    name: "Test Surveyor", email: "surveyor@example.test", role: "Independent surveyor",
    surveyType: "Hatch / bilge", reportTime: "2–4 hours", reports: "12",
    pain: "Test data only", company: "", country: "", device: "No preference",
    payment: "No preference", pilot: "Maybe", consent: "true",
  });
  await expect(page.locator('[name="email"]')).toHaveValue("");
  const events = await page.evaluate(() => (window as any).events);
  expect(events.map((e: any) => e.event)).toContain("form_error");
  expect(events.map((e: any) => e.event)).toContain("hero_cta_click");
  expect(JSON.stringify(events)).not.toContain("surveyor@example.test");
  expect(JSON.stringify(events)).not.toContain("lead_submitted");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("gallery and walkthrough work by keyboard and the walkthrough can be paused", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Next scene" }).press("Enter");
  await expect(
    page.getByRole("img", { name: /surveyor photographing/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Previous scene" }).click();
  await expect(page.getByRole("img", { name: /orange bulk/ })).toBeVisible();
  await page.getByText("See the workflow").click();
  await expect(
    page.getByRole("button", { name: /Import the survey/ }),
  ).toHaveAttribute("aria-expanded", "true", { timeout: 9000 });
  await page.getByRole("button", { name: "Pause walkthrough" }).click();
  await page.getByRole("button", { name: /Draft with AI/ }).click();
  await expect(page.locator(".document")).toContainText(
    "Localized coating deterioration",
  );
  await page.getByRole("button", { name: /Review and export/ }).click();
  await expect(page.locator(".document")).toContainText(
    "Ready for your review",
  );
  await page
    .getByLabel("Proposed wording")
    .fill("This finding was edited by the surveyor.");
  await page.getByRole("button", { name: "Approve finding" }).click();
  await expect(page.locator(".approved")).toContainText(
    "edited by the surveyor",
  );
});

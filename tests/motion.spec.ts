import { test, expect } from "@playwright/test";
test("ship starts after load, then pauses offscreen and on demand", async ({
  page,
}) => {
  await page.goto("/");
  const v = page.locator("video.passage");
  await expect
    .poll(() => v.evaluate((el: HTMLVideoElement) => el.currentTime), {
      timeout: 12000,
    })
    .toBeGreaterThan(0.1);
  const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;
    const clip = performance
      .getEntriesByType("resource")
      .find((e) => e.name.includes("passage.mp4"));
    return { load: nav.loadEventEnd, start: clip?.startTime ?? -1 };
  });
  expect(timing.start).toBeGreaterThan(timing.load);
  await page.getByRole("button", { name: "Pause ship animation" }).click();
  await expect(v).toHaveJSProperty("paused", true);
  await page.getByRole("button", { name: "Play ship animation" }).click();
  await expect(v).toHaveJSProperty("paused", false);
  await page
    .locator("#early-access")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect(v).toHaveJSProperty("paused", true);
});
test("reduced motion and save-data do not fetch a clip", async ({
  browser,
}) => {
  for (const saveData of [false, true]) {
    const page = await browser.newPage({
      reducedMotion: saveData ? "no-preference" : "reduce",
    });
    let requests = 0;
    await page.addInitScript((save) => {
      Object.defineProperty(navigator, "connection", {
        configurable: true,
        value: Object.assign(new EventTarget(), { saveData: save }),
      });
    }, saveData);
    page.on("request", (r) => {
      if (r.url().includes(".mp4")) requests++;
    });
    await page.goto("/");
    await page.waitForTimeout(2200);
    expect(requests).toBe(0);
    await expect(page.locator(".ship img")).toBeVisible();
    await page.close();
  }
});
test("CTA stretches on approach and leaves the link position intact", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const link = page.locator(".hero-jelly");
  await link.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const rect = (await link.boundingBox())!;
  await page.mouse.move(rect.x + rect.width + 13, rect.y + rect.height / 2);
  await expect
    .poll(() =>
      link
        .locator(".jelly-skin")
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .not.toBe("none");
  const next = (await link.boundingBox())!;
  expect(Math.abs(next.x - rect.x)).toBeLessThan(1);
  await page.mouse.move(4, 4);
  await expect
    .poll(() =>
      link
        .locator(".jelly-skin")
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .toBe("none");
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#early-access/);
});
test("the workflow has dedicated photographs, readable report pages and distinct demo evidence", async ({
  page,
}) => {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    for (const [step, src] of [
      ["Capture offline", "capture"],
      ["Import the survey", "import"],
      ["Draft with AI", "hold-overview"],
    ]) {
      await page.getByRole("button", { name: new RegExp(step) }).click();
      await expect(page.locator(".visual img")).toHaveAttribute(
        "src",
        "/" + src + ".webp",
      );
    }
    for (const step of ["Draft with AI", "Review and export"]) {
      await page.getByRole("button", { name: new RegExp(step) }).click();
      const box = await page.locator(".visual").boundingBox();
      const doc = await page.locator(".document").boundingBox();
      expect(doc!.height).toBeLessThanOrEqual(box!.height);
    }
    await expect(page.locator(".evidence img")).toHaveAttribute(
      "src",
      "/frame-detail.webp",
    );
    await expect(page.locator(".audience img")).toHaveAttribute(
      "src",
      "/crew.webp",
    );
  }
});

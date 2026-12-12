import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
try {
  await Promise.all(
    [
      [1440, 900, "hero"],
      [390, 844, "mobile-hero"],
      [1280, 800, "workflow"],
      [1200, 630, "og"],
      [768, 1024, "tablet"],
      [390, 844, "review"],
      [1440, 900, "ship-underway"],
    ].filter(([, , name]) => !process.argv[2] || name === process.argv[2]).map(async ([width, height, name]) => {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: name === "ship-underway" ? "no-preference" : "reduce",
      });
      await page.goto("http://127.0.0.1:5173/");
      await page.evaluate(() => document.fonts.ready);
      if(name==="ship-underway"){await page.waitForFunction(()=>document.querySelector("video")?.currentTime>1.25);await page.locator("video").evaluate(v=>v.pause())}
      if(name==="review"){await page.getByRole("button",{name:/Review and export/}).click();await page.locator(".visual").evaluate(el=>el.scrollIntoView({block:"center"}))}
      if (name === "workflow")
        await page
          .locator("#how-it-works")
          .evaluate((el) => el.scrollIntoView());
      if (name === "og")
        await page.addStyleTag({
          content:
            "nav{border:none}#nav-links,header nav>*:not(.brand),.hero-actions,.hero-foot{display:none}.hero-inner{min-height:630px;padding-block:110px 50px}h1{font-size:83px}.intro p{margin-bottom:0}",
        });
      await page.evaluate(() =>
        Promise.all(
          Array.from(document.images)
            .filter(
              (img) =>
                img.loading !== "lazy" ||
                img.getBoundingClientRect().top < innerHeight,
            )
            .map((img) => img.decode()),
        ),
      );
      await page.screenshot({
        path: name === "og" ? "public/og.png" : "qa/" + name + ".png",
      });
      await page.close();
    }),
  );
} finally {
  await browser.close();
}

// Compare cold loads of two production builds on localhost. Pass the earlier dist directory.
import { preview } from "vite";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
if (!process.argv[2])
  throw new Error("Supply the path to a previous production build");
const servers = [],
  records = [];
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
});
try {
  for (const [index, path] of [process.argv[2], "dist"].entries()) {
    const server = await preview({
      build: { outDir: path },
      preview: { host: "127.0.0.1", port: 4215 + index, strictPort: true },
    });
    servers.push(server);
  }
  for (let round = 0; round < 3; round++) {
    for (const i of round % 2 ? [1, 0] : [0, 1]) {
      const context = await browser.newContext({
          viewport: { width: 1440, height: 900 },
        }),
        page = await context.newPage();
      const session = await context.newCDPSession(page);
      await session.send("Network.enable");
      await session.send("Network.setCacheDisabled", { cacheDisabled: true });
      await session.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 60,
        downloadThroughput: 1000000,
        uploadThroughput: 500000,
      });
      await page.addInitScript(() => {
        window.lcp = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.lcp = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      await page.goto("http://127.0.0.1:" + (4215 + i) + "/");
      await page.waitForTimeout(3600);
      records.push({
        version: i ? "current" : "previous",
        ...(await page.evaluate(() => {
          const nav = performance.getEntriesByType("navigation")[0];
          const entries = performance.getEntriesByType("resource");
          return {
            lcpMs: Math.round(window.lcp),
            loadMs: Math.round(nav.loadEventEnd),
            bytesByLoad: entries
              .filter((e) => e.responseEnd <= nav.loadEventEnd)
              .reduce((n, e) => n + e.transferSize, nav.transferSize),
            videoStartMs: Math.round(
              entries.find((e) => e.name.endsWith(".mp4"))?.startTime || 0,
            ),
          };
        })),
      });
      await context.close();
    }
  }
  const results = {
    conditions:
      "Local production builds, Chrome, 1440×900, fresh context, cache off, 60ms latency, 8 Mbps download. Three alternating runs per version.",
    records,
  };
  console.log(JSON.stringify(results, null, 2));
  await writeFile(
    "qa/opening-performance.json",
    JSON.stringify(results, null, 2),
  );
} finally {
  await browser.close();
  for (const server of servers) await server.close();
}

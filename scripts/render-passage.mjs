// Rebuild the silent loop offline with the dev server running. Requires FFmpeg and Chrome.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdtemp, rm } from "node:fs/promises";
const temp = await mkdtemp(join(tmpdir(), "surveylens-ocean-"));
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5173/favicon.svg");
  await page.goto("http://127.0.0.1:5173/");
  await page.evaluate(async () => {
    const poster = new Image();
    poster.src = "/ship.webp";
    await poster.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const { createOcean } = await import("/src/ocean.ts");
    const ocean = createOcean(canvas, poster);
    if (!ocean) throw new Error("WebGL unavailable for offline rendering");
    window.frameAt = (t) => {
      ocean.draw(t);
      return canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
    };
  });
  const rate = 24,
    frames = 216,
    source = join(temp, "source.mp4");
  const pipe = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-framerate",
      String(rate),
      "-i",
      "pipe:0",
      "-c:v",
      "libx264",
      "-crf",
      "16",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      source,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const exited = once(pipe, "exit");
  for (let f = 0; f < frames; f++) {
    const data = await page.evaluate((t) => window.frameAt(t), 28 + f / rate);
    if (!pipe.stdin.write(Buffer.from(data, "base64")))
      await once(pipe.stdin, "drain");
  }
  pipe.stdin.end();
  if ((await exited)[0] !== 0) throw new Error("Frame encoding failed");
  // Blend the final second into the first. The first delivered frame follows the end of that blend.
  const finish = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      source,
      "-filter_complex",
      "[0:v]split=2[a][b];[a]trim=start=1,setpts=PTS-STARTPTS[u];[b]trim=end=1,setpts=PTS-STARTPTS[v];[u][v]xfade=transition=fade:duration=1:offset=7,format=yuv420p",
      "-an",
      "-c:v",
      "libx264",
      "-crf",
      "24",
      "-preset",
      "slow",
      "-movflags",
      "+faststart",
      "public/passage.mp4",
    ],
    { stdio: "inherit" },
  );
  if ((await once(finish, "exit"))[0] !== 0)
    throw new Error("Loop encoding failed");
  const mobile = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      "public/passage.mp4",
      "-vf",
      "scale=640:-2:in_range=full:out_range=tv,format=yuv420p",
      "-c:v",
      "libx264",
      "-crf",
      "28",
      "-profile:v",
      "baseline",
      "-level",
      "3.0",
      "-preset",
      "slow",
      "-movflags",
      "+faststart",
      "-an",
      "public/passage-mobile.mp4",
    ],
    { stdio: "inherit" },
  );
  if ((await once(mobile, "exit"))[0] !== 0)
    throw new Error("Mobile encoding failed");
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}

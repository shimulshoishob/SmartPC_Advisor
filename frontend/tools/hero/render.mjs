// Renders tools/hero/hero.html to public/media/hero-assembly.{webm,mp4} and a poster.
//   node tools/hero/render.mjs          (needs Playwright's Chromium and ffmpeg)
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const FPS = 30, DURATION = 3, SCALE = 1.25;
const here = resolve(import.meta.dirname);
const out = resolve(here, "../../public/media");
const frames = mkdtempSync(join(tmpdir(), "hero-"));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 720 }, deviceScaleFactor: SCALE });
await page.goto(pathToFileURL(join(here, "hero.html")).href);
const n = FPS * DURATION;
for (let i = 0; i < n; i++) {
  await page.evaluate((t) => window.renderFrame(t), i / FPS);
  await page.screenshot({ path: join(frames, `f${String(i).padStart(3, "0")}.png`) });
}
await page.evaluate(() => window.renderFrame(2.3));
await page.screenshot({ path: join(frames, "poster.png") });
await browser.close();

const input = ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(frames, "f%03d.png")];
execFileSync("ffmpeg", [...input, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "36", "-pix_fmt", "yuv420p", "-an", join(out, "hero-assembly.webm")]);
execFileSync("ffmpeg", [...input, "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", join(out, "hero-assembly.mp4")]);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(frames, "poster.png"), "-q:v", "4", join(out, "hero-poster.jpg")]);
rmSync(frames, { recursive: true });
console.log("done:", out);

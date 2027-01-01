// Render frame DUNIA BLOXE di Chrome headless, 720x1280 penuh.
// GPU Colab: flag Vulkan agar WebGL memakai GPU NVIDIA, berhenti bila masih SwiftShader.
// Lokal tanpa GPU: tetap jalan di CPU (SwiftShader), lebih lambat.
// Pakai: node render.mjs [jumlahFrame]   (kosong = semua 1800 frame, 75 detik x 24fps)
// Env: CHROME_PATH, WORKERS, ALLOW_CPU=1, CONTOH=folder contoh lain,
// FRAME_START/FRAME_END = rentang frame shard [start,end) untuk render terbagi
// (mis. 5 komputer GitHub Actions: 0-360, 360-720, ..., 1440-1800),
// FRAMES_DIR = folder output frame (default frames/).
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const FPS = 24, TOTAL = Number(process.env.FRAME_TOTAL || FPS * 75), DUR = TOTAL / FPS;
const total = Math.min(TOTAL, Number(process.argv[2] ?? TOTAL));
const frameStart = Math.max(0, Math.min(TOTAL, Number(process.env.FRAME_START ?? 0)));
const frameEnd = Math.max(frameStart, Math.min(TOTAL, Number(process.env.FRAME_END ?? total)));
const contoh = process.env.CONTOH || "contoh/guru";
const outDir = path.join(root, process.env.FRAMES_DIR || "frames");
fs.mkdirSync(outDir, { recursive: true });

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error("Chrome/Chromium tidak ditemukan. Install Google Chrome atau set CHROME_PATH.");
}
const hasGpu = (() => {
  try { execSync("nvidia-smi", { stdio: "ignore" }); return true; } catch { return false; }
})();
console.log(hasGpu ? "Mode GPU NVIDIA (Colab)" : "Mode lokal CPU (tanpa GPU NVIDIA)");

const args = ["--no-sandbox", "--disable-dev-shm-usage", "--headless=new", "--ignore-gpu-blocklist"];
if (hasGpu) {
  args.push("--use-angle=vulkan", "--enable-features=Vulkan",
    "--disable-vulkan-surface", "--enable-unsafe-webgpu",
    "--disable-gpu-driver-bug-workarounds");
} else {
  args.push("--enable-unsafe-swiftshader");
}
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: "new",
  ignoreDefaultArgs: ["--use-angle=swiftshader-webgl", "--use-angle=swiftshader"],
  args,
});
const page0 = await browser.newPage();
const renderer = await page0.evaluate(() => {
  const c = document.createElement("canvas");
  const gl = c.getContext("webgl2");
  if (!gl) return "TIDAK ADA WEBGL2";
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
});
console.log("GL_RENDERER:", renderer);
if (hasGpu && /swiftshader/i.test(renderer) && process.env.ALLOW_CPU !== "1") {
  console.error("STOP: GPU ada tapi masih SwiftShader (CPU). Cek runtime T4 + driver (bash setup.sh), atau set ALLOW_CPU=1 untuk tetap jalan lambat.");
  await browser.close(); process.exit(2);
}
await page0.close();

const url = "file://" + path.join(root, contoh, "index.html");
const WORKERS = Number(process.env.WORKERS || (hasGpu ? 4 : 1));
const shard = Math.ceil((frameEnd - frameStart) / WORKERS);
async function worker(w) {
  const start = frameStart + w * shard, end = Math.min(frameEnd, start + shard);
  if (start >= end) return;
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1280 });
  page.on("pageerror", (e) => console.error("PAGEERROR", e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.ready === true, { timeout: 60000 });
  const warm = Math.max(0, start - 48);
  for (let f = warm; f < end; f++) {
    const data = await page.evaluate((t) => window.renderFrame(t), f / FPS);
    if (f >= start) fs.writeFileSync(path.join(outDir, `f${String(f).padStart(5, "0")}.jpg`), Buffer.from(data.split(",")[1], "base64"));
    if (f % 240 === 0) console.log("worker", w, "frame", f, "/", end);
  }
  await page.close();
}
const t0 = Date.now();
await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
await browser.close();
console.log(`SELESAI frame ${frameStart}-${frameEnd} (${frameEnd - frameStart} frame) dalam ${((Date.now() - t0) / 1000).toFixed(1)} detik`);

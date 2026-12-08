import { execFile, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { promisify } from "node:util";

const WIDTH = 1200;
const HEIGHT = 675;
const SCALE = 2;

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

function findChrome(): string {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) throw new Error("Chrome not found; set CHROME_PATH");
  return found;
}

execFileSync("pnpm", ["build"], { stdio: "inherit" });

const stage = resolve(".output/hero");
rmSync(stage, { recursive: true, force: true });
cpSync(resolve(".output/chrome-mv3"), stage, { recursive: true });
cpSync(resolve("scripts/hero"), stage, { recursive: true });
cpSync(resolve("assets/icon.svg"), join(stage, "icon.svg"));
const popupHtml = join(stage, "popup.html");
writeFileSync(
  popupHtml,
  readFileSync(popupHtml, "utf8").replace("<head>", '<head><script src="/stub.js"></script>'),
);

const server = createServer((request, response) => {
  const path = join(stage, decodeURIComponent(new URL(request.url ?? "/", "http://x").pathname));
  if (!path.startsWith(stage) || !existsSync(path)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" });
  response.end(readFileSync(path));
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const { port } = server.address() as AddressInfo;

const png = join(stage, "hero.png");
const profile = mkdtempSync(join(tmpdir(), "hero-"));
try {
  await promisify(execFile)(findChrome(), [
    "--headless",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--virtual-time-budget=5000",
    `--force-device-scale-factor=${SCALE}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    `--user-data-dir=${profile}`,
    `--screenshot=${png}`,
    `http://127.0.0.1:${port}/hero.html`,
  ]);
} finally {
  server.close();
  rmSync(profile, { recursive: true, force: true });
}

const webp = resolve(".github/assets/hero.webp");
execFileSync("magick", [png, "-quality", "90", webp]);
console.log(`Image: ${png}`);
console.log(`Hero: ${webp}`);

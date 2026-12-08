// Dev probe for the studio's Rive graphics: serve the source tree, open a tab, screenshot, list instances.
//   node tools/rive-studio-probe.mjs <outDir> [tab,tab] [width] [reduce]
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = process.env.PROBE_ROOT || fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
export function serve(port = 0) {
  const server = createServer((req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(
      /^(\.\.[/\\])+/,
      "",
    );
    let file = join(ROOT, p);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((r) =>
    server.listen(port, () => r({ server, url: `http://localhost:${server.address().port}` })),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out, tabs = "today", width = "1366", reduce = ""] = process.argv.slice(2);
  mkdirSync(out, { recursive: true });
  const { server, url } = await serve();
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
  const page = await browser.newPage({
    viewport: { width: Number(width), height: 900 },
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  const logs = [];
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && logs.push(`${r.status()} ${r.url()}`));
  page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
  for (const tab of tabs.split(",")) {
    await page.goto(`${url}/access-teacher/predictive/?demo=1&tab=${tab}`);
    await page.waitForTimeout(1500);
    for (const el of await page.$$(".pi-rive, .pi-hero")) {
      await el.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(700);
    }
    await page.screenshot({ path: join(out, `${tab}-${width}.png`), fullPage: true });
    console.log(
      tab,
      JSON.stringify(await page.evaluate(() => globalThis.lpRiveDebug?.liveInstances())),
    );
  }
  console.log(
    [...new Set(logs)]
      .filter((l) => !/Download the/.test(l))
      .slice(0, 25)
      .join("\n"),
  );
  await browser.close();
  server.close();
}

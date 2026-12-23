/**
 * Chromium pass: what only a real browser can show. Uncaught errors, same-origin
 * requests that fail after scripts run, and sideways scrolling on a phone.
 * Anything that is not a GET is aborted, so no production data is written.
 */
export async function runtime({ urls, origin, concurrency = 6, width = 390, log = () => {} }) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const results = [];
  let cursor = 0;
  const worker = async () => {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      serviceWorkers: "block",
    });
    await context.route("**/*", (route) => {
      const req = route.request();
      if (req.method() !== "GET" || /\/api\/|telemetry/i.test(req.url()))
        return route.abort("blockedbyclient");
      return route.continue();
    });
    while (cursor < urls.length) {
      const url = urls[cursor++];
      if (cursor % 100 === 0) log(`rendered ${cursor}/${urls.length}`);
      const page = await context.newPage();
      const row = { url, errors: [], failed: [] };
      page.on("pageerror", (e) => row.errors.push(String(e.message).slice(0, 200)));
      page.on("response", (r) => {
        if (r.status() >= 400 && r.url().startsWith(origin) && !/\/api\//.test(r.url())) {
          row.failed.push(`${r.status()} ${new URL(r.url()).pathname}`);
        }
      });
      try {
        await page.goto(url, { waitUntil: "load", timeout: 30000 });
        await page.waitForTimeout(900);
        row.overflow = await page.evaluate(() =>
          Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        );
        row.empty = await page.evaluate(
          () =>
            document.body.innerText.trim().length < 20 &&
            !document.querySelector("canvas,svg,img,iframe"),
        );
      } catch (e) {
        row.loadError = String(e.message).split("\n")[0].slice(0, 200);
      }
      await page.close();
      results.push(row);
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  await browser.close();
  return results;
}

export const isRuntimeProblem = (r) =>
  r.errors.length || r.failed.length || r.loadError || r.empty || r.overflow > 4;

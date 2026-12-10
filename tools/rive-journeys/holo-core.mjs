// Rive journey: the Holo Tour core (rive/holo-core/) on the Art Museum Holo Tour, thelanguagepage.com.
// Run by tools/verify-rive-browser.mjs. Seeds the tour's REAL saved record (the key the view reads), then checks that
// the canvas mounts over the SVG with the host's station count, follows a finished station, survives the mint,
// falls back under ?rive=off and reduced motion, fits at 390px, and passes axe.
const KEY = "accessPracticeLab:v1:art-museum:2-3";
const RUN = "/access-practice-lab/art-museum/holo?grades=2-3&task=1";
const HOST = "[data-holo-core]";

const seed = (page, holo) =>
  page.addInitScript(
    ([k, v]) => {
      if (sessionStorage.getItem("holo-seeded")) return;
      localStorage.setItem(k, JSON.stringify({ tier: 2, tasks: {}, lab: { holo: v } }));
      sessionStorage.setItem("holo-seeded", "1");
    },
    [KEY, holo],
  );

const state = (page) =>
  page.evaluate((sel) => {
    const h = document.querySelector(sel);
    if (!h) return null;
    const c = h.querySelector("canvas");
    const hb = h.getBoundingClientRect();
    const cb = c?.getBoundingClientRect();
    return {
      rive: h.dataset.rive || "",
      reason: h.dataset.riveReason || "",
      stations: Number(h.dataset.stations),
      label: h.getAttribute("aria-label"),
      canvas: Boolean(c),
      canvasHidden: c ? c.getAttribute("aria-hidden") === "true" : null,
      overlay: cb ? Math.abs(cb.width - hb.width) < 2 && Math.abs(cb.height - hb.height) < 2 : null,
      svg: Boolean(h.querySelector("svg")),
      focusable: h.querySelectorAll("a,button,input,[tabindex]:not([tabindex='-1'])").length,
    };
  }, HOST);

const settle = (page) =>
  page
    .waitForFunction(
      (sel) => ["on", "fallback"].includes(document.querySelector(sel)?.dataset.rive),
      HOST,
      {
        timeout: 10000,
      },
    )
    .catch(() => {});

export default async function ({ browser, base, check, axeScan, sleep }) {
  // 1. Motion on: the canvas mounts over the SVG with the saved count, then follows the next station and the mint.
  {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "no-preference",
    });
    const page = await ctx.newPage();
    await seed(page, { "g23-wave": { listen: true, read: true } });
    await page.goto(`${base}${RUN}`);
    await page.waitForSelector(HOST, { timeout: 15000 });
    await settle(page);
    let s = await state(page);
    check(
      `holo-core: mounted over the SVG (${s?.rive}${s?.reason ? `/${s.reason}` : ""})`,
      s?.rive === "on" && s.canvas && s.svg,
    );
    check(
      "holo-core: canvas covers the host box and is decoration",
      s?.overlay === true && s.canvasHidden === true,
    );
    check(
      "holo-core: host states 2 of 4 in words",
      s?.stations === 2 && /2 of 4/.test(s.label || ""),
    );
    check("holo-core: nothing inside the host takes focus", s?.focusable === 0);
    await page.locator("[data-holo-partner]").click();
    await settle(page);
    await sleep(300);
    s = await state(page);
    check("holo-core: a finished station is drawn (3 of 4)", s?.stations === 3 && s.rive === "on");
    await page
      .locator("[data-holo-label]")
      .fill("A big blue wave curls over a small boat, and white foam sits on top.");
    await page.locator("[data-holo-check]").click();
    await page.waitForSelector(".holo-card", { timeout: 5000 }).catch(() => {});
    await settle(page);
    await sleep(900);
    s = await state(page);
    check(
      "holo-core: the mint render shows 4 of 4 with Rive on",
      s?.stations === 4 && s.rive === "on",
    );
    await axeScan(page, ".holo-head", "holo-core header");
    await ctx.close();
  }
  // 2. ?rive=off and reduced motion keep the SVG and its words.
  for (const [label, opts, q] of [
    ["?rive=off", { reducedMotion: "no-preference" }, "&rive=off"],
    ["reduced motion", { reducedMotion: "reduce" }, ""],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts });
    const page = await ctx.newPage();
    await seed(page, { "g23-wave": { listen: true } });
    await page.goto(`${base}${RUN}${q}`);
    await page.waitForSelector(HOST, { timeout: 15000 });
    await settle(page);
    const s = await state(page);
    check(
      `holo-core ${label}: SVG fallback, no canvas`,
      s?.rive === "fallback" && !s.canvas && s.svg,
    );
    check(`holo-core ${label}: words still say 1 of 4`, /1 of 4/.test(s?.label || ""));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`holo-core ${label}: no horizontal overflow at 390px (${overflow}px)`, overflow <= 0);
    if (q) await page.goto(`${base}${RUN}&rive=on`); // clear the remembered switch
    await ctx.close();
  }
}

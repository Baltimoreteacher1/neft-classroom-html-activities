// Journey: hero-harbor on the lab home (thelanguagepage.com "/" serves the lab shell; locally /access-practice-lab/).
// Host: access-practice-lab/src/views/home-hero-harbor.js. Contract: rive/hero-harbor/contract.json.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const HOST = "[data-hero-harbor]";
const published = () =>
  Boolean(
    JSON.parse(readFileSync(`${ROOT}assets/rive/manifest.json`, "utf8")).assets?.["hero-harbor"],
  );

async function open(browser, url, contextOpts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...contextOpts });
  const page = await ctx.newPage();
  const errors = [];
  // "web-vitals" is a bare specifier the build resolves; served from the source tree it always throws (not ours).
  page.on("pageerror", (e) => {
    if (!/web-vitals/.test(String(e))) errors.push(String(e));
  });
  const runtime = [];
  page.on("request", (r) => {
    if (/rive-canvas-lite|\.riv(\?|$)/.test(r.url())) runtime.push(r.url());
  });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForSelector(`${HOST} img`, { state: "attached", timeout: 20000 });
  return { ctx, page, errors, runtime };
}

const hostState = (page) =>
  page.evaluate((sel) => {
    const h = document.querySelector(sel);
    const img = h?.querySelector("img");
    return {
      role: h?.dataset.heroRole,
      rive: h?.dataset.rive || "",
      reason: h?.dataset.riveReason || "",
      canvas: Boolean(h?.querySelector("canvas")),
      imgOpacity: img ? getComputedStyle(img).opacity : "",
      sceneHidden: h?.closest(".lpa-scene")?.getAttribute("aria-hidden"),
    };
  }, HOST);

export default async function ({ browser, base, check, axeScan, sleep }) {
  const isPublished = published();
  const lab = `${base}/access-practice-lab/`;

  // 1. Default visit: host state follows pointer and keyboard on the five role doors.
  {
    const { ctx, page, errors, runtime } = await open(browser, lab);
    await sleep(3500); // load + idle, so the host has had its chance to start
    let s = await hostState(page);
    check(
      "hero-harbor: scene is aria-hidden and the static SVG is in place",
      s.sceneHidden === "true",
    );
    if (isPublished) {
      await page
        .waitForFunction((sel) => document.querySelector(sel)?.dataset.rive === "on", HOST, {
          timeout: 15000,
        })
        .catch(() => {});
      s = await hostState(page);
      check(
        "hero-harbor: mounted (data-rive=on, canvas over the SVG)",
        s.rive === "on" && s.canvas,
        JSON.stringify(s),
      );
    } else {
      check("hero-harbor: not published yet (mount checks deferred)", true);
      check(
        "hero-harbor: unpublished asset keeps the SVG and downloads no runtime",
        s.rive === "fallback" && !s.canvas && s.imgOpacity === "1" && runtime.length === 0,
        JSON.stringify({ ...s, runtime }),
      );
    }
    const expect = [
      ["student", "1"],
      ["family", "2"],
      ["teacher", "3"],
      ["esol", "4"],
      ["future-language", "5"],
    ];
    const seen = [];
    for (const [id] of expect) {
      await page.hover(`[data-audience-door="${id}"]`);
      seen.push((await hostState(page)).role);
    }
    check(
      "hero-harbor: hovering each role door sets hoverRole 1-5",
      seen.join() === expect.map((e) => e[1]).join(),
      seen.join(),
    );
    await page.hover("#homeTitle");
    check(
      "hero-harbor: leaving the doors resets hoverRole to 0",
      (await hostState(page)).role === "0",
    );
    // Keyboard: Tab until the ESOL door has focus, then move focus out of the row.
    await page.focus("#homeTitle");
    let role = "";
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const id = await page.evaluate(() => document.activeElement?.dataset?.audienceDoor || "");
      if (id === "esol") {
        role = (await hostState(page)).role;
        break;
      }
    }
    check("hero-harbor: keyboard focus on the ESOL door sets hoverRole 4", role === "4", role);
    await page.focus("#homeTitle");
    check(
      "hero-harbor: focus leaving the doors resets hoverRole to 0",
      (await hostState(page)).role === "0",
    );
    // Comfort: turning on calm motion keeps (or returns to) the static picture.
    await page.evaluate(() => window.lpA11y?.set?.({ reduceMotion: true }));
    await sleep(300);
    s = await hostState(page);
    check(
      "hero-harbor: Comfort calm motion keeps the static SVG, no canvas",
      s.reason === "comfort" && !s.canvas && s.imgOpacity === "1",
      JSON.stringify(s),
    );
    await page.evaluate(() => window.lpA11y?.set?.({ reduceMotion: false }));
    check("hero-harbor: no page errors on the home", errors.length === 0, errors.join(" | "));
    await axeScan(page, ".lpa", "hero harbor home");
    await ctx.close();
  }

  // 2. ?rive=off: the static hero, no canvas.
  {
    const { ctx, page, runtime } = await open(browser, `${lab}?rive=off`);
    await sleep(3000);
    const s = await hostState(page);
    check(
      "hero-harbor: ?rive=off keeps the SVG and loads no runtime",
      s.rive === "fallback" && !s.canvas && s.imgOpacity === "1" && runtime.length === 0,
      JSON.stringify(s),
    );
    await page.goto(`${lab}?rive=on`); // clear the remembered switch for later journeys
    await ctx.close();
  }

  // 3. Reduced motion: no canvas, SVG visible.
  {
    const { ctx, page, runtime } = await open(browser, lab, { reducedMotion: "reduce" });
    await sleep(3000);
    const s = await hostState(page);
    check(
      "hero-harbor: reduced motion keeps the SVG and loads no runtime",
      s.rive === "fallback" && !s.canvas && s.imgOpacity === "1" && runtime.length === 0,
      JSON.stringify(s),
    );
    await ctx.close();
  }

  // 4. 390px: no horizontal overflow (the scene is hidden on phones).
  {
    const { ctx, page } = await open(browser, lab, { viewport: { width: 390, height: 844 } });
    await sleep(1500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check("hero-harbor: 390px has no horizontal overflow", over <= 1, `${over}px`);
    await ctx.close();
  }
}

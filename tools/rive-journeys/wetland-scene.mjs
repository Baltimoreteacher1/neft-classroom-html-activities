// wetland-scene: the Chesapeake Wetland simulator (Future Language, s68-wetland-ecosystem) driven the way a student
// drives it. Called by tools/verify-rive-browser.mjs with the shared context.
const PATH = "/access-practice-lab/future-language/simulations/s68-wetland-ecosystem";
const CARD = ".fl-stage-card";

async function open(browser, base, query = "", ctx = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...ctx });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    const msg = String(e.message || e);
    // The source tree imports the build-time "web-vitals" package bare; the build resolves it. Not this page's fault.
    if (!/"web-vitals"/.test(msg)) errors.push(msg);
  });
  await page.goto(`${base}${PATH}?band=6-8${query ? `&${query}` : ""}`);
  await page.waitForSelector(`${CARD} [data-fl-slider="wetland"]`, { timeout: 15000 });
  await page.locator(CARD).scrollIntoViewIfNeeded();
  // The host hydrates on the next animation frame after render.
  await page.waitForFunction(
    (sel) => document.querySelector(sel)?.dataset.wlStable !== undefined,
    CARD,
    {
      timeout: 8000,
    },
  );
  return { page, context, errors };
}

const cardState = (page) =>
  page.evaluate((sel) => {
    const c = document.querySelector(sel);
    const fb = c?.querySelector(".fl-stage-visual");
    return {
      rive: c?.dataset.rive,
      reason: c?.dataset.riveReason,
      oxygen: Number(c?.dataset.wlOxygen),
      fish: Number(c?.dataset.wlFish),
      stable: c?.dataset.wlStable,
      // The readout is the text twin in the live card beside the stage, found the way wetland-rive.js finds it.
      readout: (c?.closest(".fl-mission-main") || c)
        ?.querySelector(".fl-sim-readout")
        ?.textContent.replace(/\s+/g, " ")
        .trim(),
      canvas: c?.querySelectorAll("canvas").length,
      fallbackVisible: Boolean(
        fb && fb.querySelector("svg") && getComputedStyle(fb).opacity !== "0",
      ),
      liveRegions: c
        ? [...c.querySelectorAll("[aria-live]")].map((n) => n.getAttribute("aria-live"))
        : [],
    };
  }, CARD);

export default async function ({ browser, base, check, axeScan, sleep }) {
  const manifest = await fetch(`${base}/assets/rive/manifest.json`)
    .then((r) => (r.ok ? r.json() : { assets: {} }))
    .catch(() => ({ assets: {} }));
  const published = Boolean(manifest.assets?.["wetland-scene"]);

  // 1. Default visit: mounted (once published), state follows the simulator, keyboard path, throttled text.
  {
    const { page, context, errors } = await open(browser, base, published ? "rive=preview" : "");
    if (published) {
      await page
        .waitForFunction((sel) => document.querySelector(sel)?.dataset.rive === "on", CARD, {
          timeout: 15000,
        })
        .catch(() => {});
      const m = await page.evaluate((sel) => {
        const c = document.querySelector(sel);
        const cv = c?.querySelector("canvas");
        const fb = c?.querySelector(".fl-stage-visual")?.getBoundingClientRect();
        const r = cv?.getBoundingClientRect();
        return {
          rive: c?.dataset.rive,
          hidden: cv?.getAttribute("aria-hidden"),
          tab: cv?.tabIndex,
          pe: cv && getComputedStyle(cv).pointerEvents,
          sameBox: Boolean(
            fb && r && Math.abs(fb.width - r.width) < 2 && Math.abs(fb.top - r.top) < 2,
          ),
          // The fallback keeps its accessible name: on the role="img" wrapper (decorative SVG inside) or on the SVG.
          svgName:
            c?.querySelector(".fl-stage-visual[role=img]")?.getAttribute("aria-label") ||
            c?.querySelector(".fl-stage-visual svg")?.getAttribute("aria-label"),
        };
      }, CARD);
      check(
        "wetland-scene: mounted over the simulator SVG (canvas aria-hidden, untabbable, no pointer events)",
        m.rive === "on" &&
          m.hidden === "true" &&
          m.tab === -1 &&
          m.pe === "none" &&
          m.sameBox &&
          Boolean(m.svgName),
        JSON.stringify(m),
      );
    } else {
      check("wetland-scene: not published yet (mount checks deferred)", true);
      const s = await cardState(page);
      check(
        "wetland-scene: unpublished asset keeps the simulator SVG (no canvas)",
        s.rive === "fallback" && s.reason === "no-asset" && s.canvas === 0 && s.fallbackVisible,
        JSON.stringify(s),
      );
    }

    const start = await cardState(page);
    check(
      "wetland-scene: starting state is the simulator's own (stressed at 25% marsh / 75% runoff)",
      start.stable === "false" &&
        start.readout.includes(`${start.oxygen}%`) &&
        start.readout.includes(String(start.fish)),
      JSON.stringify(start),
    );
    check(
      "wetland-scene: exactly one polite live region in the card (the readout's own is moved, not doubled)",
      start.liveRegions.length === 1 && start.liveRegions[0] === "polite",
      JSON.stringify(start.liveRegions),
    );

    // Record every change to the text equivalent, then drag both sliders by keyboard only.
    await page.evaluate((sel) => {
      const region = document.querySelector(`${sel} .fl-wetland-live`);
      window.__wlTimes = [];
      new MutationObserver(() => window.__wlTimes.push(performance.now())).observe(region, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }, CARD);
    await page.focus(`${CARD} [data-fl-slider="wetland"]`);
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press("ArrowRight");
      await sleep(30);
    }
    await page.focus(`${CARD} [data-fl-slider="runoff"]`);
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press("ArrowLeft");
      await sleep(30);
    }
    await sleep(1400);
    const end = await cardState(page);
    const live = await page.evaluate(
      (sel) => ({
        text: document.querySelector(`${sel} .fl-wetland-live`)?.textContent,
        times: window.__wlTimes,
      }),
      CARD,
    );
    check(
      "wetland-scene: keyboard slider moves drive the scene state (100% marsh, 0% runoff → stable)",
      end.stable === "true" &&
        end.oxygen > start.oxygen &&
        end.fish > start.fish &&
        /Balanced/i.test(end.readout),
      JSON.stringify(end),
    );
    const gaps = live.times.slice(1).map((t, i) => t - live.times[i]);
    check(
      "wetland-scene: text equivalent updates at most once per second during a 30-step drag",
      live.times.length >= 1 && live.times.length <= 3 && gaps.every((g) => g >= 950),
      JSON.stringify({ updates: live.times.length, gaps: gaps.map(Math.round) }),
    );
    check(
      "wetland-scene: the last announcement is the final readout",
      live.text?.replace(/\s+/g, " ").trim() === end.readout,
      JSON.stringify({ live: live.text, readout: end.readout }),
    );
    check("wetland-scene: no page errors", errors.length === 0, errors.join(" | "));
    await axeScan(page, CARD, "wetland simulator card");
    await context.close();
  }

  // 2. ?rive=off: the simulator SVG, no canvas.
  {
    const { page, context } = await open(browser, base, "rive=off");
    const s = await cardState(page);
    check(
      "wetland-scene: ?rive=off keeps the simulator SVG and adds no canvas",
      s.rive === "fallback" && s.canvas === 0 && s.fallbackVisible,
      JSON.stringify(s),
    );
    await page.evaluate(() => localStorage.removeItem("rive:off"));
    await context.close();
  }

  // 3. Reduced motion: no canvas, fallback visible.
  {
    const { page, context } = await open(browser, base, published ? "rive=preview" : "", {
      reducedMotion: "reduce",
    });
    await sleep(500);
    const s = await cardState(page);
    check(
      "wetland-scene: reduced motion shows the simulator SVG and no canvas",
      s.canvas === 0 && s.fallbackVisible && s.rive === "fallback",
      JSON.stringify(s),
    );
    await context.close();
  }

  // 4. Phone width: no horizontal overflow.
  {
    const { page, context } = await open(browser, base, "", {
      viewport: { width: 390, height: 844 },
    });
    const o = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    check("wetland-scene: 390px has no horizontal overflow", o.sw <= o.cw + 1, JSON.stringify(o));
    await context.close();
  }
}

// Sound Bridge (rive/sound-bridge) in Chromium, played by keyboard the way a learner plays it.
// The read-aloud is replaced by a recorder (the words spoken are captured, `onend` fires after a short beat), so the
// journey knows which word was heard without peeking at the game. One wrong pick: the gentle retry shows, nothing is
// lost. One right pick: one stone crossed. The saved "N crossed" (accessPracticeLab:v1:voice → sounds[setId]) keeps
// its shape and value, because finishing a bridge is the only thing that changes it.
const SET = "sh-ch";
const VOICE_KEY = "accessPracticeLab:v1:voice";
const SAVED = { sounds: { [SET]: 2 }, ladder: { x: [0] } };

function fakeSpeech() {
  window.__said = [];
  const ss = window.speechSynthesis;
  if (!ss) return;
  ss.speak = (u) => {
    window.__said.push(u.text);
    setTimeout(() => u.onend?.({}), 250);
  };
  ss.cancel = () => {};
  ss.resume = () => {};
}

export default async function ({ browser, base, check, axeScan, sleep }) {
  const url = (q = "") => `${base}/access-practice-lab/voice/sounds/${SET}?grades=4-5${q}`;
  const manifest = await fetch(`${base}/assets/rive/manifest.json`).then((r) => r.json());
  const published = Boolean(manifest.assets?.["sound-bridge"]);

  const open = async (ctxOpts = {}, q = "") => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...ctxOpts });
    await ctx.addInitScript(
      ([key, saved]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(saved));
      },
      [VOICE_KEY, SAVED],
    );
    await ctx.addInitScript(fakeSpeech);
    const page = await ctx.newPage();
    const errors = [];
    // web-vitals is a build-time (Vite) dependency; the source tree served here cannot resolve it.
    page.on("pageerror", (e) => /web-vitals/.test(String(e)) || errors.push(String(e)));
    await page.goto(url(q));
    await page.waitForSelector("[data-sb-stage] .sb-bridge", { timeout: 20000 });
    return { ctx, page, errors };
  };
  const host = (page) =>
    page.evaluate(() => {
      const h = document.querySelector("[data-sb-stage]");
      const b = h?.querySelector(".sb-bridge");
      return {
        rive: h?.dataset.rive || "",
        total: h?.dataset.stonesTotal,
        crossed: h?.dataset.stonesCrossed,
        hearing: h?.dataset.hearing,
        outcome: h?.dataset.sbOutcome || "",
        laid: document.querySelectorAll(".sb-plank.is-laid").length,
        label: b?.getAttribute("aria-label") || "",
        count: document.querySelector(".sb-count")?.textContent.trim().replace(/\s+/g, " "),
        canvas: Boolean(h?.querySelector("canvas")),
        bridgeVisible: Boolean(
          b && b.getBoundingClientRect().height > 0 && getComputedStyle(b).opacity !== "0",
        ),
      };
    });
  // Keyboard only: focus moves with Tab-equivalent focus(), activation is Enter.
  const press = async (page, sel) => {
    await page.locator(sel).first().focus();
    await page.keyboard.press("Enter");
  };
  const hear = async (page) => {
    const n = await page.evaluate(() => window.__said.length);
    await press(page, "[data-sb-play]");
    await page.waitForFunction((k) => window.__said.length > k, n, { timeout: 5000 });
    const during = await host(page);
    await page.waitForFunction(
      () => document.querySelector("[data-sb-stage]")?.dataset.hearing === "false",
      null,
      {
        timeout: 5000,
      },
    );
    return { word: await page.evaluate(() => window.__said.at(-1)), during: during.hearing };
  };
  const pick = async (page, wantHeard, word) => {
    const words = await page.$$eval(".sb-stone strong", (els) =>
      els.map((e) => e.textContent.trim()),
    );
    const i = words.findIndex((w) => (w === word) === wantHeard);
    await press(page, `[data-sb-choose="${i}"]`);
    await page.waitForSelector(wantHeard ? ".feedback.is-right" : ".feedback.is-wrong", {
      timeout: 5000,
    });
    return words;
  };

  // 1. Mount (deferred until the asset is published) and state follows the game, by keyboard.
  {
    const { ctx, page, errors } = await open();
    if (published) {
      await page.locator("[data-sb-stage]").scrollIntoViewIfNeeded();
      await page
        .waitForFunction(
          () => document.querySelector("[data-sb-stage]")?.dataset.rive === "on",
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      const m = await page.evaluate(() => {
        const c = document.querySelector("[data-sb-stage] canvas");
        if (c) window.__sbCanvas = c;
        return {
          rive: document.querySelector("[data-sb-stage]")?.dataset.rive,
          hidden: c?.getAttribute("aria-hidden") === "true" && c?.tabIndex === -1,
        };
      });
      check("sound-bridge: Rive mounts over the bridge", m.rive === "on", JSON.stringify(m));
      check("sound-bridge: canvas is aria-hidden and untabbable", m.hidden);
    } else {
      check("sound-bridge: not published yet (mount checks deferred)", true);
    }
    const start = await host(page);
    check(
      "sound-bridge: host starts at 0 of 8 with the HTML bridge",
      start.total === "8" &&
        start.crossed === "0" &&
        start.laid === 0 &&
        /0 of 8/.test(start.count),
      JSON.stringify(start),
    );

    const h1 = await hear(page);
    check(
      "sound-bridge: hearing is true only while the prompt is read",
      h1.during === "true",
      JSON.stringify(h1),
    );
    await pick(page, false, h1.word);
    const wrong = await host(page);
    check(
      "sound-bridge: wrong pick shows the gentle retry and loses nothing",
      wrong.outcome === "retry" &&
        wrong.crossed === "0" &&
        wrong.laid === 0 &&
        /0 of 8/.test(wrong.count),
      JSON.stringify(wrong),
    );

    const h2 = await hear(page);
    await pick(page, true, h2.word);
    const right = await host(page);
    check(
      "sound-bridge: right pick crosses one stone (stonesCrossed 0 -> 1)",
      right.outcome === "crossed" &&
        right.crossed === "1" &&
        right.laid === 1 &&
        /1 of 8/.test(right.count) &&
        /1 of 8/.test(right.label),
      JSON.stringify(right),
    );
    if (published) {
      const same = await page.evaluate(
        () => document.querySelector("[data-sb-stage] canvas") === window.__sbCanvas,
      );
      check("sound-bridge: the running canvas survives the re-render", same);
    }
    const saved = await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k) || "null"),
      VOICE_KEY,
    );
    check(
      'sound-bridge: saved "N crossed" unchanged in shape and value',
      JSON.stringify(saved) === JSON.stringify(SAVED) && typeof saved.sounds[SET] === "number",
      JSON.stringify(saved),
    );
    check("sound-bridge: no page errors", errors.length === 0, errors.join(" | "));
    await axeScan(page, ".sound-bridge", "sound-bridge");
    await ctx.close();
  }

  // 2. ?rive=off: the HTML bridge only, and the game still plays.
  {
    const { ctx, page } = await open({}, "&rive=off");
    await sleep(300);
    const r = await host(page);
    check(
      "sound-bridge ?rive=off: fallback bridge visible, no canvas",
      r.rive === "fallback" && !r.canvas && r.bridgeVisible,
      JSON.stringify(r),
    );
    const h = await hear(page);
    await pick(page, true, h.word);
    const after = await host(page);
    check(
      "sound-bridge ?rive=off: game still advances",
      after.crossed === "1" && after.laid === 1,
      JSON.stringify(after),
    );
    await ctx.close();
  }

  // 3. Reduced motion: no canvas, the bridge carries the meaning.
  {
    const { ctx, page } = await open({ reducedMotion: "reduce" });
    await sleep(300);
    const r = await host(page);
    check(
      "sound-bridge reduced motion: no canvas, fallback visible",
      r.rive === "fallback" && !r.canvas && r.bridgeVisible,
      JSON.stringify(r),
    );
    await ctx.close();
  }

  // 4. Host wiring with a recording stub in place of the adapter (runs before and after publishing): while a stage is
  //    "on", the same host element and canvas survive the re-render, and the view model receives exactly the game's
  //    values and the choose() triggers. This proves the wiring, not the .riv.
  {
    const stub = `export function mountRiveAsset(host, id, opts) {
      const log = (window.__sbStub ||= { id, sets: [], fires: [], mounts: 0 });
      log.mounts++;
      host.dataset.rive = "on";
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.tabIndex = -1;
      host.append(c);
      if (opts.fallback) opts.fallback.style.opacity = "0";
      log.sets.push(["init", JSON.stringify(opts.values)]);
      return { ready: Promise.resolve(true), active: true,
        set(k, v) { log.sets.push([k, v]); }, fire(n) { log.fires.push(n); }, dispose() { host.dataset.rive = ""; } };
    }`;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(fakeSpeech);
    await ctx.route("**/assets/rive/rive-stage.js", (r) =>
      r.fulfill({ status: 200, contentType: "text/javascript", body: stub }),
    );
    const page = await ctx.newPage();
    await page.goto(url());
    await page.waitForFunction(
      () => document.querySelector("[data-sb-stage]")?.dataset.rive === "on",
      null,
      {
        timeout: 15000,
      },
    );
    await page.evaluate(() => {
      window.__sbHost = document.querySelector("[data-sb-stage]");
    });
    const h1 = await hear(page);
    await pick(page, false, h1.word);
    const h2 = await hear(page);
    await pick(page, true, h2.word);
    const r = await page.evaluate(() => {
      const h = document.querySelector("[data-sb-stage]");
      const fresh = h.querySelector(".sb-bridge");
      return {
        sameHost: h === window.__sbHost,
        canvases: h.querySelectorAll("canvas").length,
        label: fresh.getAttribute("aria-label"),
        laid: fresh.querySelectorAll(".sb-plank.is-laid").length,
        log: window.__sbStub,
      };
    });
    const sets = r.log.sets;
    const last = (k) => sets.filter((s) => s[0] === k).at(-1)?.[1];
    check(
      "sound-bridge (stub adapter): one mount, the stage survives both re-renders",
      r.log.id === "sound-bridge" && r.log.mounts === 1 && r.sameHost && r.canvases === 1,
      JSON.stringify({ mounts: r.log.mounts, sameHost: r.sameHost, canvases: r.canvases }),
    );
    check(
      "sound-bridge (stub adapter): triggers follow choose() — wrong then right",
      JSON.stringify(r.log.fires) ===
        JSON.stringify(["choose", "gentleRetry", "choose", "crossed"]),
      JSON.stringify(r.log.fires),
    );
    check(
      "sound-bridge (stub adapter): values follow the game; hearing went true then false",
      last("stonesTotal") === 8 &&
        last("stonesCrossed") === 1 &&
        sets.some((s) => s[0] === "hearing" && s[1] === true) &&
        last("hearing") === false,
      JSON.stringify(sets.slice(-6)),
    );
    check(
      "sound-bridge (stub adapter): the kept fallback shows the fresh planks and label",
      r.laid === 1 && /1 of 8/.test(r.label),
      JSON.stringify({ laid: r.laid, label: r.label }),
    );
    await press(page, "[data-sb-play]"); // still keyboard-operable with the stage on
    await ctx.close();
  }

  // 5. Phone width.
  {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 } });
    await sleep(300);
    const o = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }));
    check("sound-bridge 390px: no horizontal overflow", o.sw <= o.cw, JSON.stringify(o));
    await ctx.close();
  }
}

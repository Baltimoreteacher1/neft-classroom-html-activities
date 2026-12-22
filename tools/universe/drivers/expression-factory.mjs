// Browser driver for Expression Factory: level 1 "Word Crates" through the real
// keys and lever. It stamps a wrong expression first (nothing may ship, a method
// hint and new numbers must follow, the answer must not be on screen), reverses
// a subtraction, types one order on the keyboard, reloads and rewinds in front
// of tried numbers, and on second pages checks an old save and lesson filing.
// Everything it needs comes from the game object; it imports no game source.

/** Stamp one string per editable plate by clicking the plates and keys. */
async function stamp(page, host, texts) {
  const xf = host.locator(".xf");
  const letter = await page.evaluate(() => window.__universe.world.order.letter);
  for (let i = 0; i < texts.length; i++) {
    await xf.locator(".plate:not(.fixed):visible").nth(i).click();
    for (const c of texts[i]) await xf.locator(`[data-key="${c === letter ? "L" : c}"]`).click();
  }
}
const run = (page) => page.evaluate(() => window.__universe.stepFrames(400, 0));
const lever = (host) => host.locator('.xf [data-key="RUN"]').click();
const state = (page) =>
  page.evaluate(() => {
    const w = window.__universe.world;
    return { at: w.at, phase: w.phase, ok: w.ok, miss: w.miss, order: w.order };
  });
const numbers = (o) => JSON.stringify({ ...o, deal: 0 });

/** An old save from the walking factory, and the lesson each launch files under. */
async function elsewhere({ page, fail }) {
  const url = new URL(page.url());
  const at = async (q, play) => {
    const context = await page
      .context()
      .browser()
      .newContext({ viewport: { width: 1366, height: 768 } });
    const p = await context.newPage();
    p.on("pageerror", (e) => fail(`page error: ${e.message}`));
    try {
      await p.goto(`${url.origin}${url.pathname}?seed=4242${q}`);
      await p.waitForFunction(() => window.__universe?.mode === "title");
      await play(p, p.locator("ewl-expression-factory"));
    } finally {
      await context.close();
    }
  };
  await at("", async (p) => {
    const got = await p.evaluate(() => {
      const g = window.__universe;
      const rooms = [1, 1, 1, 0, 0, 0, 0, 0].map((done) => ({ done, kind: "build" }));
      g.startLevel(1, { level: 1, id: "cp3", snapshot: JSON.stringify({ rng: 1, rooms, p: {} }) });
      return { v: g.world.v, at: g.world.at, mode: g.mode };
    });
    if (got.v !== 2 || got.mode !== "play" || got.at < 1)
      fail(`an old checkpoint opened as ${JSON.stringify(got)}`);
  });
  for (const [lesson, level] of [
    ["6-8", 2],
    ["6-15", 3],
  ])
    await at(`&lesson=${lesson}`, async (p, host) => {
      await host.locator("#start").click();
      if ((await p.evaluate(() => window.__universe.levelIndex)) !== level)
        fail(`lesson ${lesson} opened the wrong level`);
      await stamp(p, host, await p.evaluate(() => window.__universe.solution()));
      await lever(host);
      await run(p);
      const e = await p.evaluate(() =>
        window.__universe.evidence.events.filter((x) => x.strand === "accuracy").at(-1),
      );
      if (!e?.ok || e.lesson !== lesson)
        fail(`launched from ${lesson}: ${e?.ok} filed under ${e?.lesson}`);
    });
  await page.bringToFront();
}

export async function drive({ page, host, u, fail, axe }) {
  const xf = host.locator(".xf");
  const last = () =>
    u(() => window.__universe.evidence.events.filter((e) => e.strand === "accuracy").at(-1));
  await axe("word crates");

  // A wrong stamp: nothing ships, a hint and no answer, then other numbers.
  const first = await state(page);
  const answer = (await u(() => window.__universe.solution()))[0];
  await stamp(page, host, [`${first.order.letter}+99`]);
  await lever(host);
  await run(page);
  let s = await state(page);
  if (s.phase !== "judged" || s.ok) return fail("a wrong stamp was not judged wrong");
  const seen = await xf.innerText();
  const weights = await u(() => window.__universe.world.rows.map((r) => r.weight));
  if (!weights.includes("heavy")) fail(`a heavy stamp weighed ${weights}`);
  if (seen.replace(/\s/g, "").includes(answer.replace(/\s/g, "")))
    fail("the miss shows the answer");
  await lever(host);
  s = await state(page);
  if (s.at !== 0 || s.miss !== 1 || numbers(s.order) === numbers(first.order))
    fail("a miss did not deal new numbers");

  // Reload after a tried order: those numbers do not come back.
  await stamp(page, host, [`${s.order.letter}+99`]);
  await lever(host);
  const tried = numbers(s.order);
  await page.reload();
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.locator("#start").click();
  await page.waitForTimeout(150);
  s = await state(page);
  if (numbers(s.order) === tried) fail("a reload brought back tried numbers");

  // The keyboard alone: type, Enter.
  await host.locator("canvas#stage").focus();
  await page.keyboard.type(
    (await u(() => window.__universe.solution()))[0]
      .replaceAll("−", "-")
      .replaceAll("×", "*")
      .replaceAll("÷", "/"),
  );
  await page.keyboard.press("Enter");
  await run(page);
  if (!(await state(page)).ok) fail("the order typed on the keyboard did not ship");

  // Rewind to before it: other numbers.
  const shipped = numbers((await state(page)).order);
  await u(() => {
    const g = window.__universe;
    const node = g.timeline.nodes.filter((n) => n.kind === "commit").at(-1);
    g.timeline.rewindTo(node.id);
    g.onRewind(node);
  });
  await page.waitForTimeout(150);
  if (numbers((await state(page)).order) === shipped) fail("a rewind brought back shipped numbers");

  let reversed = false;
  for (let guard = 0; guard < 40 && (await u(() => window.__universe.mode)) === "play"; guard++) {
    s = await state(page);
    if (s.phase === "judged") {
      await lever(host);
      continue;
    }
    if (s.order.key === "fewer" && !reversed) {
      reversed = true;
      const [, a, b] =
        (await u(() => window.__universe.solution()))[0].match(/^(\w+)−(\w+)$/) || [];
      await stamp(page, host, [`${b}−${a}`]);
      await lever(host);
      await run(page);
      const tag = (await last())?.misconception;
      if (tag !== "op-reversed-subtraction") fail(`a reversed subtraction was tagged ${tag}`);
      continue;
    }
    await stamp(page, host, await u(() => window.__universe.solution()));
    await lever(host);
    await run(page);
    s = await state(page);
    if (!s.ok) return fail(`order ${s.order.key} did not ship its own solution`);
  }
  if (!reversed) fail("no reversed-order phrase was met");
  await elsewhere({ page, fail });
}

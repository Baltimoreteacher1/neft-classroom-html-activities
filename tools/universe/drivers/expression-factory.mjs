// Browser driver for Expression Factory: level 1 "Word Crates" through the
// real interface. Each crate's panel shows its prompt and one big card per
// answer; a right card moves to the next step, the last step packs the crate.
// Crate 1 is answered wrong first: nothing may be packed, the miss must show a
// hint, and "w fewer than 7" picked as w − 7 must be tagged as reversed.

/** Level 2 (write and build, never pick) and the lesson each launch files under, on a second page. */
async function lines({ page, fail }) {
  const url = new URL(page.url());
  const at = async (q, play) => {
    const p = await page.context().newPage();
    try {
      await p.goto(`${url.origin}${url.pathname}?seed=4242${q}`);
      await p.waitForFunction(() => window.__universe?.mode === "title");
      // In memory only: saves are shared with the first page.
      await p.evaluate(() => (window.__universe.persist = () => {}));
      const host = p.locator("ewl-expression-factory");
      await host.locator("#start").click();
      const go = (i) =>
        p.evaluate((i) => {
          const g = window.__universe;
          g.closePanel();
          g.queue.length = 0;
          g.moveTo(g.world.rooms[i].x0 + 100);
          g.openBuild();
        }, i);
      const finish = () =>
        p.evaluate(() => {
          const g = window.__universe;
          g.stepFrames(900, 0);
          return g.evidence.events.filter((e) => e.strand === "accuracy").at(-1);
        });
      await play({ p, panel: host.locator("#panel"), go, finish });
    } finally {
      await p.close();
    }
  };
  await at("", async ({ p, panel, go, finish }) => {
    await p.evaluate(() => window.__universe.startLevel(1));
    const run = panel.getByRole("button", { name: "Run the line" });
    await go(0);
    await run.click();
    if (!(await panel.innerText()).includes("Type a whole number first"))
      fail("a room ran with no prediction");
    await go(1);
    const field = panel.getByLabel("Your expression with x");
    await field.fill("x +");
    await run.click();
    if (!(await panel.innerText()).includes("Use x, whole numbers"))
      fail("an unreadable expression ran");
    await field.fill("x + 3");
    await run.click();
    if ((await finish()).ok) fail("x + 3 passed for × 3");
    await go(1);
    if (/3x/.test(await panel.innerText())) fail("the hint writes the expression");
    await field.fill("x·3");
    await run.click();
    if (!(await finish()).ok) fail("x·3 was not accepted for × 3");
    await go(3);
    if (!(await panel.innerText()).includes("2 less than x"))
      fail("a match room does not give its order in words");
    if ((await panel.locator("select").count()) !== 2) fail("a match room has no box to build in");
  });
  for (const [lesson, op] of [
    ["6-8", "2x + 6"],
    ["6-15", "3x + 5"],
  ])
    await at(`&lesson=${lesson}`, async ({ p, panel, go, finish }) => {
      await go(0);
      const [k, c] = op.match(/\d+/g);
      const s = panel.locator("select");
      await s.nth(0).selectOption("*");
      await s.nth(1).selectOption(k);
      await s.nth(2).selectOption("+");
      await s.nth(3).selectOption(c);
      await panel.getByRole("button", { name: "Run the line" }).click();
      const e = await finish();
      const level = await p.evaluate(() => window.__universe.level.lesson);
      if (!e.ok || e.lesson !== lesson || level !== lesson)
        fail(`launched from ${lesson}: evidence filed under ${e.lesson}, level under ${level}`);
    });
  await page.bringToFront();
}

export async function drive({ page, host, u, fail, axe }) {
  await lines({ page, fail });
  const room = (i) => u(`window.__universe.world.rooms[${i}]`);
  const panel = host.locator("#panel");
  const open = async (i) => {
    await u(`(() => {
      const g = window.__universe;
      if (g.mode === "panel") return;
      g.moveTo(g.world.rooms[${i}].x0 + 100);
      g.openBuild();
    })()`);
    if ((await u(() => window.__universe.mode)) !== "panel")
      fail(`room ${i} crate panel did not open`);
  };
  const click = async (i, name) => {
    await open(i);
    await panel.getByRole("button", { name, exact: true }).click();
  };
  const right = async (i) => {
    const r = await room(i);
    return r.items[r.at].steps[r.step].answer;
  };
  const lastOutcome = () =>
    u(() => window.__universe.evidence.events.filter((e) => e.mechanic !== "level").at(-1));

  await open(0);
  await axe("word crates");
  await click(0, "3y");
  let r = await room(0);
  if (r.at !== 0) return fail("a wrong card packed the crate");
  if (!(await panel.innerText()).includes("💡")) fail("no hint after a miss");
  await click(0, "y + 3");
  if ((await room(0)).at !== 1) return fail("the right card did not pack crate 1");
  for (let k = 0; k < 3; k++) await click(0, await right(0));
  await click(0, "w − 7");
  const tag = (await lastOutcome())?.misconception;
  if (tag !== "op-reversed-subtraction") fail(`w − 7 for "w fewer than 7" was tagged "${tag}"`);

  for (let i = 0; i < 5; i++) {
    for (let guard = 0; guard < 60 && !(await room(i)).done; guard++)
      await click(i, await right(i));
    r = await room(i);
    if (!r.done) return fail(`room ${i} did not finish`);
    if (i === 4 && r.at !== r.items.length) fail("not every crate was packed");
  }
  if (!(await u(() => window.__universe.world.rooms.every((x) => x.done))))
    return fail("a room is still open");
  await u(() => window.__universe.afterSolved(4));
  const e = await u(() => window.__universe.world.exit);
  await u(`window.__universe.moveTo(${e.x + 60})`);
  await u(() => window.__universe.stepFrames(10, 0));
}

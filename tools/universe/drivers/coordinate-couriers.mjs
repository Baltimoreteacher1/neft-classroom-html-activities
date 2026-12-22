// Browser driver for Coordinate Couriers: level 1 "Four Quadrants", played the
// way a student plays it: a real tap on the map and the real button in the dock,
// with the first address swapped once. A second page checks in Spanish that a
// lesson 7-5 launch files under 7-5, that a second miss gives one step, that a
// reload brings new numbers, and that a checkpoint from before the rebuild
// still opens at the parcel the student had reached.

const button = (host, name) => host.locator("#dock").getByRole("button", { name, exact: true });

async function tap(page, p) {
  const at = await page.evaluate(async (p) => {
    const g = window.__universe;
    const { frameOf } = await import("./render.js");
    const f = frameOf(g.view, g.world);
    const r = g.canvas.getBoundingClientRect();
    return {
      x: r.left + (f.X(p.x) / g.view.W) * r.width,
      y: r.top + (f.Y(p.y) / g.view.H) * r.height,
    };
  }, p);
  await page.mouse.click(at.x, at.y);
}
const job = (page) => page.evaluate(() => window.__universe.world.job);
const run = (page) => page.evaluate(() => window.__universe.stepFrames(130, 0));
const last = (page) =>
  page.evaluate(() =>
    window.__universe.evidence.events.filter((e) => e.strand === "accuracy").at(-1),
  );

async function drop(page, host, p) {
  await tap(page, p);
  await button(host, "Drop parcel").click();
  const e = await last(page);
  await run(page);
  return e;
}

export async function drive({ page, host, u, fail, axe }) {
  await lessonAndSaves({ page, fail });
  const first = (await job(page)).p;
  const miss = await drop(page, host, { x: first.y, y: first.x });
  if (miss.ok || miss.misconception !== "coord-xy-swapped")
    fail(`a swapped address was judged ${JSON.stringify(miss)}`);
  if (JSON.stringify((await job(page)).p) === JSON.stringify(first))
    fail("a miss did not deal a new address");
  await axe("city");
  for (let i = 0; i < 12; i++) {
    if ((await u(() => window.__universe.mode)) !== "play") break;
    const j = await job(page);
    if (j.kind === "drop") {
      const e = await drop(page, host, j.p);
      if (!e.ok) return fail(`the parcel at (${j.p.x}, ${j.p.y}) was refused`);
    } else {
      for (const [axis, v] of [
        ["x", j.p.x],
        ["y", j.p.y],
      ])
        for (let n = 0; n < Math.abs(v) * 2; n++)
          await button(host, `${axis}: ${v < 0 ? "Less" : "More"}`).click();
      await button(host, "Stamp the tag").click();
      if (!(await last(page)).ok) return fail(`the tag (${j.p.x}, ${j.p.y}) was refused`);
      await run(page);
    }
  }
}

async function lessonAndSaves({ page, fail }) {
  // Its own browser context, so nothing it saves reaches the first page.
  const context = await page
    .context()
    .browser()
    .newContext({ viewport: { width: 1366, height: 768 } });
  const p = await context.newPage();
  p.on("pageerror", (e) => fail(`page error: ${e.message}`));
  try {
    const url = new URL(page.url());
    const open = async () => {
      await p.goto(`${url.origin}${url.pathname}?seed=4242&lang=es&lesson=7-5`);
      await p.waitForFunction(() => window.__universe?.mode === "title");
      await p.locator("ewl-coordinate-couriers #start").click();
    };
    await open();
    const host = p.locator("ewl-coordinate-couriers");
    const wrong = async () => {
      const j = await job(p);
      await tap(p, { x: j.p.y, y: j.p.x });
      await button(host, "Soltar paquete").click();
      const e = await last(p);
      await run(p);
      return e;
    };
    const e = await wrong();
    if (e.lesson !== "7-5") fail(`launched from 7-5, the answer filed under ${e.lesson}`);
    await wrong();
    const said = await host.locator("#dock .say").first().innerText();
    if (!/Empieza en \(0, 0\)/.test(said)) fail(`no concrete step after a second miss: "${said}"`);
    // Answer once more, then reload in the middle of the show: those numbers are spent.
    const before = await job(p);
    await tap(p, { x: before.p.y, y: before.p.x });
    await button(host, "Soltar paquete").click();
    await p.reload();
    await p.waitForFunction(() => window.__universe?.mode === "title");
    await p.locator("ewl-coordinate-couriers #start").click();
    const seen = await p.evaluate(() => window.__universe.save.objects.seen);
    if (seen.includes(`0:${JSON.stringify(await job(p))}`))
      fail("a reload asked numbers that were already answered");
    // A save from before the rebuild: three parcels delivered.
    await p.evaluate(() => {
      const key = "ewl-universe:v1:game:coordinate-couriers";
      const save = JSON.parse(localStorage.getItem(key));
      save.completed = ["mirror-district"];
      save.unlocked = 2;
      save.checkpoint = {
        level: 0,
        id: "d2",
        snapshot: JSON.stringify({
          rng: 1,
          tick: 9,
          level: 0,
          deliveries: [{ done: 1 }, { done: 1 }, { done: 1 }, { done: 0 }],
        }),
      };
      window.__universe.persist = () => {};
      localStorage.setItem(key, JSON.stringify(save));
    });
    await open();
    const got = await p.evaluate(() => ({
      i: window.__universe.world.i,
      open: window.__universe.save.unlocked,
      mode: window.__universe.mode,
    }));
    if (got.i !== 3 || got.mode !== "play")
      fail(`an old checkpoint opened at job ${got.i} (${got.mode})`);
    if (got.open < 3) fail("a finished student does not find Park Plots open");
  } finally {
    await context.close();
    await page.bringToFront();
  }
}

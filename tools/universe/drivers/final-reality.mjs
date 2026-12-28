// Browser driver for The Final Reality: level 1 "The Unraveling" through the real interface.
// Every machine is worked on the canvas with the mouse and the keyboard: the lid and the posts
// are dragged, wheels are chosen and typed, levers are clicked. One wrong release is tried
// (new numbers must follow) and one one-sided move on the balance.

/**
 * No button may lie over something that is dragged (the lid's grip, a post, a wheel): at every
 * screen size, on every machine, for every length a housing is dealt and wherever it is dragged.
 */
async function handles({ page, u, fail }) {
  const was = page.viewportSize();
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [360, 640],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const bad = await u(() => {
      const g = window.__universe;
      const found = new Set();
      const look = (what) => {
        g.stepFrames(0);
        const list = g.on.list;
        for (const a of list)
          for (const b of list)
            if (a.type !== "button" && b.type === "button") {
              const x = Math.abs(a.x - b.x) < (a.w + b.w) / 2;
              if (x && Math.abs(a.y - b.y) < (a.h + b.h) / 2)
                found.add(`${what}: ${b.id} over ${a.id}`);
            }
      };
      const { stages } = g.world;
      const length = stages[0].l;
      for (let i = 0; i < stages.length; i++) {
        g.world.stage = i;
        g.desk = null;
        g.load();
        if (stages[i].kind === "structure")
          for (const l of [1.5, 2, 2.5, 3, 4]) {
            stages[i].l = l;
            for (let h = 0; h <= 9; h += 0.5) {
              g.desk.h = h;
              look(`length ${l}, height ${h}`);
            }
            stages[i].l = length;
          }
        else if (stages[i].kind === "barrier") {
          const [lo, hi] = stages[i].line;
          for (let k = lo; k <= hi; k++) {
            for (const p of g.desk.posts) p.k = k;
            look(`posts at ${k}`);
          }
        } else look(stages[i].kind);
      }
      g.world.stage = 0;
      g.desk = null;
      g.load();
      g.stepFrames(0);
      return [...found].slice(0, 4);
    });
    for (const b of bad) fail(`${width}x${height} ${b}`);
  }
  await page.setViewportSize(was);
  await page.waitForTimeout(150);
}

export async function drive({ page, u, fail, axe }) {
  const stage = () => u(() => window.__universe.world.stage);
  const ring = () => u(() => window.__universe.world.stages[window.__universe.world.stage]);
  const at = async (id, value) => {
    const p = await u(([i, v]) => window.__universe.spot(i, v), [id, value]);
    if (!p) fail(`no part "${id}" on screen`);
    else if (p.size < 40) fail(`part "${id}" is only ${p.size.toFixed(0)}px`);
    return p;
  };
  const click = async (id) => {
    const p = await at(id);
    await page.mouse.click(p.x, p.y);
  };
  const drag = async (id, value) => {
    const from = await at(id);
    const to = await at(id, value);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
  };
  const type = async (id, value) => {
    await u((i) => window.__universe.choose(i), id);
    await page.keyboard.type(String(value));
  };
  /** Let the machine play out what was released. */
  const settle = async () => {
    await u(() => window.__universe.stepFrames(400, 0));
    await page.waitForTimeout(80);
  };
  await page.waitForTimeout(150);
  await handles({ page, u, fail });

  // Ring 1: a wrong height first, which must cost new numbers, then the right one by dragging.
  const first = await ring();
  await drag("h", first.volume / (first.l * first.w) + 1);
  await click("go");
  await settle();
  const second = await ring();
  if (second.go !== 1 || (await stage()) !== 0)
    return fail("a wrong height did not deal new numbers");
  await drag("h", second.volume / (second.l * second.w));
  await click("go");
  await settle();
  if ((await stage()) !== 1) return fail("the right height did not drop the housing ring");

  const pipe = await ring();
  await axe("conduit machine");
  await type("a", pipe.k + pipe.m);
  await type("b", pipe.k * pipe.c);
  await page.keyboard.press("Tab");
  await click("go");
  await settle();
  if ((await stage()) !== 2) return fail("the equivalent pipe did not drop the power ring");

  const shuttle = await ring();
  await type("r", shuttle.d / shuttle.t);
  await type("T", shuttle.far / (shuttle.d / shuttle.t));
  await click("go");
  await settle();
  if ((await stage()) !== 3) return fail("the unit rate did not drop the transport ring");

  const bar = await ring();
  for (const [i, rule] of bar.want.entries()) {
    await drag(`p${i}`, rule.k);
    await click(`w${i}`);
    if (!">≥".includes(rule.sym)) await click(`w${i}`);
    await click(`d${i}`);
    if ("≥≤".includes(rule.sym)) await click(`d${i}`);
  }
  await click("go");
  await settle();
  if ((await stage()) !== 4) return fail("the two beams did not drop the barrier ring");

  const lock = await ring();
  const tool = async (name) => {
    while ((await u(() => window.__universe.desk.tool)) !== name) await click("tool");
  };
  await tool(lock.b > 0 ? "take" : "put");
  await type("k", Math.abs(lock.b));
  await click("L");
  await settle();
  if ((await ring()).rhs !== `${lock.c}`) fail("a one-sided move changed the equation");
  await click("B");
  await settle();
  await tool("split");
  await type("k", lock.a);
  await click("B");
  await settle();
  await type("x", (lock.c - lock.b) / lock.a);
  await click("go");
  await settle();
  if (!(await u(() => window.__universe.world.done))) fail("the lock did not open");
}

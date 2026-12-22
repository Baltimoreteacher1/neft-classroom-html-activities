// Browser driver for The Final Reality: level 1 "The Unraveling" through the real interface.
// Every machine is worked on the canvas with the mouse and the keyboard: the lid and the posts
// are dragged, wheels are chosen and typed, levers are clicked. One wrong release is tried
// (new numbers must follow) and one one-sided move on the balance.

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

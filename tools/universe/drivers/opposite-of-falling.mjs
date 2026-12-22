// Browser driver for The Opposite of Falling: level 1 through the real interface.
// Pieces are dragged with the real mouse or moved with real keys; only the
// waiting is stepped. Act 1 is missed once on purpose: Tejo stands at the start
// number itself, so the net has to catch Brasa and the act has to come back.

const HELP = `(() => {
  const g = window.__universe;
  window.ring = {
    // Client coordinates of a place on the big line.
    at(value) {
      const u = g.lineUnit();
      const s = g.camera.scale;
      const r = g.canvas.getBoundingClientRect();
      return {
        x: r.left + ((value * u - g.camera.x) * s * r.width) / g.view.W,
        y: r.top + ((-50 - g.camera.y) * s * r.height) / g.view.H,
      };
    },
    land() {
      for (let i = 0; i < 3000 && g.mode === "play" && g.world.phase === "run"; i++) g.stepFrames(1, 0);
      return g.world.phase === "run" ? "stuck" : g.mode;
    },
    place(id) { const v = g.desk.at[id]; return v ? v.n / v.d : null; },
  };
})()`;

export async function drive({ page, host, u, fail, axe }) {
  await u(HELP);
  const act = () =>
    u(() => {
      const g = window.__universe;
      const a = g.world.acts[g.world.i];
      const f = a.flyers[0];
      const val = (v) => (v ? v.n / v.d : null);
      return { i: g.world.i, start: val(f.start), slot: g.desk.slots[0].id };
    });
  const drag = async (id, to) => {
    const from = await u(`window.ring.at(window.ring.place(${JSON.stringify(id)}))`);
    const end = await u(`window.ring.at(${to})`);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + end.x) / 2, end.y, { steps: 4 });
    await page.mouse.move(end.x, end.y, { steps: 4 });
    await page.mouse.up();
    const got = await u(`window.ring.place(${JSON.stringify(id)})`);
    if (got !== to) fail(`dragged ${id} to ${to}, but it stands at ${got}`);
  };
  const letGo = async (where) => {
    await host.getByRole("button", { name: "Let go", exact: true }).click();
    if ((await u("window.ring.land()")) === "stuck") fail(`${where} never ended`);
  };

  // The catcher is stood on the start number: no opposite was taken.
  let a = await act();
  await drag(a.slot, a.start);
  await letGo("the planned miss");
  const seen = await u(() => {
    const g = window.__universe;
    const w = g.evidence.events.filter((e) => e.ok === false).at(-1);
    return { i: g.world.i, tag: w?.misconception || null, any: !!w };
  });
  if (seen.i !== 0) return fail("standing at the start number passed the act");
  if (!seen.any) fail("the miss left no evidence");

  // A hint is a method: it may be opened, and it must not move anything.
  a = await act();
  const before = await u(`window.ring.place(${JSON.stringify(a.slot)})`);
  await host.getByRole("button", { name: "Hint", exact: true }).click();
  if ((await u(`window.ring.place(${JSON.stringify(a.slot)})`)) !== before)
    fail("a hint moved a piece");
  await axe("placing a catcher");

  await drag(a.slot, 0 - a.start);
  await letGo("act 1");
  a = await act();
  if (a.i !== 1) return fail(`act 1 did not pass; still at act ${a.i + 1}`);

  // Act 2 with the keyboard alone: the bar's own slider, then its arrow keys.
  if (!a.slot.startsWith("bar")) return fail(`act 2 asked for ${a.slot}, not the bar`);
  const waits = Number(
    (await host.locator(".objective").innerText()).match(/waits at (−?\d+)/)[1].replace("−", "-"),
  );
  const goal = 0 - waits; // worked out from the words on the page alone
  const handle = host.locator("#handles [role=slider]").first();
  await handle.focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < Math.abs(goal); i++)
    await page.keyboard.press(goal < 0 ? "ArrowLeft" : "ArrowRight");
  const put = await u(`window.ring.place(${JSON.stringify(a.slot)})`);
  if (put !== goal) fail(`the keys left the bar at ${put}, not ${goal}`);
  await letGo("act 2");

  // Act 3: 0 is its own opposite.
  a = await act();
  if (a.i !== 2) return fail(`act 2 did not pass; still at act ${a.i + 1}`);
  await drag(a.slot, a.start === 0 ? 0 : 0 - a.start);
  await letGo("act 3");
  if ((await u(() => window.__universe.mode)) !== "done") fail("level 1 did not finish");
}

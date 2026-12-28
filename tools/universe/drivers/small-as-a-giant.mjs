// Browser driver for Small as a Giant: level 1 through the real interface.
// Movement is real ticks; every percent is typed into the real console. Room 1
// of level 1 is missed once on purpose: 35 typed as the percent for 35 cm.

const HELP = `(() => {
  const g = window.__universe;
  const cm = () => (g.world.p.x + g.world.p.w / 2) / 10;
  window.tuck = {
    walk(to) {
      for (let i = 0; i < 4000 && g.mode === "play"; i++) {
        const w = g.world;
        const h = w.size.n / w.size.d;
        const tol = Math.max(1.2, h * 0.06);
        if (!w.morph && !w.dive && w.p.ground && Math.abs(cm() - to) < tol) return true;
        g.stepFrames(1, Math.abs(cm() - to) < tol * 0.6 ? 0 : cm() < to ? 2 : 1);
      }
      return false;
    },
    settle() {
      for (let i = 0; i < 600 && g.world.morph; i++) g.stepFrames(1, 0);
      return !g.world.morph;
    },
    push(room) {
      const seen = g.timeline.nodes[g.timeline.head].outcome;
      for (let i = 0; i < 5000 && g.mode === "play"; i++) {
        const w = g.world;
        if (w.rooms[room].solved) return "open";
        if (g.timeline.nodes[g.timeline.head].outcome !== seen) return "missed";
        g.stepFrames(1, 2);
      }
      return "stuck";
    },
    finish() {
      for (let i = 0; i < 6000 && g.mode === "play"; i++) g.stepFrames(1, 2);
      return g.mode;
    },
  };
})()`;

export async function drive({ host, u, fail, axe }) {
  await u(HELP);
  const borrow = async (room, value, check) => {
    const x = await u(`window.__universe.world.rooms[${room}].things[0].x`);
    if (!(await u(`window.tuck.walk(${x})`)))
      return fail(`could not reach the thing in room ${room}`);
    await u(() => window.__universe.tryInteract());
    if ((await u(() => window.__universe.mode)) !== "panel")
      return fail("the console did not open");
    if (check) await axe("percent console");
    const panel = host.locator("#panel");
    await panel.getByLabel("Percent", { exact: true }).fill(value);
    await panel.getByRole("button", { name: "Wrap the tail", exact: true }).click();
    if (!(await u("window.tuck.settle()"))) return fail(`the change to ${value}% never settled`);
  };

  await borrow(0, "60", true);
  if ((await u("window.tuck.push(0)")) !== "open")
    return fail("60% of the thimble did not fit the 12 cm arch");

  // The height typed as if a percent were centimeters.
  await borrow(1, "35");
  if ((await u("window.tuck.push(1)")) !== "missed")
    return fail("35% of the 50 cm mug rang the 35 cm bell");
  const tag = await u(
    () => window.__universe.evidence.events.filter((e) => e.misconception).at(-1)?.misconception,
  );
  if (tag !== "percent-used-as-whole-number") fail(`35 for 35 cm was tagged "${tag}"`);
  // The way back is offered right where Tuck stands.
  await u(() => window.__universe.tryInteract());
  if (await u("window.__universe.world.rooms[1].things[0].spent"))
    return fail("trying again did not return the mug");
  await borrow(1, "70 %");
  if ((await u("window.tuck.push(1)")) !== "open")
    return fail("70% of the mug did not ring the 35 cm bell");

  await borrow(2, "30.0");
  if ((await u("window.tuck.push(2)")) !== "open")
    return fail("30% of the jug did not ring the 60 cm bell");
  await u("window.tuck.finish()");
}

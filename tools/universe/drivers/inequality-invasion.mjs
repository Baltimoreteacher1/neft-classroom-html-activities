// Browser driver for Inequality Invasion: level 1 "First Light" through the
// real interface. Walking is real ticks; every rule and every wave is a real
// console click. The bridge holds at most 20 kg with 12 kg on it already, so the
// boundary, 8, has to be worked out. It is first set as x < 8: the glimmer
// carrying 8 must be turned away, cross safely afterwards to prove it belonged,
// and the boundary slip be tagged. Then x < 9 must let 8.5 through and the bridge
// must drop it; then x ≤ 8 lights the garden.

import { AT, PATH_Y } from "../../../math/games/universe/games/inequality-invasion/levels.js";

const WALK = `(tx) => {
  const g = window.__universe;
  for (let i = 0; i < 1500 && g.mode === "play"; i++) {
    const cx = g.world.p.x + g.world.p.w / 2;
    if (Math.abs(cx - tx) < 8 && Math.abs(g.world.p.vx) < 0.3) return true;
    g.stepFrames(1, cx < tx ? 2 : 1);
    if (Math.abs(cx - tx) < 30) g.stepFrames(4, 0);
  }
  return false;
}`;

export async function drive({ host, u, fail, axe }) {
  await u(`window.walkTo = ${WALK}`);
  const panel = host.locator("#panel");
  const mode = () => u(() => window.__universe.mode);
  const room = (i) => u(`window.__universe.world.rooms[${i}]`);
  const setRule = async (r, sym, k, button) => {
    await u(`window.walkTo(${r.x0 + AT.posts[0]})`);
    await u(() => window.__universe.tryInteract());
    if ((await mode()) !== "panel") return fail("gate 1 did not open");
    await panel.getByRole("button", { name: sym, exact: true }).click();
    // A few presses of the steppers, then the number typed: both must work.
    const box = panel.getByRole("textbox", { name: "Number" });
    await box.fill(String(k - 1));
    await panel.getByRole("button", { name: "One more" }).click();
    if (Number(await box.inputValue()) !== k)
      fail(`"One more" gave ${await box.inputValue()}, not ${k}`);
    await panel.getByRole("button", { name: button, exact: true }).click();
  };
  const watch = () =>
    u(() => {
      const g = window.__universe;
      for (let i = 0; i < 4000 && g.world.rooms.some((x) => x.run); i++) g.stepFrames(1, 0);
    });
  /** Set the gate, then walk to the lever and pull it. */
  const byLever = async (r, sym, k) => {
    await setRule(r, sym, k, "Set the gate");
    await u(`window.walkTo(${r.x0 + AT.lever})`);
    await u(() => window.__universe.tryInteract());
    if ((await mode()) !== "panel") return fail("the release lever did not open");
    await panel.getByRole("button", { name: "Release", exact: true }).click();
    await watch();
  };
  /** The same from the gate itself. */
  const fromGate = async (r, sym, k) => {
    await setRule(r, sym, k, "Set it and release");
    await watch();
  };

  // The machine's words must be readable: the HUD's objective box may not cover the sign.
  const gap = await u(`(() => {
    const g = window.__universe;
    const box = g.$("objective").getBoundingClientRect();
    const c = g.canvas.getBoundingClientRect();
    const zoom = g.camera.zoom || 1;
    const signTop = c.top + ((${PATH_Y - 142} - g.camera.y) * zoom * c.height) / g.view.H;
    return Math.round(signTop - box.bottom);
  })()`);
  if (!(gap >= 0)) fail(`the objective box covers the garden's sign by ${-gap}px`);

  let r = await room(0);
  await u(`window.walkTo(${r.x0 + AT.posts[0]})`);
  await u(() => window.__universe.tryInteract());
  await axe("gate");
  await u(() => window.__universe.closePanel());
  await byLever(r, "<", 8);
  r = await room(0);
  if (r.done) return fail("x < 8 lit the garden for 'at most 8'");
  const eight = r.last.find((g) => g.v === 8);
  if (eight?.state !== "side" || eight.by !== 0)
    fail("the glimmer carrying 8 was not turned away by x < 8");
  if (!eight?.proved) fail("the glimmer carrying 8 did not cross to show it belonged");
  const tag = await u(
    () => window.__universe.evidence.events.filter((e) => e.misconception).at(-1)?.misconception,
  );
  if (tag !== "inequality-boundary-inclusion") fail(`x < 8 was tagged "${tag}"`);
  await fromGate(r, "<", 9);
  r = await room(0);
  if (r.done) return fail("x < 9 lit the garden for 'at most 8'");
  const over = r.last.find((g) => g.v === 8.5);
  if (!(over?.by < 0)) fail("x < 9 did not let 8.5 in");
  if (over?.state !== "side") fail("the bridge held 8.5 on top of 12 kg");
  await fromGate(r, "≤", 8);
  if (!(await room(0)).done) return fail("x ≤ 8 did not light the garden");
  await byLever(await room(1), ">", 4);
  if (!(await room(1)).done) return fail("x > 4 did not light the second garden");
  await fromGate(await room(2), "≥", 10);
  if (!(await room(2)).done) return fail("x ≥ 10 did not light the third garden");
  const e = await u(() => window.__universe.world.exit);
  await u(`window.walkTo(${e.x + 60})`);
}

// Browser driver for Inequality Invasion: level 1 "First Light" through the
// real interface. Walking is real ticks; every rule and every wave is a real
// console click. The bridge holds at most 20 kg with 12 kg on it already, so the
// boundary, 8, has to be worked out. It is first set as x < 8: the glimmer
// carrying 8 must be turned away, cross safely afterwards to prove it belonged,
// and the boundary slip be tagged. Then the sign must change its numbers, also
// after a rewind; the new garden is missed by one, then lit, and stays lit over
// a reload. On the way: the lever may not list the wave, a choice keeps the
// keyboard's place, and Wren stands while a console is open.

import { AT, PATH_Y } from "../../../math/games/universe/games/inequality-invasion/levels.js";
import { answerKey, wantAt } from "../../../math/games/universe/games/inequality-invasion/math.js";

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
    const choice = panel.getByRole("button", { name: sym, exact: true });
    await choice.click();
    if (!(await choice.evaluate((b) => b.getRootNode().activeElement === b)))
      fail(`choosing ${sym} lost the keyboard's place`);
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
    const words = await panel.innerText();
    for (const near of [k - 0.5, k + 0.5])
      if (words.includes(String(near)))
        fail(`the lever lists the wave before it is released: ${near}`);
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
  // The hint is on screen and the numbers are spent. A step to the side changes them.
  const spent = answerKey(r);
  if (!r.stale) fail("a missed garden kept its numbers");
  await u(() => {
    window.__universe.stepFrames(3, 1);
    window.__universe.stepFrames(2, 0);
  });
  r = await room(0);
  if (answerKey(r) === spent) fail("walking on after a miss did not change the numbers");
  // Rewinding to before the wave does not bring them back.
  await u(() => {
    const g = window.__universe;
    const wave = g.timeline.nodes.find((n) => n.kind === "wave");
    g.timeline.rewindTo(wave.id);
    g.onRewind(wave);
  });
  r = await room(0);
  if (answerKey(r) === spent) fail("a rewind brought back numbers a wave had been tried on");
  // Leaving in the middle of a wave spends its numbers too: the save knows at the release.
  const half = await u(() => {
    const g = window.__universe;
    const saved = () =>
      JSON.parse(localStorage.getItem("ewl-universe:v1:game:inequality-invasion")).objects.misses[
        "first-light"
      ][0];
    const was = g.world.rooms[0].n;
    const act = (a) => g.decide(a.type, { en: "", es: "" }, a, { mechanic: "write-inequality" });
    act({ type: "rule", room: 0, gate: 0, post: 0, sym: "≥", k: 0 });
    act({ type: "release", room: 0 });
    g.stepFrames(200, 0);
    const out = [was, !!g.world.rooms[0].run, saved()];
    const wave = g.timeline.nodes.findLast((n) => n.kind === "release");
    g.timeline.rewindTo(wave.id);
    g.onRewind(wave);
    return [...out, g.world.rooms[0].n, g.createWorld(0, 1).rooms[0].n];
  });
  const next = half[0] + 1;
  if (!half[1] || half.slice(2).join() !== [next, next, next].join())
    fail(`leaving a wave half way brought its numbers back (${half})`);
  r = await room(0);
  let want = wantAt(r, 0);
  await fromGate(r, want.sym, want.k + 1);
  if ((await room(0)).done) return fail(`x ${want.sym} ${want.k + 1} lit the garden`);
  // Straight to the gate without a step: the console must open on new numbers.
  const old = answerKey(await room(0));
  await u(() => window.__universe.tryInteract());
  r = await room(0);
  if (answerKey(r) === old) fail("the gate opened on numbers that were already missed");
  if (!(await panel.innerText()).includes(`${r.tests[0].c}`))
    fail("the console does not show the new numbers");
  await u(() => window.__universe.closePanel());
  want = wantAt(r, 0);
  await fromGate(r, want.sym, want.k);
  if (!(await room(0)).done) return fail(`x ${want.sym} ${want.k} did not light the garden`);
  // Lit is lit: the save already holds it, before the next garden is reached.
  const kept = await u(() => {
    const raw = localStorage.getItem("ewl-universe:v1:game:inequality-invasion");
    const at = JSON.parse(raw).checkpoint;
    return at ? JSON.parse(at.snapshot).rooms.map((x) => x.done) : [];
  });
  if (kept.join() !== "1,0,0") fail(`closing the page now would lose the first garden (${kept})`);
  // A console opened in mid-stride: the world waits, and Wren is drawn standing.
  const stride = await u(() => {
    const g = window.__universe;
    g.stepFrames(20, 2);
    g.openPanel("test", () => {});
    g.render(0);
    const { still } = g.drawing;
    g.closePanel();
    return [Math.abs(g.world.p.vx) > 1, still];
  });
  if (!stride[0] || !stride[1]) fail("Wren freezes in mid-stride when a console opens");
  await byLever(await room(1), ">", 4);
  if (!(await room(1)).done) return fail("x > 4 did not light the second garden");
  await fromGate(await room(2), "≥", 10);
  if (!(await room(2)).done) return fail("x ≥ 10 did not light the third garden");
  const e = await u(() => window.__universe.world.exit);
  await u(`window.walkTo(${e.x + 60})`);
}

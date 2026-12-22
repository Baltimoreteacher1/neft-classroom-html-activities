// Browser driver for Long Legs, Low Tide: level 1 through the real interface. Wren walks to
// the bench by real ticks, every number is typed in the real console, and the rope is hauled
// with the arrow key's own bit. The second creature gets a wrong card once, on purpose.

const HELP = `(() => {
  const g = window.__universe;
  const w = () => g.world;
  window.legs = {
    bench() {
      for (let i = 0; i < 900 && g.interactable(w())?.id !== "bench"; i++) g.stepFrames(1, 2);
      g.tryInteract();
      return g.mode;
    },
    wait(phase) {
      for (let i = 0; i < 400 && w().phase !== phase; i++) g.stepFrames(1, 0);
      return w().phase;
    },
    onward() {
      const ai = w().ai;
      for (let i = 0; i < 1500 && g.mode === "play" && w().ai === ai; i++) g.stepFrames(1, i % 60 === 0 ? 18 : 2);
      return g.mode === "play" ? w().ai : g.mode;
    },
  };
})()`;

export async function drive({ host, u, fail, axe }) {
  await u(HELP);
  const world = () => u("({ act: window.__universe.world.act, set: window.__universe.world.set })");
  const panel = host.locator("#panel");
  const press = (name) => panel.getByRole("button", { name, exact: true }).click();
  const type = (k, v) => panel.locator(`[data-k=${k}]`).fill(String(v));

  const build = async (card, look) => {
    if ((await u("window.legs.bench()")) !== "panel") return fail("the bench did not open");
    if (look) await look();
    const { act } = await world();
    // The first creature: the student decides how many front legs. Three, not the easy two.
    const legs = act.n || 3;
    if (!act.n) {
      await type("n", legs);
      await press("Set the legs");
    }
    for (let i = 0; i < act.sizes.length; i++) {
      const { set } = await world();
      const each = Math.floor(set.have[i] / legs);
      if (!each && i < act.sizes.length - 1) await press("Snap them all");
      else {
        await type("each", each);
        await press("Send the sled");
      }
    }
    const right = Math.floor(act.N / legs);
    await type("card", card ?? right);
    await press("Raise the creature");
    return act;
  };

  if (!(await build(null, () => axe("leg bench")))) return;
  if ((await u("window.legs.wait('won')")) !== "won") return fail("a level creature did not stand");
  if ((await u("window.legs.onward()")) !== 1) return fail("the second creature did not come");

  const first = await build(48);
  if ((await u("window.legs.wait('over')")) !== "over") return fail("a 48 cm card was accepted");
  await u("window.__universe.stepFrames(60, 0)");
  await u("window.__universe.tryInteract()");
  const next = await world();
  if (next.act.N === first.N && next.act.n === first.n)
    return fail("the same cane came back after a miss");
  const again = await build(null, async () => {
    await press("Hint");
    await axe("bench with a hint");
  });
  if (!again) return;
  if ((await u("window.legs.wait('won')")) !== "won") return fail("the new creature did not stand");
  if ((await u("window.legs.onward()")) !== 2) return fail("the third creature did not come");

  if (!(await build(null))) return;
  if ((await u("window.legs.wait('won')")) !== "won")
    return fail("the third creature did not stand");
  await u("window.legs.onward()");
}

// Browser driver for Skywritten: level 1 through the real interface. Nela walks by
// real ticks; the bell is pushed with the arrow keys' own bits and the cord is tied in
// the real console. The first bell is missed once on purpose, by adding the rate.

const HELP = `(() => {
  const g = window.__universe;
  const w = () => g.world;
  window.nela = {
    walk(to) {
      for (let i = 0; i < 3000 && g.mode === "play"; i++) {
        const d = to - w().p.w;
        if (Math.abs(d) < 0.12 && w().auto === null) return true;
        g.stepFrames(1, d > 0 ? 2 : 1);
      }
      return false;
    },
    use() { g.tryInteract(); return g.mode; },
    tap(bit, n) { for (let i = 0; i < n; i++) { g.stepFrames(2, 0); g.stepFrames(2, bit); } g.stepFrames(1, 0); },
    fly() {
      const all = g.evidence.events.length;
      for (let i = 0; i < 1500 && g.mode === "play" && w().phase === "fly"; i++) g.stepFrames(1, 2);
      return [w().phase, g.evidence.events.length - all];
    },
    onward() {
      const si = w().si;
      for (let i = 0; i < 1500 && g.mode === "play" && w().si === si; i++) g.stepFrames(1, 2);
      return w().si;
    },
  };
})()`;

export async function drive({ host, u, fail, axe }) {
  await u(HELP);
  // Stretch 1: only walking. The hung bell rings as an example.
  if ((await u("window.nela.onward()")) !== 1)
    return fail("the first stretch did not open the second");

  // Stretch 2: push the bell to a post. 6 = 8 - 2 takes the rate away just once.
  const push = async (post) => {
    const from = await u("window.__universe.world.set.masts[0].w");
    if (!(await u(`window.nela.walk(${from} - 0.3)`))) return fail("could not reach the bell");
    await u("window.nela.use()");
    if ((await u("window.__universe.world.grab")) !== 0) return fail("Use did not take the bell");
    const n = (post - from) * 2;
    await u(`window.nela.tap(${n > 0 ? 2 : 1}, ${Math.abs(n)})`);
    await u("window.nela.use()");
    const now = await u("window.__universe.world.set.masts[0].w");
    if (now !== post) return fail(`the bell stands at ${now}, not ${post}`);
    return true;
  };
  const back = () => u("window.nela.walk(-0.85)");
  if (!(await push(6))) return;
  await back();
  await u("window.nela.use()");
  if ((await u("window.nela.fly()"))[0] !== "over")
    return fail("post 6 rang the bell that hangs 8 up");
  await u("window.nela.use()"); // bring the kite down
  const { a, h } = await u("window.__universe.world.sc.d");
  if (h / a === 4) return fail("the same answer came back after a miss");
  if (await u("window.__universe.world.silks.length"))
    return fail("the old silk still gives the answer");
  if (!(await push(h / a))) return;
  await back();
  await u("window.nela.use()");
  if ((await u("window.__universe.mode")) !== "panel")
    return fail("after a miss the kite stand did not open");
  const panel = host.locator("#panel");
  await panel.getByRole("button", { name: "Hint", exact: true }).click();
  await panel.getByRole("button", { name: "Fly the kite", exact: true }).click();
  if ((await u("window.nela.fly()"))[0] !== "won")
    return fail(`post ${h / a} did not ring the bell ${h} up`);
  if ((await u("window.nela.onward()")) !== 2)
    return fail("the way to the third stretch did not open");

  // Stretch 3: tie the cord, then raise the bell at a fixed post.
  const d = await u("window.__universe.world.sc.d");
  if (!(await u(`window.nela.walk(${d.w} - 0.3)`))) return fail("could not reach the stuck bell");
  await u("window.nela.use()");
  await u(`window.nela.tap(4, ${(d.a * d.w - 1) * 2})`);
  await u("window.nela.use()"); // let go
  await back();
  await u("window.nela.use()");
  await axe("kite stand");
  await panel.getByRole("button", { name: "Nela", exact: true }).click();
  await panel.getByRole("button", { name: "Heron", exact: true }).click();
  await panel.getByRole("button", { name: "Fly the kite", exact: true }).click();
  if ((await u("window.nela.fly()"))[0] !== "won") return fail("the raised bell did not ring");
  await u("window.nela.onward()");
}

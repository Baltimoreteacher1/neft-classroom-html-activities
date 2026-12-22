// Browser driver for Ratio Rush: level 1 "Coupling Run" through the real
// interface. Travel is simulated tick by tick through the game's own
// stepFrames; every decision is typed and clicked. It misses once (additive
// gear), checks new numbers and the hint, opens a Reality Shift, rewinds with
// the Time Machine, then couples all three partner trains.

export async function drive({ host, u, fail, axe }) {
  const stop = () => u(() => window.__universe.world.stops.find((s) => !s.done));
  const settle = () =>
    u(() => {
      const g = window.__universe;
      for (
        let i = 0;
        i < 4000 && g.subject.worlds.some((w) => w.run || w.train.mode !== "drive");
        i++
      ) {
        if (g.mode === "panel") g.closePanel();
        g.stepFrames(1, 0);
      }
    });
  const go = () =>
    u(() => {
      const g = window.__universe;
      for (let i = 0; i < 4000 && g.mode !== "done"; i++) {
        if (g.mode === "panel") g.closePanel();
        const s = g.world.stops.find((x) => !x.done);
        if (s && Math.abs(g.world.train.x - s.x) < 0.05 && g.world.train.mode === "drive") return;
        g.stepFrames(1, g.world.train.mode === "drive" ? 2 : 0);
      }
    });
  /** No sign or number may lie on another, on something countable, or off the stage. */
  const uncovered = async (when) => {
    const bad = await u(() => {
      const g = window.__universe;
      for (let i = 0; i < 6; i++) g.render(1);
      const all = g.picture.boxes || [];
      const hit = (a, b) =>
        Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 &&
        Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
      return all.flatMap((a, i) => [
        ...(!a.thing && (a.x < 0 || a.y < 0 || a.x + a.w > g.view.W + 1 || a.y + a.h > g.view.H + 1)
          ? [`${a.name} off the stage`]
          : []),
        ...all
          .filter((b, j) => j !== i && !a.thing && (b.thing ? !a.tick : j > i) && hit(a, b))
          .map((b) => `${a.name} under ${b.name}`),
      ]);
    });
    if (bad.length) fail(`covered writing ${when}: ${bad.slice(0, 4).join(", ")}`);
  };
  const open = async () => {
    await u(() => window.__universe.mode === "panel" && window.__universe.closePanel());
    await u(() => window.__universe.tryInteract());
    if ((await u(() => window.__universe.mode)) !== "panel")
      fail("the console did not open at the signal");
  };
  const gear = async (d, t) => {
    await open();
    const panel = host.locator("#panel");
    await panel.getByLabel(/^Miles/).fill(String(d));
    await panel.getByLabel(/^Minutes/).fill(String(t));
    await panel.getByRole("button", { name: "Release the brake" }).click();
    await settle();
  };
  /** A right gear for whatever the signal shows. */
  const right = (s) => {
    const { d, t } = s.form.partner;
    for (let td = 1; td <= 60; td++)
      for (let dd = 1; dd <= 60; dd++)
        if (
          dd * t === d * td &&
          (s.form.variant === 0 ? dd > d : s.form.variant === 1 ? td >= s.form.minT : dd < d)
        )
          return [dd, td];
    return null;
  };

  await go();
  await uncovered("at the first signal");
  await open();
  await uncovered("beside the console");
  await axe("gear console");
  if (
    (await host.locator("#panel input").evaluateAll((all) => all.map((i) => i.value))).some(Boolean)
  )
    fail("the console starts with a value filled in");
  await host.locator("#panel").getByRole("button", { name: "Close" }).click();

  const first = await stop();
  await gear(first.form.partner.d + 1, first.form.partner.t + 1);
  let s = await stop();
  if (s.id !== "c1") return fail("adding 1 to both parts coupled");
  if (s.n !== 1) fail("a miss did not deal new numbers");
  const tag = await u(
    () => window.__universe.evidence.events.find((e) => e.misconception)?.misconception,
  );
  if (tag !== "ratio-scaled-additively") fail(`the additive gear was tagged "${tag}"`);
  await open();
  if (
    !(await host
      .locator("#panel")
      .getByRole("button", { name: /Hint: how to start/ })
      .count())
  )
    fail("no hint after a miss");
  await host.locator("#panel").getByRole("button", { name: "Close" }).click();

  // Reality Shift: the right minutes in a second reality, a wrong value typed in the first.
  await open();
  await host.locator("#panel").getByRole("button", { name: "Close" }).click();
  const [d, t] = right(s);
  await host.locator("#btnShift").click();
  await host.locator("#veil").getByRole("button", { name: "Minutes", exact: true }).click();
  await host
    .locator("#veil")
    .getByLabel(/^Minutes/)
    .fill(String(t));
  await host.getByRole("button", { name: "Open it" }).click();
  if (!(await u(() => window.__universe.subject.shifted)))
    return fail("Reality Shift did not open a second reality");
  await gear(d, t + 1);
  await host.locator("#btnShift").click();
  if (!(await host.getByRole("row", { name: /Minutes/ }).count()))
    fail("the investigation table does not list the changed value");
  if (!(await host.locator("#veil canvas").count())) fail("no picture of the two runs");
  await axe("reality shift");
  await host.getByRole("button", { name: "Switch reality" }).click();
  if (!(await u(() => window.__universe.world.stops[0].done)))
    fail("switching reality did not show the coupled train");

  // Time Machine back to before the first gear: the second reality closes and the numbers move on.
  await host.locator("#btnTime").click();
  await host
    .getByRole("button", { name: /Rewind to before “Gear console/ })
    .first()
    .click();
  if (await u(() => window.__universe.subject.shifted))
    fail("rewinding before the shift kept the second reality");
  s = await stop();
  if (s.n < 1) fail("rewinding brought back numbers already answered");

  for (let i = 0; i < 3; i++) {
    await go();
    s = await stop();
    await uncovered(`at ${s.id}`);
    await gear(...right(s));
    if (!(await u((id) => window.__universe.world.stops.find((x) => x.id === id).done, s.id)))
      return fail(`a right gear did not couple at ${s.id}`);
  }
  await go();
}

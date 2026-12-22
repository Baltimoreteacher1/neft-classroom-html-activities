// Browser driver for Power Plant: level 1 through the real interface. The first prism is
// dragged into the beam with a real mouse, the rest go in with the buttons and with the
// arrow keys, and 3⁴ is first built one prism short, so the town stays mostly dark.

export async function drive({ page, host, u, fail, axe }) {
  const bar = host.locator("#bar");
  const press = (name) => bar.getByRole("button", { name, exact: true }).click();
  const world = () => u(() => window.__universe.world);
  const lever = async () => {
    await press("Pull the lever");
    if ((await world()).phase !== "run") return fail("the lever did nothing");
    await u(() => {
      const g = window.__universe;
      for (let i = 0; i < 2500 && g.world.phase === "run"; i++) g.stepFrames(1, 0);
    });
    if ((await world()).phase !== "judged") fail("the light never reached the town");
  };
  const add = async (n, times) => {
    for (let i = 0; i < times; i++) await press(`Add prism ${n}`);
  };

  await axe("prisms");
  await press("Pull the lever");
  if ((await world()).phase !== "set") fail("the lever moved with no prism in the beam");
  // A real drag from the shelf into the beam.
  const [from, to] = await u(() => {
    const g = window.__universe;
    const l = g.at(g.world);
    const box = g.canvas.getBoundingClientRect();
    const k = box.width / g.view.W;
    const css = (x, y) => ({ x: box.left + x * k, y: box.top + y * k });
    const s = l.shelf[0];
    return [css(s.x + s.w / 2, s.y + s.h / 2), css(l.lamp.x + 200, l.lamp.y)];
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  if (String((await world()).row) !== "3")
    fail("dragging a prism into the beam did not stand it there");
  await add(3, 1);
  await lever();
  if (!(await world()).ok) fail("3 × 3 did not light 9 windows");
  await axe("lit town");
  await press("Next town");
  await add(3, 3);
  await lever();
  await press("Next town");
  await add(2, 4);
  await lever();
  if (!(await world()).ok) fail("2⁴ was not 2 × 2 × 2 × 2");
  await press("Next town");
  await add(3, 3);
  await lever();
  if ((await world()).ok) fail("27 lights were enough for 81 windows");
  await press("Hint");
  await axe("hint");
  // A reload in the middle keeps the same town and its number.
  const target = (await world()).rounds[3].t;
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => window.__universe.mode === "play");
  const w = await world();
  if (w.at !== 3 || w.rounds[3].t !== target) fail("a reload lost the place");
  await add(3, 4 - w.row.length);
  await lever();
  if (!(await world()).ok) fail("3⁴ did not light 81 windows");
  await press("Finish");
  await u(() => {
    const g = window.__universe;
    for (let i = 0; i < 1200 && g.mode === "play"; i++) g.stepFrames(1, 0);
  });
}

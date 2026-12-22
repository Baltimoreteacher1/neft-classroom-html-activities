// Browser driver for Power Plant: level 1 through the real interface. The first prism is
// dragged into the beam with a real mouse, the rest go in with the buttons and with the
// arrow keys, and 3⁴ is first built one prism short, so the town stays mostly dark. That
// miss must bring other numbers, also through a reload and the Time Machine; a missed
// guess must show no working.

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

  await u(() => window.__universe.startLevel(7));
  await bar.getByRole("textbox", { name: "Open windows" }).fill("131");
  if ((await bar.getByRole("textbox", { name: "Open windows" }).inputValue()) !== "130")
    fail("the box shows more windows than opened");
  await bar.getByRole("textbox", { name: "Open windows" }).fill("1");
  await lever();
  if ((await bar.innerText()).includes("=") || /\d/.test(await host.locator("#line").innerText()))
    fail("a missed guess showed its value");
  await axe("missed guess");
  await u(() => window.__universe.startLevel(0));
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
  if ((await world()).light) fail("light showed before the lever was pulled");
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
  await press("Show a step");
  await axe("hint");
  const missed = (await world()).rounds[3].t;
  const dealt = async (how) => {
    const w = await world();
    if (w.phase !== "set" || w.at !== 3 || w.rounds[3].t === missed)
      fail(`${how} brought the missed numbers back`);
  };
  // A reload in the middle cannot bring the old town back.
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => window.__universe.mode === "play");
  await press("Try new numbers");
  await dealt("a reload");
  // Miss again, then rewind to before that lever.
  const [b] = (await world()).rounds[3].plate;
  await add(b, 1);
  await lever();
  const again = (await world()).rounds[3].t;
  await host.locator("#btnTime").click();
  await host.getByRole("button", { name: `Rewind to before “Lever: ${b}”` }).click();
  const after = await world();
  if (after.phase !== "set" || after.rounds[3].t === again || after.misses < 1)
    fail("the Time Machine brought the missed numbers back");
  const [base, n] = after.rounds[3].plate;
  await add(base, n);
  await lever();
  if (!(await world()).ok) fail(`${base}^${n} did not light its windows`);
  await press("Finish");
  await u(() => {
    const g = window.__universe;
    for (let i = 0; i < 1200 && g.mode === "play"; i++) g.stepFrames(1, 0);
  });
}

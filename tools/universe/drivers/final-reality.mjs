// Browser driver for The Final Reality: level 1, "Four wheels at dawn", through the real
// interface. Each wheel is worked another way: a mouse on the knob, the typed field, the
// plus button and the arrow keys. The first throw misses on purpose (beam at 3, mean 5).

export async function drive({ page, host, u, fail, axe }) {
  const tray = host.locator("#tray");
  const button = (name) => tray.getByRole("button", { name, exact: true });
  const press = (name) => button(name).click();
  const phase = () => u(() => window.__universe.world.phase);
  const draft = () => u(() => window.__universe.draft.join());
  /** Let the machine finish what the lever started. */
  const settle = () =>
    u(() => {
      const g = window.__universe;
      for (let i = 0; i < 400 && g.world.phase === "run"; i++) g.stepFrames(1, 0);
      g.stepFrames(20, 0);
    });
  const zoomed = () => page.waitForFunction(() => window.__universe.stage.z === 1);
  /** Drag knob 0 with a real mouse by (dx, dy) scene units. */
  const drag = async (dx, dy) => {
    await zoomed();
    const at = await u(() => {
      const g = window.__universe;
      const s = g.targets(g.world).find((o) => o.id === "k0");
      const box = g.canvas.getBoundingClientRect();
      const { x, y, scale } = g.view;
      return {
        x: box.left + x + (s.x + s.w / 2) * scale,
        y: box.top + y + (s.y + s.h / 2) * scale,
        scale,
      };
    });
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x + (dx * at.scale) / 2, at.y + (dy * at.scale) / 2, { steps: 4 });
    await page.mouse.move(at.x + dx * at.scale, at.y + dy * at.scale, { steps: 4 });
    await page.mouse.up();
  };
  const wins = async (what) => {
    await press("Pull the lever");
    await settle();
    if ((await phase()) !== "won") fail(`${what} did not turn the wheel`);
  };

  await axe("a wheel and its controls");
  // Towers: a real mouse first, then a miss.
  await drag(0, -80);
  if ((await draft()) === "0") fail("dragging the gold knob did not move the beam");
  const field = tray.getByLabel("Beam height", { exact: true });
  await field.fill("40");
  await press("Pull the lever");
  if ((await phase()) !== "set") fail("a number that is not on the dial was used");
  await field.fill("3");
  await press("Pull the lever");
  await settle();
  if ((await phase()) !== "miss") fail("a beam at 3 leveled towers with a mean of 5");
  await press("Hint");
  await axe("hint");
  // A reload in the middle keeps the wheel, its numbers and the miss.
  const tasks = () =>
    u(() =>
      JSON.stringify([
        window.__universe.world.tasks,
        window.__universe.world.at,
        window.__universe.world.misses,
      ]),
    );
  const before = await tasks();
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => window.__universe.mode === "play");
  if ((await tasks()) !== before) fail("a reload changed the wheel");
  await tray.getByLabel("Beam height", { exact: true }).fill("5");
  await wins("a beam at 5");
  await press("Go on");
  if ((await phase()) !== "hall") fail("Go on did not step back to the whole machine");
  await axe("the whole machine");
  // Gears, with the plus button.
  await press("Ratios");
  for (let i = 0; i < 20 && Number(await draft()) < 12; i++)
    await tray.locator('[data-k="plus0"]').click();
  await wins("12 teal teeth");
  await press("Go on");
  // The tank, with the arrow keys and Enter on the picture itself.
  await press("Percents");
  await host.locator("canvas").focus();
  for (let i = 0; i < 40 && Number(await draft()) < 12; i++) await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await settle();
  if ((await phase()) !== "won") fail("12 liters did not fill 30% of 40");
  await press("Go on");
  // The box, by hand.
  await press("Shapes");
  await tray.getByLabel("Height", { exact: true }).fill("3");
  await wins("a height of 3");
  await press("Wake the machine");
  if ((await phase()) !== "finale") fail("the machine did not wake after four wheels");
  await u(() => {
    const g = window.__universe;
    for (let i = 0; i < 2400 && g.mode === "play"; i++) g.stepFrames(1, 0);
  });
}

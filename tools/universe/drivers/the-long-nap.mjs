// Browser driver for The Long Nap: level 1 through the real interface. Every sleep is
// typed into the real fields and the years turn with the real arrow key. The first
// night is missed once on purpose: 24 years for a flower in year 12.

export async function drive({ page, host, u, fail, axe }) {
  const tray = host.locator("#tray");
  const press = (name) => tray.getByRole("button", { name, exact: true }).click();
  const type = async (list) => {
    const names = ["Drums sleep", "Flutes sleep", "Bells sleep"];
    for (let i = 0; i < list.length; i++)
      await tray.getByLabel(names[i], { exact: true }).fill(list[i]);
    await press("Good night!");
  };
  const phase = () => u(() => window.__universe.world.phase);
  /** Hold the arrow key for a moment, then let ticks do the rest of the same turn. */
  const turn = async () => {
    await host.locator("canvas").focus();
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(400);
    await page.keyboard.up("ArrowRight");
    if (!(await u(() => window.__universe.world.year + window.__universe.world.turn)))
      return fail("the arrow key did not turn the years");
    await u(() => {
      const g = window.__universe;
      for (let i = 0; i < 4000 && g.world.phase === "wheel"; i++) g.stepFrames(1, 2);
    });
    if ((await phase()) !== "judged") return fail("the wheel did not reach the year");
  };
  const ok = () => u(() => window.__universe.world.ok);

  await axe("sleep fields");
  await type(["", "4", "6"]);
  if ((await phase()) !== "set") fail("an empty field was put to bed");
  await type(["24", "4", "6"]);
  // The very first press of a real mouse on the fresh wheel has to turn it.
  const hold = await tray.getByRole("button", { name: "Hold to turn", exact: true }).boundingBox();
  await page.mouse.move(hold.x + hold.width / 2, hold.y + hold.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(900);
  const turned = () => u(() => window.__universe.world.year + window.__universe.world.turn);
  if (!(await turned())) fail("the first press on Hold to turn did nothing");
  await page.mouse.up();
  await page.waitForTimeout(120);
  if (await u(() => window.__universe.held))
    fail("letting go of the mouse did not let go of the wheel");
  await turn();
  if (await ok()) fail("a sleep of 24 was awake in year 12");
  const tag = await u(
    () => window.__universe.evidence.events.filter((e) => e.misconception).at(-1)?.misconception,
  );
  if (tag !== "factors-multiples-confused") fail(`24 for year 12 was tagged "${tag}"`);
  await press("Hint");
  await axe("hint");
  // A reload in the middle: the same numbers, a true word from Toad, and the hint still open.
  const tasks = () => u(() => JSON.stringify(window.__universe.world.tasks));
  const before = await tasks();
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => window.__universe.mode === "play");
  if ((await tasks()) !== before) fail("a reload changed the numbers");
  const line = await host.locator("#line").textContent();
  if (/other numbers|new numbers/i.test(line)) fail(`after a reload Toad said "${line}"`);
  if (!(await tray.locator(".hintbox").count())) fail("the open hint was gone after a reload");
  await press("Turn back, try again");
  await type(["3", "4", "6"]);
  await turn();
  if (!(await ok())) fail("3, 4 and 6 were not awake in year 12");
  await press("Go on");
  await type(["2", "5", "10"]);
  await turn();
  if (!(await ok())) fail("2, 5 and 10 were not awake in year 20");
  await u(() => {
    const g = window.__universe;
    for (let i = 0; i < 1200 && g.mode === "play"; i++) g.stepFrames(1, 0);
  });
}

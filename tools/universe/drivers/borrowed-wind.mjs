// Browser driver for Borrowed Wind: level 1 through the real interface. The sail is
// dragged with the real mouse, then set with real keys; the chain is hauled with the real
// buttons. Only the waiting is stepped. The first sail is cut wrong on purpose: Bruma must
// hang below the perch and the numbers must change.

const HELP = `(() => {
  const g = window.__universe;
  window.wind = {
    grip(f) {
      const k = g.stage.grips.find((x) => x.f === f);
      const r = g.canvas.getBoundingClientRect();
      return k && { x: r.left + (k.sx * r.width) / g.view.W, y: r.top + (k.sy * r.height) / g.view.H, ft: (g.stage.v.u * r.height) / g.view.H };
    },
    wait() {
      const waits = () => {
        const r = g.world.run;
        return r && r.plan[r.k][0] === "sulk" && r.s > 60;
      };
      for (let i = 0; i < 6000 && g.mode === "play" && g.world.phase === "run" && !waits(); i++) g.stepFrames(1, 0);
      if (g.mode === "play" && waits()) return "sulk";
      return g.mode === "play" && g.world.phase === "run" ? "stuck" : g.mode;
    },
  };
})()`;

export async function drive({ page, host, u, fail, axe }) {
  await u(HELP);
  const words = async () =>
    (await host.locator(".objective").innerText()).match(/\d+/g).map(Number);
  const value = () => host.locator(".dock input").first().inputValue();
  const act = () => u(() => window.__universe.world.i);
  const letGo = async (where) => {
    await host.getByRole("button", { name: "Let go", exact: true }).click();
    let end = await u("window.wind.wait()");
    if (end === "sulk") {
      // After a miss the picture waits for the student, and the line stays with it.
      if (!(await host.locator(".caption").isVisible())) fail(`${where}: no line to read`);
      await host.getByRole("button", { name: "Go on", exact: true }).click();
      await page.waitForTimeout(250);
      end = await u("window.wind.wait()");
    }
    if (end === "stuck" || end === "sulk") fail(`${where} never ended`);
  };

  // Drag the top of the sail to a height that is one foot short.
  let [at, base] = await words();
  const right = at / base;
  await page.waitForTimeout(400);
  const from = await u('window.wind.grip("h")');
  if (!from) return fail("the sail has no handle");
  const up = (right - 1 - Number(await value())) * from.ft;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - up / 2, { steps: 5 });
  await page.mouse.move(from.x, from.y - up, { steps: 5 });
  await page.mouse.up();
  if (Number(await value()) !== right - 1)
    fail(`dragged the sail to ${right - 1} ft, but it is ${await value()} ft tall`);
  await letGo("the planned miss");
  const miss = await u(() => window.__universe.evidence.events.some((e) => e.ok === false));
  if ((await act()) !== 0) return fail("a sail that is too small passed the act");
  if (!miss) fail("the miss left no evidence");
  const next = await words();
  if (next[0] === at && next[1] === base) fail("the same numbers came back after a miss");

  // A hint may be opened; it must not move the sail.
  const before = await value();
  await host.getByRole("button", { name: "Hint", exact: true }).click();
  if ((await value()) !== before) fail("a hint moved the sail");
  await axe("setting a sail");

  // The new numbers, typed.
  [at, base] = next;
  const box = host.locator(".dock input").first();
  await box.fill(String(at / base));
  await letGo("act 1");
  if ((await act()) !== 1) return fail("the right height did not pass act 1");

  // Act 2: haul chain for a sewn sail, from the lengths a screen reader is given.
  const text = await u(() => {
    const g = window.__universe;
    return g.describe(g.world);
  });
  const read = (re) => Number(text.match(re)?.[1]);
  const links = read(/\bbase (\d+) ft/) * read(/\bheight (\d+) ft/);
  if (!links) return fail(`no base and height in: ${text}`);
  const press = (name) => host.getByRole("button", { name, exact: true }).click();
  const names = await host
    .locator(".dock .set button")
    .evaluateAll((b) => b.map((x) => x.ariaLabel));
  for (let i = 0; i < Math.floor(links / 10); i++) await press(names[3]);
  for (let i = 0; i < links % 10; i++) await press(names[2]);
  if (Number(await value()) !== links) fail(`hauled ${await value()} links, not ${links}`);
  await letGo("act 2");
  if ((await u(() => window.__universe.mode)) !== "done") fail("level 1 did not finish");
}

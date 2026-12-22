// Browser driver for Power Plant: level 1 "Cold Start" played through the real
// interface (real console clicks; travel is simulated tick by tick through the
// game's own stepFrames so the run is deterministic and fast). It makes a wrong
// setting first, rewinds with the Time Machine, teaches Ori at the bench, lets
// Ori try an unseen reactor, and opens the twin door.

/** Shared helpers every universe driver can use: walk the player with real ticks. */
export async function installWalker(u) {
  await u(() => {
    const g = window.__universe;
    const R = 2;
    const L = 1;
    const J = 16;
    const floorAt = (w, x, feet) =>
      w.solids.some((s) => !s.open && x >= s.x && x <= s.x + s.w && Math.abs(s.y - feet) < 2);
    window.walkTo = (tx) => {
      for (let i = 0; i < 4000 && g.mode === "play"; i++) {
        const w = g.world;
        const p = w.p;
        const cx = p.x + p.w / 2;
        if (Math.abs(cx - tx) < 6 && p.ground) return true;
        const dir = cx < tx ? 1 : -1;
        let m = dir > 0 ? R : L;
        if (p.ground && (!floorAt(w, cx + dir * 22, p.y + p.h) || (p.vx === 0 && i % 30 > 6)))
          m |= J;
        if (!p.ground) m |= J;
        g.stepFrames(1, m);
      }
      return g.mode !== "play";
    };
    window.waitTicks = (n) => g.stepFrames(n, 0);
  });
}

/** Lesson 6-4 on a second page: the clamp is placed by hand, anywhere. */
async function sequencer({ page, fail }) {
  const p = await page.context().newPage();
  try {
    const url = new URL(page.url());
    await p.goto(`${url.origin}${url.pathname}?seed=4242&lesson=6-4`);
    await p.waitForFunction(() => window.__universe?.mode === "title");
    const host = p.locator("ewl-power-plant");
    // In memory only: saves are shared with the first page.
    await p.evaluate(() => (window.__universe.persist = () => {}));
    await host.locator("#start").click();
    await p.evaluate(() => {
      const g = window.__universe;
      g.rules.apply(g.world, { type: "travel", x: 650, y: 520 }, []);
      g.tryInteract();
    });
    const panel = host.locator("#panel");
    if (/\([^)]*[+×]/.test(await panel.innerText()))
      fail("the sequencer lists a grouped expression");
    const run = panel.getByRole("button", { name: "Pull: run the sequencer" });
    const shown = () => panel.locator(".math").innerText();
    const wrap = async (a, b) => {
      await panel.getByRole("button", { name: a }).click();
      if (await run.isEnabled()) fail("the sequencer runs with half a clamp");
      await panel.getByRole("button", { name: b }).click();
    };
    await wrap("Number 1: 2", "Number 3: 4");
    if ((await shown()) !== "(2 + 3 × 4)") fail(`whole clamp shows ${await shown()}`);
    await wrap("Number 3: 4", "Number 2: 3");
    if ((await shown()) !== "2 + (3 × 4)") fail(`clamp shows ${await shown()}`);
    await wrap("Number 1: 2", "Number 2: 3");
    await run.click();
    await p.evaluate(() => window.__universe.stepFrames(520, 0));
    const phase = await p.evaluate(() => window.__universe.world.devices[0].phase);
    if (phase !== "dock") fail(`(2 + 3) × 4 left the lift in "${phase}"`);
  } finally {
    await p.close();
    await page.bringToFront();
  }
}

export async function drive({ page, host, u, fail, axe }) {
  await sequencer({ page, fail });
  await installWalker(u);
  const world = (fn) => u(fn);
  const use = () => u(() => window.__universe.tryInteract());
  const panel = host.locator("#panel");
  const box = (name) => panel.getByRole("textbox", { name, exact: true });
  const exponent = () => box("Exponent (number of coils)");
  const press = (name) => panel.getByRole("button", { name }).click();
  const runReactor = () => press("Pull: run the reactor");
  const need = () => u(() => window.__universe.world.devices[0].need);

  // A wrong setting: 2 with 4 coils overshoots 8 and trips.
  await u(() => window.walkTo(800));
  await use();
  if ((await u(() => window.__universe.mode)) !== "panel")
    return fail("the reactor's face did not open");
  await axe("reactor face");
  if (await panel.getByText(/= ?\d/).count()) fail("the face prints a result before it runs");
  if ((await exponent().inputValue()) !== "")
    fail("the exponent slot is filled in for the student");
  await exponent().fill("4");
  await runReactor();
  await u(() => window.waitTicks(520));
  if ((await world(() => window.__universe.world.devices[0].phase)) !== "idle")
    fail("an overshoot did not trip the lift back down");
  if (/\b16\b/.test(await host.locator("#line").innerText()))
    fail("the miss line states the output");

  // The machine is locked until the student works out what 2^4 made.
  await use();
  if (await panel.getByRole("button", { name: "Pull: run the reactor" }).count())
    fail("a reactor that missed can be rerun without working out the miss");
  await axe("work out the miss");
  const boxes = panel.locator("input");
  if ((await boxes.count()) !== 4) fail(`2^4 asks for ${await boxes.count()} products, not 4`);
  const fillWork = async (v) => {
    for (let i = 0; i < v.length; i++) await boxes.nth(i).fill(String(v[i]));
    await press("Pull: unlock");
  };
  await fillWork([2, 4, 6, 8]);
  if (/\b16\b/.test(await panel.innerText())) fail("the hint gives the product away");
  await fillWork([2, 4, 8, 16]);
  if (!(await panel.getByRole("button", { name: "Pull: run the reactor" }).count()))
    fail("right work did not unlock the reactor");
  const dealt = await need();
  if (dealt === 8) fail("a miss did not deal new numbers");
  await panel.getByRole("button", { name: "Close" }).click();

  // Time Machine: rewinding does not bring the answered numbers back.
  await host.locator("#btnTime").click();
  await host
    .getByRole("button", { name: /Rewind to before/ })
    .first()
    .click();
  if ((await world(() => window.__universe.world.machines[0].out)) !== 0)
    fail("rewind did not restore the reactor");
  if ((await need()) !== dealt) fail("rewind brought back the old numbers");
  if ((await world(() => window.__universe.timeline.leaves().length)) < 1)
    fail("the first path was not kept");

  // A reload keeps them too.
  await page.reload();
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.locator("#start").click();
  if ((await need()) !== dealt) fail("a reload brought back the old numbers");
  await installWalker(u);

  // The right setting, riding the lift.
  await u(() => window.walkTo(800));
  await use();
  const a = await u(() => window.__universe.answer("r1"));
  await exponent().fill(String(a.exp));
  await runReactor();
  await u(() => {
    window.walkTo(960);
    window.waitTicks(320);
  });
  if ((await world(() => window.__universe.world.devices[0].phase)) !== "dock")
    return fail("the right power did not dock the lift");

  // Ori's own try (3 x 3 = 9, so 3 coils) overshoots.
  await u(() => {
    window.walkTo(1430);
    window.waitTicks(760);
  });
  if ((await world(() => window.__universe.world.machines[1].exp)) !== 3)
    fail("Ori did not use its misconception");
  if ((await world(() => window.__universe.world.devices[1].phase)) === "dock")
    fail("Ori's wrong setting bridged the gap");

  // Telling Ori changes nothing; building a model and a counterexample does.
  await u(() => window.walkTo(1240));
  await use();
  await axe("teaching bench");
  await press("Add a coil");
  await press("Add a coil");
  await press("Just tell Ori the answer");
  if ((await world(() => window.__universe.ori.status("exp-repeat"))) !== "holds")
    fail("telling Ori the answer changed its knowledge");
  await press("Show Ori this chain");
  if ((await world(() => window.__universe.ori.status("exp-repeat"))) !== "challenged")
    fail("a model did not challenge the misconception");
  await box("Value of the power").fill("6");
  await box("Value of the product").fill("6");
  await press("Run both for Ori");
  if (/\b8\b/.test(await panel.innerText())) fail("the bench computes the power for the student");
  await box("Value of the power").fill("8");
  await press("Run both for Ori");
  if ((await world(() => window.__universe.ori.status("exp-repeat"))) !== "ready")
    fail("model + counterexample did not make Ori ready");
  await panel.getByRole("button", { name: "Close" }).click();

  // Ori attempts a reactor it was not shown (2^3 was used at the bench).
  await u(() => window.walkTo(1535));
  await use();
  await host.getByRole("button", { name: "Yes, Ori has it" }).click();
  const task = await world(() => window.__universe.world.machines[1]);
  if (`${task.base}^${task.exp}` === "2^3") fail("the transfer task repeats the teaching example");
  await u(() => window.waitTicks(520));
  if ((await world(() => window.__universe.world.devices[1].phase)) !== "dock")
    return fail("a taught Ori did not bridge the gap");
  if (!(await world(() => window.__universe.ori.has("exp-repeat"))))
    fail("passing the transfer did not unlock the ability");

  // Twin door: Wren's 4^2 and Ori's equivalent 2^4.
  await u(() => window.walkTo(2110));
  await use();
  await box("Base").fill("4");
  await exponent().fill("2");
  await runReactor();
  await u(() => window.waitTicks(320));
  const twin = await world(() => window.__universe.world.machines[3]);
  if (twin.base !== 2 || twin.exp !== 4)
    fail(`Ori's twin used ${twin.base}^${twin.exp}, not the equivalent 2^4`);
  await u(() => {
    if (window.__universe.mode === "panel") window.__universe.closePanel();
    window.walkTo(2660);
  });
  await page.waitForTimeout(200);
}

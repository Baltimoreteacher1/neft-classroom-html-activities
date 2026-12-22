// Browser driver for Coordinate Couriers: level 1 "Four Quadrants". The bot
// steers the scooter through the streets with real input ticks, corner by
// corner (x first, then y), and delivers with the real Use action. It swaps
// the coordinates on the first parcel, then delivers all six. Traffic can knock
// the scooter off its corner, so the bot drives back before it delivers. On a
// second page it plays "Guide me there" (the student gives the directions) and
// checks that a walled district's own pad also takes the delivery.

const DRIVE = `(path) => {
  const g = window.__universe;
  const U = 110, N = 6;
  const here = () => ({ x: (g.world.p.x + 11) / U - N - 0.5, y: N + 0.5 - (g.world.p.y + 11) / U });
  for (const t of path) {
    for (let i = 0; i < 900 && g.mode === "play"; i++) {
      const h = here();
      const dx = t.x - h.x, dy = t.y - h.y;
      if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) break;
      let m = 0;
      if (dx > 0.06) m |= 2; if (dx < -0.06) m |= 1;
      if (dy > 0.06) m |= 4; if (dy < -0.06) m |= 8;
      g.stepFrames(1, m);
    }
  }
  g.stepFrames(30, 0);
  return here();
}`;

/** A street route from a to b: along a's row to b's column, then along the column. */
function route(a, b) {
  const pts = [];
  const step = (from, to) => (from < to ? 1 : -1);
  let x = Math.round(a.x);
  let y = Math.round(a.y);
  // Leave a half-block address along its street first.
  pts.push({ x, y });
  while (x !== Math.round(b.x)) {
    x += step(x, Math.round(b.x));
    pts.push({ x, y });
  }
  while (y !== Math.round(b.y)) {
    y += step(y, Math.round(b.y));
    pts.push({ x, y });
  }
  if (b.x !== x || b.y !== y) pts.push(b);
  return pts;
}

export async function drive({ page, u, fail, axe }) {
  await guided({ page, fail });
  await u(`window.driveRoute = ${DRIVE}`);
  let at = { x: 0, y: 0 };
  const go = async (p) => {
    // A row avoids the cars' avenue (y = −1) where possible: go via y first when starting on it.
    const path = route(at, p);
    for (let tries = 0; tries < 6; tries++) {
      const h = await u(`window.driveRoute(${JSON.stringify(tries ? path.slice(-2) : path)})`);
      if (Math.abs(h.x - p.x) < 0.24 && Math.abs(h.y - p.y) < 0.24) break;
    }
    at = p;
  };
  const deliver = async () => {
    const t = await u(() => window.__universe.interactable(window.__universe.world));
    if (t?.type !== "deliver") return fail(`no "Deliver here" at the corner (got ${t?.type})`);
    await u(() => window.__universe.tryInteract());
  };
  await go({ x: 2, y: 3 });
  await deliver();
  const tag = await u(
    () => window.__universe.evidence.events.filter((e) => e.misconception).at(-1)?.misconception,
  );
  if (tag !== "coord-xy-swapped") fail(`delivering at (2, 3) for (3, 2) was tagged "${tag}"`);
  const said = await u(() => window.__universe.caption?.text || "");
  if (/\(2, 3\)/.test(said)) fail(`a miss states where the scooter is: "${said}"`);
  const parcels = [
    { x: 3, y: 2 },
    { x: -4, y: 1 },
    { x: -2, y: -3 },
    { x: 5, y: -4 },
    { x: -1.5, y: 3 },
    { x: 0, y: -5 },
  ];
  for (const p of parcels) {
    await go(p);
    const s = await u(() => {
      const g = window.__universe;
      return g.interactable(g.world)?.at;
    });
    if (!s || s.x !== p.x || s.y !== p.y)
      return fail(`the scooter did not reach (${p.x}, ${p.y}): at ${JSON.stringify(s)}`);
    await deliver();
    if (p.x === 3) await axe("city");
  }
}

/** A second page with "Guide me there" on, in Spanish, then the Mirror District. */
async function guided({ page, fail }) {
  const p = await page.context().newPage();
  try {
    const url = new URL(page.url());
    await p.goto(`${url.origin}${url.pathname}?seed=4242&lang=es&lesson=7-8`);
    await p.waitForFunction(() => window.__universe?.mode === "title");
    const host = p.locator("ewl-coordinate-couriers");
    const u = (fn, a) => p.evaluate(fn, a);
    // In memory only: the first page's settings and save are shared through localStorage.
    await u(() => {
      window.__universe.persist = () => {};
      window.__universe.settings.guide = true;
    });
    await host.locator("#start").click();
    const label = await host.locator("canvas#stage").getAttribute("aria-label");
    if (/\bAt \(/.test(label) || !label.includes("Estás en (0, 0)"))
      fail(`the Spanish canvas label reads "${label}"`);
    const click = (name) =>
      host.locator("#panel").getByRole("button", { name, exact: true }).click();
    const ride = async (across, dx, along, dy) => {
      await u(() => window.__universe.tryInteract());
      if ((await host.locator("#panel").getByRole("button", { name: "Ir allí" }).count()) === 0)
        return fail("Guide me there did not open the directions");
      if (across) await click(across);
      for (let i = 0; i < dx * 2; i++)
        await host.getByRole("button", { name: "Uno más" }).first().click();
      if (along) await click(along);
      for (let i = 0; i < dy * 2; i++)
        await host.getByRole("button", { name: "Uno más" }).last().click();
      await click("Ir allí");
    };
    const deliver = async () => {
      await u(() => window.__universe.tryInteract());
      await click("Entregar aquí");
      return u(() =>
        window.__universe.evidence.events
          .filter((e) => e.mechanic === "ordered-pairs" && e.strand === "accuracy")
          .at(-1),
      );
    };
    await ride("Derecha →", 2, "↑ Arriba", 3);
    let e = await deliver();
    if (e.ok || e.misconception !== "coord-xy-swapped")
      fail("guided: swapped directions were not followed as given");
    await ride("Derecha →", 3, "↑ Arriba", 2);
    e = await deliver();
    if (!e.ok) fail("guided: right directions did not reach the address");
    // Mirror District: reflect in, then deliver from the pad itself.
    await u(() => window.__universe.startLevel(2));
    await ride("Derecha →", 4, "↓ Abajo", 3);
    await u(() => window.__universe.tryInteract());
    await click("Reflejar sobre el eje y");
    await click("Reflejar");
    await u(() => window.__universe.stepFrames(60, 0));
    e = await deliver();
    if (!e.ok || e.detail.at.x !== -4) fail("the walled district's pad does not take the delivery");
  } finally {
    await p.close();
    await page.bringToFront();
  }
}

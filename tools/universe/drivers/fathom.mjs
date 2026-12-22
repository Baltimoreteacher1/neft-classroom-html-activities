// Browser driver for Fathom: level 1 through the real bench. The cable is wound short
// once on purpose; after the miss the tags carry new numbers. The bell is paid out by
// real ticks of the Down bit, and one thing is brought up from each ledge.

const PAY = `(() => {
  const g = window.__universe;
  window.payOut = () => {
    for (let i = 0; i < 1600 && g.world.phase === "down"; i++) g.stepFrames(1, 8);
    return g.world.phase;
  };
})()`;

// Every mark on every level's deck can be tapped: empty, filled, and with a miss line up.
const PHONES = [
  [390, 844],
  [360, 640],
  [844, 390],
];
const SWEEP = `(async () => {
  const g = window.__universe;
  const [M, L, R] = await Promise.all(["./math.js", "./levels.js", "./rules.js"].map((p) => import(p)));
  const painted = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 30))));
  const fill = () => {
    for (const f of g.world.d.fits) {
      if (f.kind === "reel") g.set({ type: "reel", i: R.reelFor(f) });
      else if (f.kind === "rack") {
        const [gal, qt] = L.rackWays(f.need, f.slots)[0];
        g.set({ type: "rack", k: "g", by: gal });
        g.set({ type: "rack", k: "q", by: qt });
      } else if (f.kind === "raft") for (const i of [0, 1]) g.set({ type: "chest", i });
      else if (f.kind === "chain")
        f.plates.forEach((_, plate) => {
          g.set({ type: "link", plate, flip: false });
          g.set({ type: "number", i: plate, half: "top", text: "100" });
          g.set({ type: "number", i: plate, half: "bot", text: "2.54" });
        });
      else {
        if (f.kind === "trim") g.set({ type: "blocks", by: 1 });
        const t = f.kind === "trim" ? { need: M.of(12.5) } : M.target(f.tag.v, f.tag.u, f.unit);
        g.set({ type: "text", id: f.id, text: String(Math.round(M.val(t.need) * 10) / 10) });
        if (f.joint) g.set({ type: "joint", id: f.id, joint: "spring" });
      }
    }
  };
  const covered = [];
  const look = async (where) => {
    for (const id of g.world.d.fits.map((f) => f.id)) {
      g.tab = id;
      g.build();
      await painted();
      for (const tab of g.bench.querySelectorAll(".tab[data-spot]")) {
        const box = tab.getBoundingClientRect();
        let hit = 0;
        for (const x of [0.2, 0.5, 0.8]) for (const y of [0.2, 0.5, 0.8]) if (tab.contains(tab.getRootNode().elementFromPoint(box.x + box.width * x, box.y + box.height * y))) hit++;
        if (hit < 9) covered.push(where + " (" + id + " open): " + tab.dataset.spot + " " + hit + "/9");
      }
    }
  };
  for (let level = 0; level < L.LEVELS.length; level++) {
    g.startLevel(level);
    for (let dive = 0; dive < L.LEVELS[level].dives.length; dive++) {
      const at = "L" + (level + 1) + " dive " + (dive + 1);
      const fresh = () => {
        g.world.dive = dive;
        R.lay(g.world);
        g.tab = "";
        g.line = "";
        g.build();
      };
      fresh();
      await look(at + " empty");
      fill();
      await look(at + " filled");
      g.line = g.t("missRatio");
      await look(at + " after a miss");
      g.line = "";
    }
  }
  return covered;
})()`;

async function sweep(host, u, fail) {
  const page = host.page();
  const wide = page.viewportSize();
  for (const [width, height] of PHONES) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const covered = await u(SWEEP);
    if (covered.length)
      fail(
        `${covered.length} covered marks at ${width}x${height}: ${covered.slice(0, 12).join("; ")}`,
      );
  }
  await page.setViewportSize(wide);
  await u(() => window.__universe.startLevel(0));
}

export async function drive({ host, u, fail, axe }) {
  await sweep(host, u, fail);
  await u(PAY);
  const bench = host.locator("#bench");
  const need = () =>
    u(() => {
      const fits = window.__universe.world.d.fits;
      const f = fits.find((x) => x.kind === "drum");
      const v = f.tag.v[0] / f.tag.v[1];
      const reel = fits.find((x) => x.kind === "reel");
      const inches = { in: 1, ft: 12, yd: 36 };
      const long = reel?.reels.map((r) => (r.v[0] / r.v[1]) * inches[r.u]);
      const pick = reel
        ? long.indexOf(Math.min(...long.filter((x) => x >= v * inches[f.tag.u])))
        : -1;
      return { n: v, unit: f.unit, pick, answer: f.unit === "in" ? v * 12 : v / 12 };
    });
  const wind = async (value, pick = -1) => {
    if (pick >= 0) {
      await bench.locator('.tab[data-spot="reel"]').click();
      await bench.locator(".reels button").nth(pick).click();
      await bench.locator('.tab[data-spot="drum"]').click();
    }
    await bench.getByRole("textbox").fill(String(value));
    await bench.getByRole("button", { name: "Pull the lever" }).click();
    return u("window.payOut()");
  };

  await axe("bench");
  const first = await need();
  if ((await wind(first.answer / 2)) !== "miss") return fail("half the cable reached the ledge");
  await bench.getByRole("button", { name: "Hint" }).click({ timeout: 8000 });
  await axe("miss card");
  await bench.getByRole("button", { name: "Wind back up" }).click();
  const next = await need();
  if (next.n === first.n) return fail("the same numbers came back after a miss");

  for (let dive = 0; dive < 2; dive++) {
    const d = await need();
    if ((await wind(d.answer, d.pick)) !== "ledge")
      return fail(`${d.answer} ${d.unit} did not reach the ledge`);
    await bench.locator(".takes button").first().click({ timeout: 8000 });
  }

  // On a phone the end card must be reachable: nothing of ours may lie over Next or Replay.
  const page = host.page();
  const wide = page.viewportSize();
  for (const [width, height] of PHONES) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    for (const name of ["Next level", "Replay this path"])
      await host
        .getByRole("button", { name })
        .click({ trial: true, timeout: 3000 })
        .catch(() => fail(`"${name}" is covered at ${width}x${height}`));
  }
  await page.setViewportSize(wide);
}

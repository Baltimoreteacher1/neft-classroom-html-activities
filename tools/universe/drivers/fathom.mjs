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

export async function drive({ host, u, fail, axe }) {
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
  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [844, 390],
  ]) {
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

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
      const f = window.__universe.world.d.fits[0];
      const v = f.tag.v[0] / f.tag.v[1];
      return { n: v, unit: f.unit, answer: f.unit === "in" ? v * 12 : v / 12 };
    });
  const wind = async (value) => {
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
    if ((await wind(d.answer)) !== "ledge")
      return fail(`${d.answer} ${d.unit} did not reach the ledge`);
    await bench.locator(".takes button").first().click({ timeout: 8000 });
  }
}

// M1 Family Math Guide on a family homework page, opened at the CLEAN URL production serves
// (/lessons/6-6/homework, no ".html"). Until 2026-12-08 family-shell.js booted Rive only when the path contained
// "/homework.html", so the guide never loaded for a real visitor while every .html-based check passed.
export default async function ({ browser, base, check, axeScan, sleep }) {
  const manifest = JSON.parse(await (await fetch(`${base}/assets/rive/manifest.json`)).text());
  const page = await (
    await browser.newContext({ viewport: { width: 1280, height: 900 } })
  ).newPage();
  await page.goto(`${base}/lessons/6-6/homework`);
  // The Learning Lab shell (2026-12-08) keeps the practice start inside the Practice stage, which is hidden until
  // a family opens it, so walk there the way a family does.
  await page
    .locator("button", { hasText: /^\s*3\s*Practice/ })
    .first()
    .click();
  await page
    .getByRole("button", { name: /Start Quick Practice/ })
    .first()
    .click();
  await page.waitForSelector("#hw_v4_card .hw-v4-stage", { timeout: 10000 });
  await page.locator("#hw_v4_card .hw-v4-stage").scrollIntoViewIfNeeded();
  const engineLoaded = await page
    .waitForFunction(
      () =>
        performance.getEntriesByType("resource").some((e) => /rive-math-engine\.js/.test(e.name)),
      null,
      { timeout: 10000 },
    )
    .then(
      () => true,
      () => false,
    );
  check("family-guide: the clean homework URL boots the Rive math engine", engineLoaded);
  if (manifest.assets["family-guide"]?.watermarked === false) {
    const on = await page
      .waitForFunction(
        () =>
          document.querySelector(
            "#hw_v4_card .hw-v4-stage [data-rive='on'], #hw_v4_card .hw-v4-stage[data-rive='on']",
          ),
        null,
        { timeout: 15000 },
      )
      .then(
        () => true,
        () => false,
      );
    check("family-guide: the guide mounts on the practice stage", on);
  }
  await sleep(300);
  await axeScan(page, "#hw_v4_card", "Family homework practice card");
  await page.close();
}

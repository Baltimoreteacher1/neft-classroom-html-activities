export default async function lumaPractice({ browser, base, check, axeScan, sleep }) {
  // Luma's contextual handoff and review loop, with full motion, reduced motion, and a failed runtime.
  for (const mode of ["live", "reduced", "failed"]) {
    const context = await browser.newContext({
      viewport: { width: mode === "live" ? 1280 : 390, height: 844 },
      reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    if (mode === "failed")
      await page.route("**/rive-canvas-lite-*/rive.js", (route) => route.abort());
    await page.goto(`${base}/practice/grades-4-5/reading/`);
    const link = page.locator("[data-luma-handoff]");
    await link.waitFor();
    check(
      `Luma practice (${mode}): no overlay before activation`,
      (await page.locator("[data-luma-panel]").count()) === 0,
    );
    await link.focus();
    await page.keyboard.press("Enter");
    const graphic = page.locator(".luma-loop-graphic");
    await page.getByRole("heading", { name: "Point to evidence" }).waitFor();
    const expected = mode === "live" ? "on" : "fallback";
    await page
      .waitForFunction(
        (state) => document.querySelector(".luma-loop-graphic")?.dataset.rive === state,
        expected,
        { timeout: 12000 },
      )
      .catch(() => {});
    check(
      `Luma practice (${mode}): expected Rive state`,
      (await graphic.getAttribute("data-rive")) === expected,
    );
    if (mode === "live") {
      const canvas = graphic.locator("canvas");
      const first = await canvas.screenshot();
      await page.getByRole("button", { name: "Try it", exact: true }).focus();
      await page.keyboard.press("Enter");
      await sleep(500);
      check(
        "Luma practice: advancing changes the Rive image",
        !first.equals(await canvas.screenshot()),
      );
    } else {
      await page.getByRole("button", { name: "Try it", exact: true }).click();
    }
    check(
      `Luma practice (${mode}): focus and semantic progress follow the next step`,
      await page.evaluate(
        () =>
          document.activeElement?.id === "luma-loop-step" &&
          document.querySelector("[aria-current=step]")?.textContent === "Try",
      ),
    );
    await page.getByText("Show a sentence starter").click();
    check(
      `Luma practice (${mode}): optional frame opens`,
      await page.getByText("I think ___ because the text says ___.").isVisible(),
    );
    await page.getByRole("button", { name: "See the self-check" }).click();
    await page.getByRole("button", { name: "Save for review" }).click();
    await page.getByRole("heading", { name: "Saved on this device" }).waitFor();
    const returnLink = page.getByRole("link", { name: "Return to previous page" }).last();
    check(
      `Luma practice (${mode}): direct return to the source`,
      (await returnLink.getAttribute("href")) === "/practice/grades-4-5/reading/",
    );
    await page.getByRole("link", { name: "See my review list" }).click();
    await page.locator(".luma-loop-list").first().waitFor();
    check(
      `Luma practice (${mode}): saved move survives navigation`,
      await page.locator(".luma-loop-list").first().getByText("Point to evidence").isVisible(),
    );
    check(
      `Luma practice (${mode}): no horizontal overflow`,
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    );
    await axeScan(page, ".luma-loop", `Luma practice (${mode})`);
    await context.close();
  }
  // The family rehearsal works with visuals, bilingual text, and no Rive runtime requested.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.addInitScript(() =>
      localStorage.setItem("lp:a11y", JSON.stringify({ v: 1, reduceMotion: true })),
    );
    await page.goto(`${base}/access-guide/families/luma/?practice=family&lang=es`);
    const turns = page.locator(".luma-family-turn");
    await turns.first().waitFor();
    check(
      "Luma family: three illustrated bilingual turns",
      (await turns.count()) === 3 &&
        (await turns.locator("svg").count()) === 3 &&
        (await turns.locator("[lang=es]").count()) === 3,
    );
    check(
      "Luma family: site setting keeps the HTML visual fallback",
      (await page.locator(".luma-loop-graphic").getAttribute("data-rive")) === "fallback",
    );
    await axeScan(page, ".luma-loop", "Luma family storyboard in Spanish");
    await page.locator("[data-lang-toggle]").click();
    await page.getByRole("heading", { name: "Practice a language move" }).waitFor();
    check(
      "Luma family: site language toggle updates the rehearsal",
      await turns.first().getByText("You ask").isVisible(),
    );
    await context.close();
  }
}

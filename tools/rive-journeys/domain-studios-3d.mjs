// Browser journey for the four domain studios on thelanguagepage.com after the generic 3D stage came off the pages
// (Joel, 2026-12-15: "Images (whether kept in 3d or changed to 2d) should be related to the readings.").
// Verifies: no generic stage on the lab rooms, Context Lab tasks or /wida-access/ studios; the uncrowded task drawer
// still works; 390px has no sideways scroll; no page errors.

export default async function ({ browser, base, check }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  const noStage = async (name) =>
    check(
      `domain-studios: ${name} has no generic 3D stage`,
      (await page.locator("[data-ds3-workbench]").count()) === 0,
    );

  await page.goto(`${base}/access-practice-lab/Listening?grades=6-8`, { waitUntil: "networkidle" });
  await page.waitForSelector("h1");
  await noStage("Listening room");
  await page.goto(`${base}/access-practice-lab/domain-lab/Writing/g68-write-bbs?grades=6-8`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector("[data-my-level]");
  await noStage("Context Lab task");

  for (const slug of ["listening", "reading", "speaking", "writing"]) {
    await page.goto(`${base}/wida-access/${slug}/`, { waitUntil: "networkidle" });
    await noStage(`/wida-access/${slug}/`);
    if (slug === "reading") continue;
    const drawerWorks = await page.evaluate(() => {
      const shell = document.querySelector(".studio-shell");
      const btn = document.querySelector("[data-ws3-toggle-drawer]");
      if (!shell || !btn) return false;
      const startedClosed = shell.dataset.ws3Drawer === "closed";
      btn.click();
      const opened =
        shell.dataset.ws3Drawer === "open" && btn.getAttribute("aria-expanded") === "true";
      btn.click();
      return startedClosed && opened && shell.dataset.ws3Drawer === "closed";
    });
    check(`domain-studios: /wida-access/${slug}/ task drawer opens and closes`, drawerWorks);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/wida-access/writing/`, { waitUntil: "networkidle" });
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("domain-studios: 390px has no sideways scroll", over <= 2, String(over));
  check("domain-studios: no page errors", pageErrors.length === 0, pageErrors.join("; "));
  await ctx.close();
}

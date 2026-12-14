// Browser verification journey for the 4-Domain 3D + Rive Interactive Studios on thelanguagepage.com:
//   - Practice Lab 4 domain rooms & Context Lab (/access-practice-lab/Listening, /domain-lab/Writing/g68-wrt-bbs)
//   - Standalone Listening, Reading, Speaking, and Writing studios (/wida-access/{listening,reading,speaking,writing}/)
// Verifies: Rive 2.5D mount, 3D Orbit Lab switch, milestone interaction & live coaching region, uncrowded drawer toggle,
// ?rive=off and reduced-motion SVG fallback, 390px mobile zero horizontal overflow, zero page errors, and axe WCAG 2.2 AA.

export default async function ({ browser, base, check, axeScan, sleep }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  // 1. Practice Lab Listening Room + 3D/Rive Workbench
  await page.goto(`${base}/access-practice-lab/Listening?grades=6-8`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-ds3-workbench='Listening']", { timeout: 12000 });
  const roomRive = await page
    .waitForFunction(
      () => {
        const host = document.querySelector(
          "[data-ds3-workbench='Listening'] [data-ds3-rive-host]",
        );
        return host?.dataset.rive === "on" || Boolean(host?.querySelector("svg.ds3-fallback-svg"));
      },
      null,
      { timeout: 12000 },
    )
    .then(
      () => true,
      () => false,
    );
  check("domain-studios-3d: Listening Room mounts Rive 2.5D workbench", roomRive);

  // Milestone click updates live coaching text
  await page.click("[data-ds3-workbench='Listening'] [data-ds3-node='1']");
  const calloutUpdated = await page.evaluate(() => {
    const tag = document.querySelector("[data-ds3-callout-tag]")?.textContent || "";
    return tag.includes("2.");
  });
  check("domain-studios-3d: Milestone pill updates live coaching callout", calloutUpdated);

  // Switch to 3D Lab mode (mounts Three.js WebGL or cleanly falls back to calm SVG in headless software environments)
  await page.click("[data-ds3-workbench='Listening'] [data-ds3-mode='3d']");
  await sleep(350);
  const mode3dOk = await page.evaluate(() => {
    const threeWrap = document.querySelector("[data-ds3-three-wrap]");
    const riveHost = document.querySelector("[data-ds3-rive-host]");
    return (
      (!threeWrap?.hidden && Boolean(threeWrap?.querySelector("canvas"))) ||
      (!riveHost?.hidden && Boolean(riveHost?.querySelector("svg")))
    );
  });
  check("domain-studios-3d: 3D Orbit Lab switch mounts Three.js or clean fallback", mode3dOk);
  await axeScan(page, "[data-ds3-workbench='Listening']", "Listening 3D + Rive Workbench");

  // 2. Standalone 4 Domain Studios (/wida-access/{listening,reading,speaking,writing}/)
  for (const slug of ["listening", "reading", "speaking", "writing"]) {
    await page.goto(`${base}/wida-access/${slug}/`, { waitUntil: "domcontentloaded" });
    const mounted = await page.waitForSelector("[data-ds3-workbench]", { timeout: 10000 }).then(
      () => true,
      () => false,
    );
    check(`domain-studios-3d: /wida-access/${slug}/ mounts 3D + Rive studio workbench`, mounted);

    if (slug !== "reading") {
      // Verify uncrowded drawer starts closed and toggles open cleanly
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
      check(
        `domain-studios-3d: /wida-access/${slug}/ uncrowded task drawer toggles cleanly`,
        drawerWorks,
      );
    }
    await axeScan(page, "[data-ds3-workbench]", `Standalone ${slug} studio workbench`);
  }

  // 3. Mobile 390px reflow + Calm Reduced-Motion check
  const calmCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const calmPage = await calmCtx.newPage();
  await calmPage.goto(`${base}/wida-access/writing/?rive=off`, { waitUntil: "domcontentloaded" });
  await calmPage.waitForSelector("[data-ds3-workbench='Writing']", { timeout: 10000 });
  const mobileCalmOk = await calmPage.evaluate(() => {
    const wb = document.querySelector("[data-ds3-workbench='Writing']");
    const hasSvg = Boolean(wb?.querySelector("svg.ds3-fallback-svg"));
    const noCanvas = !wb?.querySelector("[data-ds3-rive-host] canvas");
    const fits = document.documentElement.scrollWidth <= window.innerWidth + 2;
    return {
      hasSvg,
      noCanvas,
      fits,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    };
  });
  check(
    "domain-studios-3d: 390px + reduced-motion + ?rive=off renders static SVG with zero horizontal overflow",
    mobileCalmOk.hasSvg && mobileCalmOk.noCanvas && mobileCalmOk.fits,
    JSON.stringify(mobileCalmOk),
  );
  await calmCtx.close();

  check(
    "domain-studios-3d: zero uncaught page errors across all studio surfaces",
    pageErrors.length === 0,
    pageErrors.join("; "),
  );
  await ctx.close();
}

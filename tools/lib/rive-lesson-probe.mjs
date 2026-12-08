// Shared by tools/sweep-rive-coverage.mjs and tools/rive-journeys/lesson-companions.mjs: read the Rive math companion
// on a lab, studio or homework page (inside open shadow roots too), wait for it to settle, and make a deliberate wrong
// check through a studio's real controls.
import { goalType, settingsOf, targetSolutions } from "../../scripts/lib/practice-studio-bench.mjs";

/* ---- the probe ----------------------------------------------------------------------------------------------- */
// Reads the companion inside the document and inside every open shadow root (studios keep the model in one).
export const PROBE = () => {
  const roots = [document];
  for (const el of document.querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
  for (const r of roots) {
    const host = r.querySelector("[data-rive-asset]");
    if (!host) continue;
    const stage = host.querySelector(".ewl-rive-math__stage") || host;
    return {
      asset: host.dataset.riveAsset,
      rive: stage.dataset.rive || null,
      reason: stage.dataset.riveReason || null,
      canvas: !!stage.querySelector("canvas"),
      prompt: host.querySelector(".ewl-rive-math__prompt")?.textContent?.trim() || "",
      fallbackVisible: (() => {
        const fb = host.querySelector(".ewl-rive-math__fallback");
        return (
          !!fb &&
          getComputedStyle(fb).display !== "none" &&
          getComputedStyle(fb).visibility !== "hidden"
        );
      })(),
    };
  }
  return null;
};

export async function settle(page, ms = 1200) {
  await page.waitForTimeout(ms);
  // scroll any host into view so the IntersectionObserver lets the runtime load
  await page.evaluate(() => {
    const roots = [document];
    for (const el of document.querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
    for (const r of roots)
      r.querySelector("[data-rive-asset]")?.scrollIntoView({ block: "center" });
  });
  await page
    .waitForFunction(
      () => {
        const roots = [document];
        for (const el of document.querySelectorAll("*"))
          if (el.shadowRoot) roots.push(el.shadowRoot);
        return roots.some((r) => {
          const s = r.querySelector("[data-rive-asset] .ewl-rive-math__stage");
          return s && s.dataset.rive && s.dataset.rive !== "waiting";
        });
      },
      null,
      { timeout: 6000 },
    )
    .catch(() => {});
}

export async function wrongCheck(page, item) {
  // a wrong setting through the real controls, then the page's own Check button
  const root = await page.evaluate((id) => {
    const rt = window.StudioRT?.api;
    if (rt?.sections) {
      for (const [s, sec] of rt.sections.entries()) {
        const index = sec.items.findIndex((it) => it.id === id);
        if (index >= 0) {
          rt.state.idx[s + 1] = index;
          rt.selectTab(s + 1);
          rt.render(s + 1);
          return `#stage-${s + 1}`;
        }
      }
    }
    document.getElementById("tab-4")?.click();
    const el = [...document.querySelectorAll("#u4-lab-host .lab-embed-item")].find((n) =>
      n.querySelector(".lab-model"),
    );
    if (el) el.setAttribute("data-sweep-root", "1");
    return el ? '[data-sweep-root="1"]' : null;
  }, item.id);
  if (!root) return { checked: false };
  await page
    .waitForFunction(
      (r) =>
        !!document.querySelector(`${r} .lab-model`)?.shadowRoot?.querySelector("[data-control]"),
      root,
      {
        timeout: 15000,
      },
    )
    .catch(() => {});
  const goal = item.goal || {};
  const type = goalType(goal);
  let idx = 0;
  let value;
  if (type === "target") {
    const sols = targetSolutions(item.model, goal);
    idx = goal.free;
    value = settingsOf(item.model, goal.free).find(
      (v) => !sols.includes(v) && v !== item.model.values[goal.free],
    );
  } else if (type === "match") {
    idx = Number(Object.keys(goal.match)[0]);
    value = settingsOf(item.model, idx).find(
      (v) => v !== goal.match[idx] && v !== item.model.values[idx],
    );
  } else {
    idx = 1;
    value = settingsOf(item.model, 1).find((v) => v !== item.model.values[1]);
  }
  if (value === undefined) return { checked: false };
  await page.evaluate(
    ({ root, idx, value }) => {
      const input = document
        .querySelector(`${root} .lab-model`)
        .shadowRoot.querySelector(`[data-control="${idx}"]`);
      input.value = String(value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    { root, idx, value },
  );
  const btn = page.locator(`${root} [data-check-lab]`);
  if (!(await btn.count())) return { checked: false };
  await btn.click().catch(() => {});
  await page.waitForTimeout(400);
  const feedback = (
    await page
      .locator(`${root} .item-fb`)
      .innerText()
      .catch(() => "")
  ).trim();
  return { checked: true, feedback };
}

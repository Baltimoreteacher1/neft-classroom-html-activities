// The parts of a Learning Lab that come from data/math-studio/plus: Help me, MSTAR Practice and Games,
// driven the way a student drives them. Used by tools/verify-math-studio-browser.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./curriculum-source.mjs";

const plusOf = (id) =>
  JSON.parse(
    readFileSync(join(REPO_ROOT, `math/studio/${id}/index.html`), "utf8").match(
      /<script type="application\/json" id="ms-plus">([\s\S]*?)<\/script>/,
    )[1],
  );

/** Help me, MSTAR at both levels (a wrong answer, then the right one) and the games shelf. */
export async function plusPath(page, id, { ok, fail }) {
  const plus = plusOf(id);
  await page.click("#ms-help-open");
  ok(
    (await page.$eval("#ms-help", (el) => (el.hidden ? "" : el.innerText))).length > 80,
    id,
    "Help me did not open",
  );
  await page.click("[data-help-close]");
  const check = ".mt-actions [data-check]";
  for (const level of ["regular", "challenge"]) {
    await page.click(`.ms-levels [data-level="${level}"]`);
    ok(
      (await page.getAttribute(`.ms-levels [data-level="${level}"]`, "aria-pressed")) === "true",
      id,
      `level switch does not show ${level}`,
    );
    await page.click('.ms-stagebar [data-stage-link="mstar"]');
    const items = plus.mstar?.[level] || [];
    ok(items.length === 4, id, `MSTAR ${level} has ${items.length} questions`);
    for (const [i, item] of items.entries()) {
      await page.click(`.mt-dots [data-go="${i}"]`);
      const words = (await page.innerText(".mt-card")).length;
      ok(words > 40, id, `MSTAR ${item.id} is empty`);
      if (item.kind === "tool")
        ok(await page.$(".mt-card .vt-head"), id, `MSTAR ${item.id}: the model did not draw`);
      if (item.kind !== "mc") continue;
      await page.check(`.mt-choice input[value="${(item.correct + 1) % 4}"]`);
      await page.click(check);
      ok(await page.$(".mt-fb .mt-no"), id, `MSTAR ${item.id}: no feedback on a wrong answer`);
      await page.check(`.mt-choice input[value="${item.correct}"]`);
      await page.click(check);
      ok(
        (await page.getAttribute(`.mt-dots [data-go="${i}"]`, "data-done")) === "true",
        id,
        `MSTAR ${item.id}: the right answer was not accepted`,
      );
    }
    await page.click('.ms-stagebar [data-stage-link="games"]');
    const rounds = (plus.game?.[level] || []).length;
    ok(rounds === 8 && (await page.$("[data-play-skill]")), id, `no skill game for ${level}`);
  }
  ok((await page.$$("a[data-play]")).length >= 1, id, "no arcade game on the shelf");
  await page.click("[data-play-skill]");
  await page
    .waitForSelector("[data-games-stage] button", { timeout: 8000 })
    .catch(() => fail(id, "the skill game did not start"));
  await page.click("[data-games-back]");
  ok(await page.$eval("[data-games-shelf]", (el) => !el.hidden), id, "no way back to the games");
  await page.click('.ms-levels [data-level="regular"]');
}

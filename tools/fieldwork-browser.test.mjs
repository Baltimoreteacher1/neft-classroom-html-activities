// Both sites use the same static modules. CI serves those bytes through Playwright
// routing. Local integration runs can point to each checkout's built page.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { games } from "../curriculum/fieldwork/quests.js";

const targets = {
  Math: process.env.FIELDWORK_MATH_URL || "http://island.invalid/curriculum/fieldwork/",
  Language:
    process.env.FIELDWORK_LANGUAGE_URL || "http://island.invalid/language-adventures/fieldwork/",
};

async function play(page, site, url) {
  const bank = games.filter((g) => g.site === site);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.setDefaultTimeout(4500);
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true });
  });
  const saveKey = "fieldwork.v1." + site;
  const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), saveKey);
  const click = (a, i) =>
    page
      .locator('.panel [data-act="' + a + '"]' + (i === undefined ? "" : '[data-i="' + i + '"]'))
      .click();
  const open = (i) => page.locator('.panel .list [data-act="go"][data-i="' + i + '"]').click();
  const visible = async (t) => {
    await page.getByText(t, { exact: true }).first().waitFor({ state: "visible" });
  };
  async function submit(s) {
    const labels = s.parts.split("|");
    if (s.kind === "listen" || s.kind === "order") {
      let rest = s.answer + " ";
      while (rest) {
        const ix = labels.findIndex((l) => l && rest.startsWith(l + " "));
        assert.ok(ix >= 0);
        await click("tile", ix);
        rest = rest.slice(labels[ix].length + 1);
        labels[ix] = "";
      }
    } else if (s.kind === "choice") await click("pick", labels.indexOf(s.answer));
    else if (s.kind === "point" || s.kind === "graph") await click("point", s.answer);
    else if (s.kind === "mix" || s.kind === "plot") {
      for (const [i, n] of s.answer.split(" ").entries())
        for (let k = 0; k < Number(n); k++) await click("plus", i);
    } else {
      const value =
        s.kind === "write"
          ? s.answer.startsWith("seal")
            ? "The seal swam to the pier."
            : "A falcon dove toward the nest."
          : s.answer;
      await page.locator("#draft").fill(value);
    }
    await click("check");
  }
  if (site === "Math") {
    const catalogue = await readFile(
      new URL("../curriculum/units/index.html", import.meta.url),
      "utf8",
    );
    assert.equal(catalogue.split('href="/curriculum/fieldwork/?unit=').length - 1, 8);
    for (const game of bank) {
      const launch = "/curriculum/fieldwork/?unit=" + game.unit;
      const start = catalogue.indexOf('href="/lessons/' + game.lesson + '/"');
      assert.ok(start >= 0);
      assert.ok(
        catalogue
          .slice(start, catalogue.indexOf("</details>", start))
          .includes('href="' + launch + '"'),
      );
      await page.goto(new URL(launch, url).href);
      await visible(game.title);
      assert.equal(await page.locator(".paint svg").count(), 1);
    }
    await page.goto(new URL("/curriculum/fieldwork/?unit=10", url).href);
    await page.locator(".panel .list").waitFor();
  }
  await page.goto(url);
  await page.locator(".panel .list").waitFor();
  for (const [id, g] of bank.entries()) {
    await page.evaluate((k) => {
      localStorage.clear();
      localStorage.setItem(k, "{broken");
    }, saveKey);
    await page.reload();
    await open(id);
    await visible(g.title);
    await click("accept", 0);
    await click("scan");
    if (g.unit === "Listening") {
      await click("speak");
      const transcript = page.locator(".transcript");
      assert.ok(await transcript.evaluate((el) => el.open));
      assert.ok((await transcript.innerText()).includes(g.clue));
    }
    await click("hint");
    await visible(g.steps[0].hint);
    const first = g.steps[0];
    if (first.kind === "order") await click("tile", 0);
    if (first.kind === "number") await page.locator("#draft").fill("99");
    if (first.kind === "point" || first.kind === "graph") await click("point", "0 0");
    if (first.kind === "choice")
      await click(
        "pick",
        first.parts.split("|").findIndex((x) => x !== first.answer),
      );
    await click("check");
    await visible(g.steps[0].repair);
    if (first.kind === "order") await click("undo");
    await submit(g.steps[0]);
    assert.equal((await saved()).records[id].step, 1);
    await page.reload();
    await open(id);
    await visible(g.steps[1].prompt);
    await submit(g.steps[1]);
    await click("material", 0);
    await click("craft");
    assert.equal((await saved()).records[id].stage, "craft");
    await click("material", 1);
    await click("craft");
    await click("place", 3);
    assert.equal((await saved()).records[id].stage, "place");
    await click("place", 0);
    await submit(g.steps[2]);
    const d = await saved();
    assert.equal(d.records[id].done, true);
    assert.deepEqual(d.records[id].tries, [2, 1, 1]);
    assert.equal(d.records[id].help[0], true);
    assert.equal(d.lots[0].id, id);
    await visible(site + " expeditions · " + g.reward + " shells");
    await page.reload();
    await open(id);
    await visible(site + " expeditions · " + g.reward + " shells");
    await click("replay");
    await click("accept", 1);
    await click("scan");
    await submit(g.steps[0]);
    await click("material", 0);
    await click("material", 1);
    await click("craft");
    await click("place", 1);
    await submit(g.steps[1]);
    await submit(g.steps[2]);
    await visible(site + " expeditions · " + g.reward + " shells");
    assert.equal((await saved()).records[id].done, true);
    assert.deepEqual(errors, []);
    console.log("PASS", site, g.title);
  }
}
const browser = await chromium.launch();
try {
  await Promise.all(
    Object.entries(targets).map(async ([site, url]) => {
      const page = await browser.newPage();
      try {
        await page.route("http://island.invalid/**", async (route) => {
          const file = new URL(route.request().url()).pathname.split("/").pop() || "index.html";
          if (!/^[a-z]+\.(js|css|html)$/.test(file)) return route.fulfill({ status: 204 });
          const body = await readFile(new URL("../curriculum/fieldwork/" + file, import.meta.url));
          const contentType = file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".css")
              ? "text/css"
              : "text/html";
          await route.fulfill({ body, contentType: contentType + "; charset=utf-8" });
        });
        await play(page, site, url);
      } catch (err) {
        console.error(
          site,
          await page
            .locator(".panel")
            .innerText({ timeout: 500 })
            .catch(() => ""),
        );
        throw err;
      } finally {
        await page.close();
      }
    }),
  );
} finally {
  await browser.close();
}

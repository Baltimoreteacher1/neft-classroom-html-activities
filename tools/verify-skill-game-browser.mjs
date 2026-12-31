#!/usr/bin/env node
// Drives the Learning Lab skill game (assets/math-studio/skill-game) in Chromium with real page styles.
//   node tools/verify-skill-game-browser.mjs [--base URL] [--shots DIR] [--only name]
// Starts its own server unless --base names one. Serves a virtual harness page on the base origin, so nothing extra is added to the site. Use --only to run one part.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { serveRepo } from "./lib/serve-repo.mjs";

const r = (id, q, qEs, a, aEs, wrong, why, whyEs, verify, figure) => ({
  id,
  q,
  qEs,
  a,
  ...(aEs ? { aEs } : {}),
  wrong: wrong.map(([t, w, wEs, tEs]) => ({ t, ...(tEs ? { tEs } : {}), why: w, whyEs: wEs })),
  why,
  whyEs,
  verify,
  ...(figure ? { figure } : {}),
});
const line = (min, max, ...values) => ({
  kind: "numberLine",
  min,
  max,
  step: 1,
  points: values.map((value) => ({ value, text: String(value).replace("-", "−") })),
});

/** Sample rounds for the harness and the tests: 7-4 compares integers, 6-1 divides fractions. */
export const SAMPLES = {
  "7-4": {
    unit: 7,
    title: "Compare and Order Integers",
    rounds: [
      r(
        "g1",
        "Which number is greater?",
        "¿Qué número es mayor?",
        "-2",
        "",
        [
          [
            "-6",
            "-6 is farther left than -2, so it is less.",
            "-6 está más a la izquierda que -2, así que es menor.",
          ],
          [
            "-9",
            "-9 is the farthest left of the four numbers.",
            "-9 es el número más a la izquierda de los cuatro.",
          ],
          [
            "-5",
            "-5 is to the left of -2, so it is less.",
            "-5 está a la izquierda de -2, así que es menor.",
          ],
        ],
        "-2 is the farthest right, so it is the greatest.",
        "-2 está más a la derecha, así que es el mayor.",
        ["-2 > -5", "-2 > -6", "-2 > -9"],
        line(-10, 1, -9, -6, -5, -2),
      ),
      r(
        "g2",
        "Which sentence is true?",
        "¿Qué oración es verdadera?",
        "-7 < -3",
        "",
        [
          [
            "-7 > -3",
            "-7 is left of -3, so -7 is less, not greater.",
            "-7 está a la izquierda de -3, así que es menor, no mayor.",
          ],
          [
            "-3 < -7",
            "-3 is right of -7, so -3 is greater.",
            "-3 está a la derecha de -7, así que -3 es mayor.",
          ],
          [
            "-3 = -7",
            "They are two different points on the number line.",
            "Son dos puntos distintos en la recta numérica.",
          ],
        ],
        "-7 is farther left on the number line, so it is less than -3.",
        "-7 está más a la izquierda en la recta numérica, así que es menor que -3.",
        ["-7 < -3"],
      ),
      r(
        "g3",
        "Which temperature is colder than -4°F?",
        "¿Qué temperatura es más fría que -4 °F?",
        "-8°F",
        "",
        [
          [
            "-1°F",
            "-1 is to the right of -4, so it is warmer.",
            "-1 está a la derecha de -4, así que es más cálida.",
          ],
          [
            "0°F",
            "0 is greater than every negative number.",
            "0 es mayor que todos los números negativos.",
          ],
          [
            "4°F",
            "4 is positive, so it is warmer than -4.",
            "4 es positivo, así que es más cálida que -4.",
          ],
        ],
        "-8 is less than -4, so -8°F is colder.",
        "-8 es menor que -4, así que -8 °F es más fría.",
        ["-8 < -4"],
      ),
      r(
        "g4",
        "Which list goes from least to greatest?",
        "¿Qué lista va de menor a mayor?",
        "-5, -1, 3",
        "",
        [
          [
            "-1, -5, 3",
            "-5 is less than -1, so -5 comes first.",
            "-5 es menor que -1, así que -5 va primero.",
          ],
          [
            "3, -1, -5",
            "This list goes from greatest to least.",
            "Esta lista va de mayor a menor.",
          ],
          [
            "-1, 3, -5",
            "-5 is the least, so it cannot be last.",
            "-5 es el menor, así que no puede ir al final.",
          ],
        ],
        "Read the number line from left to right: -5, then -1, then 3.",
        "Lee la recta numérica de izquierda a derecha: -5, luego -1, luego 3.",
        ["-5 < -1", "-1 < 3"],
        line(-6, 4, -5, -1, 3),
      ),
      r(
        "g5",
        "A fish is at -12 m. Which depth is above the fish?",
        "Un pez está a -12 m. ¿Qué profundidad está arriba del pez?",
        "-10 m",
        "",
        [
          [
            "-15 m",
            "-15 is less than -12, so it is deeper.",
            "-15 es menor que -12, así que está más abajo.",
          ],
          ["-13 m", "-13 is one meter below the fish.", "-13 está un metro debajo del pez."],
          ["-20 m", "-20 is the deepest choice.", "-20 es la opción más profunda."],
        ],
        "-10 is greater than -12, so it is higher in the water.",
        "-10 es mayor que -12, así que está más arriba en el agua.",
        ["-10 > -12"],
      ),
      r(
        "g6",
        "Which number is between -6 and -2?",
        "¿Qué número está entre -6 y -2?",
        "-4",
        "",
        [
          ["-7", "-7 is to the left of -6.", "-7 está a la izquierda de -6."],
          ["-1", "-1 is to the right of -2.", "-1 está a la derecha de -2."],
          [
            "4",
            "4 is positive. It is to the right of 0.",
            "4 es positivo. Está a la derecha de 0.",
          ],
        ],
        "-4 is right of -6 and left of -2.",
        "-4 está a la derecha de -6 y a la izquierda de -2.",
        ["-6 < -4", "-4 < -2"],
      ),
      r(
        "g7",
        "Order from greatest to least: -8, 2, 0, -3",
        "Ordena de mayor a menor: -8, 2, 0, -3",
        "2, 0, -3, -8",
        "",
        [
          [
            "-8, -3, 0, 2",
            "This list goes from least to greatest.",
            "Esta lista va de menor a mayor.",
          ],
          [
            "2, 0, -8, -3",
            "-3 is greater than -8, so -3 comes first.",
            "-3 es mayor que -8, así que -3 va primero.",
          ],
          [
            "-8, 2, -3, 0",
            "Start with the number farthest right, which is 2.",
            "Empieza con el número más a la derecha, que es 2.",
          ],
        ],
        "Read the number line from right to left: 2, 0, -3, -8.",
        "Lee la recta numérica de derecha a izquierda: 2, 0, -3, -8.",
        ["2 > 0", "0 > -3", "-3 > -8"],
      ),
      r(
        "g8",
        "Maya has -$9. Leo has -$14. Omar has -$11. Who owes the most?",
        "Maya tiene -$9. Leo tiene -$14. Omar tiene -$11. ¿Quién debe más?",
        "Leo",
        "",
        [
          [
            "Maya",
            "-9 is the closest to 0, so Maya owes the least.",
            "-9 es el más cercano a 0, así que Maya debe menos.",
          ],
          ["Omar", "Omar owes $11, but Leo owes $14.", "Omar debe $11, pero Leo debe $14."],
          [
            "All owe the same",
            "-9, -11 and -14 are three different amounts.",
            "-9, -11 y -14 son tres cantidades distintas.",
            "Todos deben igual",
          ],
        ],
        "-14 is the least number, so Leo owes the most.",
        "-14 es el número menor, así que Leo debe más.",
        ["-14 < -11", "-11 < -9"],
      ),
    ],
  },
  "6-1": {
    unit: 6,
    title: "Divide Fractions",
    rounds: [
      r(
        "g1",
        "How many 1/4s are in 3/4?",
        "¿Cuántos 1/4 hay en 3/4?",
        "3",
        "",
        [
          [
            "4",
            "4 fourths make 1 whole. You have 3 fourths.",
            "4 cuartos forman 1 entero. Tienes 3 cuartos.",
          ],
          [
            "3/16",
            "3/16 is what you get when you multiply.",
            "3/16 es lo que obtienes al multiplicar.",
          ],
          [
            "1/3",
            "1/3 comes from dividing in the other order.",
            "1/3 sale de dividir en el otro orden.",
          ],
        ],
        "3/4 is three pieces of 1/4.",
        "3/4 son tres partes de 1/4.",
        ["3/4 / (1/4) = 3"],
      ),
      r(
        "g2",
        "Find 1/2 ÷ 1/8.",
        "Halla 1/2 ÷ 1/8.",
        "4",
        "",
        [
          [
            "1/16",
            "1/16 is 1/2 times 1/8. Divide instead.",
            "1/16 es 1/2 por 1/8. Divide en su lugar.",
          ],
          ["1/4", "1/4 is 1/8 ÷ 1/2. The order matters.", "1/4 es 1/8 ÷ 1/2. El orden importa."],
          ["8", "8 eighths make 1 whole, not 1/2.", "8 octavos forman 1 entero, no 1/2."],
        ],
        "1/2 is the same as 4/8, so four 1/8 pieces fit.",
        "1/2 es igual a 4/8, así que caben cuatro partes de 1/8.",
        ["1/2 / (1/8) = 4"],
      ),
      r(
        "g3",
        "Which is the same as 2/3 ÷ 4/5?",
        "¿Cuál es igual a 2/3 ÷ 4/5?",
        "2/3 × 5/4",
        "",
        [
          [
            "3/2 × 4/5",
            "Flip the second fraction, not the first.",
            "Invierte la segunda fracción, no la primera.",
          ],
          [
            "2/3 × 4/5",
            "Change 4/5 to its reciprocal too.",
            "Cambia también 4/5 por su recíproco.",
          ],
          ["3/2 × 5/4", "Only the divisor is flipped.", "Solo se invierte el divisor."],
        ],
        "To divide, multiply by the reciprocal of 4/5, which is 5/4.",
        "Para dividir, multiplica por el recíproco de 4/5, que es 5/4.",
        ["2/3 / (4/5) = 2/3 * 5/4"],
      ),
      r(
        "g4",
        "Find 3/5 ÷ 2/5.",
        "Halla 3/5 ÷ 2/5.",
        "1 1/2",
        "",
        [
          [
            "6/25",
            "6/25 is the product, not the quotient.",
            "6/25 es el producto, no el cociente.",
          ],
          [
            "2/3",
            "2/3 is 2/5 ÷ 3/5. The order is reversed.",
            "2/3 es 2/5 ÷ 3/5. El orden está al revés.",
          ],
          ["1/5", "1/5 is 3/5 minus 2/5.", "1/5 es 3/5 menos 2/5."],
        ],
        "3 fifths ÷ 2 fifths is 3 ÷ 2, which is 1 1/2.",
        "3 quintos ÷ 2 quintos es 3 ÷ 2, que es 1 1/2.",
        ["3/5 / (2/5) = 1 + 1/2"],
      ),
      r(
        "g5",
        "A ribbon is 5/6 yard. Each bow uses 1/12 yard. How many bows?",
        "Una cinta mide 5/6 de yarda. Cada moño usa 1/12 de yarda. ¿Cuántos moños?",
        "10 bows",
        "10 moños",
        [
          [
            "5 bows",
            "Change 5/6 to twelfths first. It is 10/12.",
            "Primero cambia 5/6 a doceavos. Es 10/12.",
            "5 moños",
          ],
          [
            "12 bows",
            "12 bows would use a whole yard.",
            "12 moños usarían una yarda entera.",
            "12 moños",
          ],
          [
            "6 bows",
            "6 is the denominator, not the number of bows.",
            "6 es el denominador, no el número de moños.",
            "6 moños",
          ],
        ],
        "5/6 is 10/12, so there are ten 1/12 pieces.",
        "5/6 es 10/12, así que hay diez partes de 1/12.",
        ["5/6 / (1/12) = 10"],
      ),
      r(
        "g6",
        "Find 4 ÷ 2/3.",
        "Halla 4 ÷ 2/3.",
        "6",
        "",
        [
          ["2 2/3", "2 2/3 is 4 times 2/3.", "2 2/3 es 4 por 2/3."],
          [
            "12",
            "12 is how many 1/3s are in 4. Now make groups of 2.",
            "12 es cuántos 1/3 hay en 4. Ahora forma grupos de 2.",
          ],
          ["1/6", "1/6 is 2/3 ÷ 4.", "1/6 es 2/3 ÷ 4."],
        ],
        "4 × 3/2 is 12/2, which is 6.",
        "4 × 3/2 es 12/2, que es 6.",
        ["4 / (2/3) = 6"],
      ),
      r(
        "g7",
        "Find 7/8 ÷ 1/4.",
        "Halla 7/8 ÷ 1/4.",
        "3 1/2",
        "",
        [
          ["7/32", "7/32 is 7/8 times 1/4.", "7/32 es 7/8 por 1/4."],
          ["2/7", "2/7 is the answer upside down.", "2/7 es la respuesta al revés."],
          [
            "7",
            "7 is how many 1/8s fit. Each 1/4 is two of them.",
            "7 es cuántos 1/8 caben. Cada 1/4 tiene dos.",
          ],
        ],
        "7/8 × 4/1 is 28/8, which is 3 1/2.",
        "7/8 × 4/1 es 28/8, que es 3 1/2.",
        ["7/8 / (1/4) = 3 + 1/2"],
      ),
      r(
        "g8",
        "A 9/10 mile path has a sign every 3/10 mile. How many equal parts?",
        "Un sendero de 9/10 de milla tiene un letrero cada 3/10. ¿Cuántas partes iguales?",
        "3 parts",
        "3 partes",
        [
          [
            "27 parts",
            "27 is 9 times 3. Divide instead.",
            "27 es 9 por 3. Divide en su lugar.",
            "27 partes",
          ],
          [
            "6 parts",
            "6 is 9 minus 3. Divide instead.",
            "6 es 9 menos 3. Divide en su lugar.",
            "6 partes",
          ],
          [
            "1/3 part",
            "1/3 is 3/10 ÷ 9/10. The order is reversed.",
            "1/3 es 3/10 ÷ 9/10. El orden está al revés.",
            "1/3 de parte",
          ],
        ],
        "9 tenths ÷ 3 tenths is 3.",
        "9 décimos ÷ 3 décimos es 3.",
        ["9/10 / (3/10) = 3"],
      ),
    ],
  },
};
/** Longest text the contract allows, for layout checks. */
export const LONG = Array.from({ length: 8 }, (_, i) =>
  r(
    `L${i}`,
    "Which list of numbers shows 2 1/4, 3/8 and 11/12 in order from the least to the greatest?",
    "¿Qué lista muestra los números 2 1/4, 3/8 y 11/12 ordenados desde el menor hasta el mayor?",
    "3/8, 11/12, 2 1/4",
    "",
    [
      [
        "11/12, 3/8, 2 1/4",
        "3/8 is less than one half, and 11/12 is almost one whole, so 3/8 has to come first in the list.",
        "3/8 es menor que un medio y 11/12 es casi un entero, así que 3/8 tiene que ir primero en la lista.",
      ],
      [
        "2 1/4, 11/12, 3/8",
        "This list starts with the greatest number, so it goes the wrong way for this question.",
        "Esta lista empieza con el número mayor, así que va en el orden contrario al de la pregunta.",
      ],
      [
        "the lists are the same",
        "Look at the first number in each list. They are different.",
        "Mira el primer número de cada lista. Son diferentes.",
        "las listas son iguales",
      ],
    ],
    "3/8 is less than one half, 11/12 is just under one, and 2 1/4 is more than two.",
    "3/8 es menor que un medio, 11/12 es casi uno y 2 1/4 es más que dos.",
    [],
    line(-6, 4, -5, -1, 3),
  ),
);

const SHEETS = [
  "/curriculum/learning-labs/shared/lab.css",
  "/assets/math-studio/stage-bar.css",
  "/assets/math-studio/studio.css",
  "/assets/math-studio/experience.css",
  "/math/studio/figures.css",
  "/assets/math-studio/vis.css",
  "/assets/curriculum-system.css",
  "/assets/math-studio/skill-game/skill-game.css",
];
export const harnessHtml =
  () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Skill game harness</title>
${SHEETS.map((s) => `<link rel="stylesheet" href="${s}">`).join("")}<script src="/assets/lib/stacked-fractions.js" defer></script></head>
<body class="ms curriculum-product"><main style="max-width:1130px;margin:0 auto;padding:0 8px;box-sizing:content-box"><h1 style="font-size:20px;margin:6px 0">Lesson</h1><h2 class="sr-only">Games</h2><div id="host"></div></main></body></html>`;

/** Mounts the game in the page. opts: { lesson | rounds, unit, lang, saved, activeRun, hidden, seed } */
export async function mountIn(page, opts = {}) {
  const sample = SAMPLES[opts.lesson || "7-4"];
  await page.evaluate(
    async ({ sample, opts, rounds }) => {
      const [{ mountSkillGame }, { figureMarkup }] = await Promise.all([
        import("/assets/math-studio/skill-game/index.mjs"),
        import("/engine/core/small-group-build-figures.js"),
      ]);
      const host = document.getElementById("host");
      host.style.display = opts.hidden ? "none" : "";
      window.lang = opts.lang || "en";
      window.saves = [];
      window.activeRuns = [];
      window.exits = 0;
      window.rounds = rounds;
      window.game = mountSkillGame(host, {
        lesson: opts.lesson || "7-4",
        unit: opts.unit || sample.unit,
        title: sample.title,
        level: "regular",
        rounds,
        seed: opts.seed || 11,
        lang: () => window.lang,
        saved: opts.saved ?? null,
        activeRun: opts.activeRun ?? null,
        onSave: (d) => window.saves.push(d),
        onRunSave: (d) => window.activeRuns.push(d),
        onExit: () => {
          window.exits += 1;
        },
        renderFigure: (round) => round.figureHtml ?? figureMarkup(round.figure),
      });
    },
    { sample, opts, rounds: opts.rounds || sample.rounds },
  );
}
/** The place (0-3) of the right answer, or of a wrong one that is still open. */
export async function placeOf(page, right, rounds) {
  return page.evaluate(
    ({ right, rounds }) => {
      const plain = (s) => s.replace(/−/g, "-").replace(/\s+/g, " ").trim();
      const q = plain(document.querySelector(".sg-q h3").textContent);
      const round = rounds.find((x) => [x.q, x.qEs].map(plain).includes(q));
      const keys = [round.a, round.aEs || round.a].map(plain);
      return [...document.querySelectorAll(".sg-a")].findIndex((el) => {
        const isKey = keys.includes(plain(el.querySelector(".sg-plate > span").textContent));
        return !el.classList.contains("is-shut") && isKey === right;
      });
    },
    { right, rounds },
  );
}

const ready = (page, phase) =>
  page.waitForSelector(`.sg[data-phase="${phase}"]`, { timeout: 20000 });
/** Plays one run to the end screen. how: "mouse" | "keys"; misses: how many first tries go wrong. */
export async function playRun(page, { mode, how = "mouse", rounds, misses = 0, shot = null }) {
  const press = (k) => page.keyboard.press(k);
  if (how === "keys") {
    await page.focus(`[data-k="${mode}"]`);
    await press("Enter");
  } else await page.click(`[data-k="${mode}"]`);
  let turn = 0;
  for (; turn < 40; turn += 1) {
    await ready(page, "ask");
    if (mode === "duel") {
      if (how === "mouse" && (await page.locator("[data-k=use]").count()))
        await page.click("[data-k=use]");
      if (
        turn % 2 &&
        how === "mouse" &&
        !(await page.locator('[data-k="move-charge"][aria-disabled]').count())
      )
        await page.click('[data-k="move-charge"]');
    }
    const wrong = turn < misses * 2 && turn % 2 === 0;
    const place = await placeOf(page, !wrong, rounds);
    if (shot && turn === 3) {
      await page.waitForTimeout(1300);
      await shot("ask");
    }
    if (how === "keys") {
      if (turn % 2) await press(String(place + 1));
      else {
        await page.focus(".sg-q");
        await press("ArrowRight");
        for (let i = 0; i < 6; i += 1) {
          const at = await page.evaluate(() => Number(document.activeElement.dataset.v));
          if (at === place) break;
          const cols = await page.evaluate(() => {
            const a = [...document.querySelectorAll(".sg-a")];
            return a.filter((x) => x.offsetTop === a[0].offsetTop).length;
          });
          await press(
            Math.floor(place / cols) > Math.floor(at / cols)
              ? "ArrowDown"
              : Math.floor(place / cols) < Math.floor(at / cols)
                ? "ArrowUp"
                : place > at
                  ? "ArrowRight"
                  : "ArrowLeft",
          );
        }
        await press("Enter");
      }
    } else await page.locator(".sg-a").nth(place).click();
    if (shot && turn === 3) {
      await page.waitForTimeout(560);
      await shot("act");
    }
    await ready(page, "card");
    if (shot && (turn === 0 || turn === 3)) {
      await page.waitForTimeout(400);
      await shot(turn ? "right" : "wrong");
    }
    if (await page.locator(".sg-specials").count()) {
      const s = ["reveal", "shield", "double"][turn % 3];
      if (how === "keys") {
        await page.focus(`[data-k="${s}"]`);
        await press("Enter");
      } else await page.click(`[data-k="${s}"]`);
    }
    if (how === "keys") await press("Enter");
    else await page.click('[data-k="next"]');
    if (await page.evaluate(() => document.querySelector(".sg").dataset.screen === "end")) break;
  }
  if (shot) {
    await page.waitForTimeout(1900);
    await shot("end");
  }
  return turn + 1;
}

async function main() {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : fallback;
  };
  const given = arg("--base", "");
  const own = given ? null : await serveRepo();
  const base = given || own.base;
  const shots = arg("--shots", "");
  const only = arg("--only", "");
  if (shots) mkdirSync(shots, { recursive: true });
  const { chromium } = await import("playwright");
  const Axe = await import("@axe-core/playwright").then(
    (m) => m.default,
    () => null,
  );
  const browser = await chromium.launch();
  let failed = 0;
  const ok = (name, pass, note = "") => {
    if (!pass) failed += 1;
    console.log(`${pass ? "ok  " : "FAIL"} ${name}${note ? `  ${note}` : ""}`);
  };

  async function open(
    { width = 1366, height = 650, reduced = false, touch = false } = {},
    from = browser,
  ) {
    const ctx = await from.newContext({
      viewport: { width, height },
      reducedMotion: reduced ? "reduce" : "no-preference",
      hasTouch: touch,
    });
    const page = await ctx.newPage();
    page.problems = [];
    page.on("pageerror", (e) => page.problems.push(e.message));
    page.on("console", (m) => m.type() === "error" && page.problems.push(m.text()));
    await page.route("**/__skill-game", (route) =>
      route.fulfill({ contentType: "text/html", body: harnessHtml() }),
    );
    // The site's font files are not part of every checkout, and the game does not depend on them.
    await page.route("**/assets/fonts/**", (route) =>
      route.fulfill({ contentType: "text/css", body: "" }),
    );
    await page.goto(`${base}/__skill-game`);
    return page;
  }
  const snap = (page, name) =>
    shots ? page.locator("#host").screenshot({ path: `${shots}/${name}.png` }) : null;
  const layout = (page) =>
    page.evaluate(() => {
      const seen = (el) => {
        const b = el.getBoundingClientRect();
        return b.width && getComputedStyle(el).visibility !== "hidden" ? b : null;
      };
      const root = document.querySelector(".sg").getBoundingClientRect();
      const small = [...document.querySelectorAll(".sg button")]
        .filter((el) => {
          const b = seen(el);
          return b && (b.width < 43.5 || b.height < 43.5);
        })
        .map((el) => el.dataset.k || el.dataset.do);
      const parts = [
        ...document.querySelectorAll(
          ".sg button, .sg-q, .sg-card, .sg-panel, .sg-plate, .sg-power, .sg-meter",
        ),
      ].filter((el) => seen(el) && !el.closest(".sg-review"));
      const out = parts
        .filter((el) => {
          const b = seen(el);
          return b.left < root.left - 1 || b.right > root.right + 1 || b.bottom > root.bottom + 1;
        })
        .map((el) => el.className);
      const cut = parts
        .filter(
          (el) => el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== "auto",
        )
        .map((el) => el.className);
      const q = seen(document.querySelector(".sg-q") || document.body);
      const over = document.querySelector(".sg-q")
        ? parts
            .filter(
              (el) =>
                el.matches(".sg-a, .sg-move, .sg-card, .sg-power") &&
                seen(el).top < q.bottom - 1 &&
                seen(el).left < q.right &&
                seen(el).right > q.left,
            )
            .map((el) => el.className)
        : [];
      return {
        small,
        out,
        cut,
        over,
        wide: document.documentElement.scrollWidth > innerWidth,
        height: Math.round(root.height),
      };
    });
  const checkLayout = async (page, name, max = 0) => {
    // Answers pop in from 40% size over about a second. Measure them once they have landed, not mid-pop.
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((x) => Number.isFinite(x.effect?.getComputedTiming().endTime))
          .map((x) => x.finished.catch(() => null)),
      ),
    );
    const l = await layout(page);
    ok(
      `layout ${name}`,
      !l.small.length &&
        !l.out.length &&
        !l.cut.length &&
        !l.over.length &&
        !l.wide &&
        (!max || l.height <= max),
      JSON.stringify(l),
    );
  };
  const axe = async (page, name) => {
    if (!Axe) {
      console.log("skip axe (not installed)");
      return;
    }
    const found = await new Axe({ page })
      .include("#host")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    ok(
      `axe ${name}`,
      found.violations.length === 0,
      found.violations
        .map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary}`)
        .join(" | "),
    );
  };
  const quiet = (page, name) =>
    ok(`console ${name}`, page.problems.length === 0, page.problems.join(" | "));

  const checks = {
    async resume() {
      const page = await open();
      const { rounds } = SAMPLES["7-4"];
      await mountIn(page);
      await page.click('[data-k="build"]');
      await ready(page, "ask");
      await page.keyboard.press(String((await placeOf(page, false, rounds)) + 1));
      await ready(page, "card");
      const saved = await page.evaluate(() => window.activeRuns.at(-1));
      ok(
        "missed answer checkpoint saved locally",
        saved?.phase === "card" && saved.run.tried.length === 1,
      );
      await page.reload();
      await mountIn(page, { activeRun: saved });
      ok(
        "saved question is offered on the game picker",
        (await page.locator("[data-k=resume]").count()) === 1,
      );
      await page.click("[data-k=resume]");
      await ready(page, "card");
      ok(
        "resume restores the same question and feedback",
        (await page.locator(".sg-q h3").textContent()) === rounds[0].q &&
          (await page.locator(".sg-card").innerText()).includes("Not"),
      );
      await page.click(".sg-card [data-main]");
      await ready(page, "ask");
      ok(
        "resume keeps the missed answer disabled",
        (await page.locator(".sg-a.is-shut").count()) === 1,
      );
      await page.reload();
      await mountIn(page, { activeRun: saved });
      await page.click("[data-k=resume]");
      await page.click(".sg-card [data-main]");
      await page.keyboard.press(String((await placeOf(page, true, rounds)) + 1));
      await ready(page, "card");
      await page.click(".sg-card [data-main]");
      while (!(await page.evaluate(() => document.querySelector(".sg").dataset.screen === "end"))) {
        await ready(page, "ask");
        await page.keyboard.press(String((await placeOf(page, true, rounds)) + 1));
        await ready(page, "card");
        await page.click(".sg-card [data-main]");
      }
      ok(
        "completed game clears the active checkpoint",
        await page.evaluate(() => window.activeRuns.at(-1) === null),
      );
      quiet(page, "resume");
      await page.context().close();
    },
    async mouse() {
      const page = await open();
      const { rounds } = SAMPLES["7-4"];
      await mountIn(page);
      await page.waitForTimeout(500);
      await snap(page, "pick");
      await checkLayout(page, "picker", 521);
      await axe(page, "picker");
      for (const mode of ["flight", "duel", "build"]) {
        const turns = await playRun(page, {
          mode,
          rounds,
          misses: 1,
          shot: (n) => snap(page, `${mode}-${n}`),
        });
        const last = await page.evaluate(() => window.saves.at(-1));
        ok(
          `mouse ${mode} with a miss`,
          turns === 10 && last.best.regular[mode] === 3,
          `${turns} answers, saved ${JSON.stringify(last)}`,
        );
        ok(`review ${mode}`, (await page.locator(".sg-review li").count()) === 1);
        await checkLayout(page, `${mode} end`, 521);
        await axe(page, `${mode} end`);
        await page.click('[data-k="other"]');
      }
      quiet(page, "mouse");
      await page.context().close();
    },
    async keys() {
      const page = await open();
      const { rounds } = SAMPLES["6-1"];
      await mountIn(page, { lesson: "6-1" });
      for (const mode of ["flight", "duel", "build"]) {
        const turns = await playRun(page, { mode, how: "keys", rounds, misses: 1 });
        ok(
          `keyboard ${mode}`,
          turns === 10 && (await page.evaluate(() => document.activeElement?.dataset.k === "end")),
          `${turns} answers`,
        );
        await page.keyboard.press("Escape");
        ok(
          `Escape returns to the picker from ${mode}`,
          await page.evaluate((m) => document.activeElement?.dataset.k === m, mode),
        );
      }
      await page.focus('[data-k="flight"]');
      await page.keyboard.press("Enter");
      await page.keyboard.press("1");
      await ready(page, "card");
      await page.keyboard.press("Escape");
      ok("Escape asks before stopping a run", (await page.locator(".sg-stop").count()) === 1);
      await page.keyboard.press("Escape");
      ok("Escape again keeps playing", (await page.locator(".sg-stop").count()) === 0);
      await page.keyboard.press("Escape");
      await page.click('[data-do="quit"]');
      await page.keyboard.press("Escape");
      ok("Escape on the picker exits", await page.evaluate(() => window.exits === 1));
      quiet(page, "keyboard");
      await page.context().close();
    },
    async spanish() {
      const page = await open();
      const { rounds } = SAMPLES["6-1"];
      await mountIn(page, { lesson: "6-1", lang: "es" });
      await snap(page, "es-pick");
      await playRun(page, {
        mode: "duel",
        rounds,
        misses: 1,
        shot: (n) => snap(page, `es-duel-${n}`),
      });
      await page.click('[data-k="again"]');
      await page.keyboard.press(String((await placeOf(page, false, rounds)) + 1));
      await ready(page, "card");
      const before = await page.locator(".sg-why").textContent();
      await page.evaluate(() => {
        window.lang = "en";
        window.game.setLang();
      });
      const after = await page.locator(".sg-why").textContent();
      ok(
        "language switches with a card open",
        before !== after &&
          /Not /.test(after) &&
          (await page.evaluate(
            () =>
              document.activeElement?.dataset.k === "next" &&
              document.querySelector(".sg").lang === "en" &&
              document.querySelector(".sg-n").textContent.startsWith("Question 1"),
          )),
        after,
      );
      await page.evaluate((r2) => window.game.setLevel("challenge", r2), rounds);
      ok("setLevel returns to the picker", (await page.locator(".sg-pick").count()) === 1);
      quiet(page, "Spanish");
      await page.context().close();
    },
    async reduced() {
      const page = await open({ reduced: true });
      const { rounds } = SAMPLES["7-4"];
      await mountIn(page);
      await playRun(page, { mode: "flight", rounds, shot: (n) => snap(page, `calm-${n}`) });
      const still = await page.evaluate(async () => {
        const c = document.querySelector(".sg > canvas");
        const a = c.toDataURL();
        await new Promise((f) => setTimeout(f, 500));
        return a === c.toDataURL();
      });
      ok("reduced motion holds still", still);
      ok(
        "reduced motion shows in the toggle",
        (await page.getAttribute('[data-k="calm"]', "aria-pressed")) === "true",
      );
      await page.click('[data-k="other"]');
      for (const mode of ["duel", "build"]) {
        await playRun(page, { mode, rounds });
        await page.click('[data-k="other"]');
      }
      quiet(page, "reduced motion");
      await page.context().close();
    },
    async layouts() {
      for (const [name, size] of [
        ["wide", { width: 1366, height: 650 }],
        ["tablet", { width: 800, height: 900 }],
        ["phone", { width: 390, height: 844, touch: true }],
      ]) {
        const page = await open(size);
        const max = name === "wide" ? 521 : 0;
        await mountIn(page, { rounds: LONG, lang: "es" });
        await page.waitForTimeout(400);
        await snap(page, `${name}-pick`);
        await checkLayout(page, `${name} picker`, max);
        for (const mode of ["flight", "duel", "build"]) {
          await page.click(`[data-k="${mode}"]`);
          await page.waitForTimeout(1400);
          await snap(page, `${name}-${mode}-long`);
          await checkLayout(page, `${name} ${mode} longest text`, max);
          await axe(page, `${name} ${mode}`);
          await page.keyboard.press(String((await placeOf(page, false, LONG)) + 1));
          await ready(page, "card");
          await page.waitForTimeout(400);
          await snap(page, `${name}-${mode}-card`);
          await checkLayout(page, `${name} ${mode} card`, max);
          await axe(page, `${name} ${mode} card`);
          await page.click('[data-k="back"]');
          await page.click('[data-do="quit"]');
        }
        quiet(page, name);
        await page.context().close();
      }
    },
    async phone() {
      const page = await open({ width: 390, height: 844, touch: true });
      const { rounds } = SAMPLES["7-4"];
      await mountIn(page);
      for (const mode of ["flight", "duel", "build"]) {
        await page.locator(`[data-k="${mode}"]`).tap();
        await playPhone(page, rounds);
        if (mode !== "build") {
          await page.waitForTimeout(600);
        }
        await snap(page, `phone-${mode}-end`);
        await checkLayout(page, `phone ${mode} end`);
        await page.locator('[data-k="other"]').tap();
      }
      quiet(page, "phone");
      await page.context().close();
    },
    async life() {
      const page = await open();
      const { rounds } = SAMPLES["7-4"];
      await page.evaluate(() => {
        window.frames = 0;
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (f) => {
          window.frames += 1;
          return raf(f);
        };
        window.ears = 0;
        for (const target of [window, document]) {
          const [add, del] = [
            target.addEventListener.bind(target),
            target.removeEventListener.bind(target),
          ];
          // Playwright adds its own listeners when it clicks; count only the ones from the game's files.
          const mine = () => new Error().stack.includes("/skill-game/");
          target.addEventListener = (...a) => {
            if (mine()) window.ears += 1;
            add(...a);
          };
          target.removeEventListener = (...a) => {
            if (mine()) window.ears -= 1;
            del(...a);
          };
        }
      });
      await mountIn(page, {
        hidden: true,
        saved: { v: 1, best: { regular: { flight: 9, build: 2 } }, plays: "x" },
      });
      const count = () =>
        page.evaluate(async () => {
          const a = window.frames;
          await new Promise((f) => setTimeout(f, 300));
          return window.frames - a;
        });
      ok("no frames while hidden", (await count()) === 0);
      await page.evaluate(() => {
        document.getElementById("host").style.display = "";
      });
      await page.waitForTimeout(200);
      ok(
        "frames start when shown",
        (await count()) > 3 && (await page.evaluate(() => window.ears > 0)),
      );
      ok(
        "broken saved data is cleaned",
        (await page.locator(".sg-best .sg-star.is-on").count()) === 2,
      );
      await page.evaluate(() => {
        document.body.style.paddingTop = "3000px";
      });
      await page.waitForTimeout(200);
      ok("no frames offscreen", (await count()) === 0);
      await page.evaluate(() => {
        document.body.style.paddingTop = "";
      });
      await page.click('[data-k="sound"]');
      await page.click('[data-k="flight"]');
      await page.keyboard.press(String((await placeOf(page, true, rounds)) + 1));
      // The page's language and level controls stay reachable while the stop question is open.
      for (const how of ["setLang", "setLevel"]) {
        await ready(page, "card");
        await page.keyboard.press("Escape");
        await page.waitForSelector(".sg-stop");
        await page.evaluate(
          (how) =>
            how === "setLang"
              ? window.game.setLang()
              : window.game.setLevel("regular", window.rounds),
          how,
        );
        ok(
          `${how} with the stop question open`,
          await page.evaluate(
            () => !document.querySelector(".sg-stop") && !document.querySelector(".sg-in").inert,
          ),
        );
        if (how === "setLevel") await page.click('[data-k="flight"]');
        else await page.click('[data-k="next"]');
        await ready(page, "ask");
        await page
          .locator(".sg-a")
          .nth(await placeOf(page, true, rounds))
          .click();
      }
      await page.evaluate(() => window.game.destroy());
      await page.waitForTimeout(100);
      ok(
        "destroy mid-flight leaves nothing",
        (await count()) === 0 &&
          (await page.evaluate(() => window.ears === 0 && !document.querySelector(".sg"))),
        `listeners ${await page.evaluate(() => window.ears)}`,
      );
      await mountIn(page);
      ok("mounts again", (await page.locator(".sg-pick").count()) === 1);
      quiet(page, "life cycle");
      await page.context().close();
    },
    // Real lesson sets, five questions long as in a short class, with their own figures.
    async lessons() {
      const { figureHtml } = await import("../scripts/lib/math-studio-visuals.mjs");
      const dir = new URL("../data/math-studio/plus/", import.meta.url);
      for (const [lesson, width] of [
        ["2-4", 1366],
        ["7-5", 1366],
        ["5-1", 390],
        ["7-5", 390],
      ]) {
        const file = new URL(`${lesson}.json`, dir);
        if (!existsSync(file)) continue;
        const { game } = JSON.parse(readFileSync(file, "utf8"));
        if (!game?.regular) continue;
        const drawn = (x) => (x.figure ? 0 : 1);
        const rounds = [...game.regular]
          .sort((a, b) => drawn(a) - drawn(b))
          .slice(0, 5)
          .map((x) => (x.figure ? { ...x, figureHtml: figureHtml(x.figure) } : x));
        const page = await open({ width, height: width === 390 ? 844 : 650, touch: width === 390 });
        await mountIn(page, { rounds, unit: Number(lesson.split("-")[0]) });
        const name = `lesson ${lesson} at ${width}`;
        for (const mode of width === 390 ? ["build"] : ["duel", "build"]) {
          await page.click(`[data-k="${mode}"]`);
          for (let i = 0; i < 5; i += 1) {
            await ready(page, "ask");
            if (mode === "duel" && i === 0)
              ok(
                `${name} power fits five questions`,
                (await page.locator(".sg-power").textContent()).includes("13"),
              );
            await page.waitForTimeout(350);
            await checkLayout(page, `${name} ${mode} ${i + 1}`, width === 390 ? 0 : 521);
            const big = page.locator("[data-do=big]");
            if ((await big.count()) && (await big.isVisible())) {
              if (shots)
                await page
                  .locator("#host")
                  .screenshot({ path: `${shots}/figure-${lesson}-${width}-${mode}.png` });
              await big.click();
              if (width === 390) {
                await axe(page, `${name} big figure`);
                const slide = () =>
                  page.evaluate(() => {
                    const el = document.querySelector(".sg-figin");
                    return [el.scrollLeft, el.scrollWidth - el.clientWidth];
                  });
                await page.focus(".sg-figin");
                await page.keyboard.press("ArrowRight");
                await page.waitForTimeout(400);
                const [at, room] = await slide();
                ok(
                  `${name} big figure scrolls by keyboard`,
                  room < 2 || at > 0,
                  `${at} of ${room}`,
                );
              }
              if (shots)
                await page
                  .locator("#host")
                  .screenshot({ path: `${shots}/figure-${lesson}-${width}-${mode}-big.png` });
              await page.keyboard.press(String((await placeOf(page, true, rounds)) + 1));
              ok(
                `${name} ${mode} ${i + 1} answering closes the big figure`,
                (await page.locator(".sg-fig.is-big").count()) === 0,
              );
            }
            if (shots && i === 0)
              await page
                .locator("#host")
                .screenshot({ path: `${shots}/real-${lesson}-${width}-${mode}.png` });
            if (await page.evaluate(() => document.querySelector(".sg").dataset.phase === "ask"))
              await page
                .locator(".sg-a")
                .nth(await placeOf(page, true, rounds))
                .click();
            await ready(page, "card");
            if (await page.locator(".sg-specials").count()) await page.click('[data-k="reveal"]');
            await page.click('[data-k="next"]');
          }
          ok(
            `${name} ${mode} reaches the end`,
            (await page.locator(".sg-end .sg-stars .is-on").count()) === 3,
          );
          await page.waitForTimeout(1500);
          if (shots)
            await page
              .locator("#host")
              .screenshot({ path: `${shots}/real-${lesson}-${width}-${mode}-end.png` });
          await page.click('[data-k="other"]');
        }
        quiet(page, name);
        await page.context().close();
      }
    },
    async speed() {
      // Chromebooks draw canvas on the GPU, so launch that path; the harness default is slow software drawing.
      const fast = await chromium.launch({
        args: [
          "--ignore-gpu-blocklist",
          "--enable-gpu-rasterization",
          ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
        ],
      });
      const page = await open({}, fast);
      const { rounds } = SAMPLES["7-4"];
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await mountIn(page);
      for (const mode of ["flight", "duel", "build"]) {
        await page.click(`[data-k="${mode}"]`);
        await page.waitForTimeout(2200);
        const place = await placeOf(page, true, rounds);
        const read = () =>
          page.evaluate(
            () =>
              new Promise((done) => {
                const gaps = [];
                let last = performance.now();
                const f = (t) => {
                  gaps.push(t - last);
                  last = t;
                  if (gaps.length < 75) requestAnimationFrame(f);
                  else done(gaps.slice(2).sort((a, b) => a - b));
                };
                requestAnimationFrame(f);
              }),
          );
        const idle = await read();
        await page.keyboard.press(String(place + 1));
        const busy = await read();
        const at = (g, k) => Math.round(g[Math.floor(g.length * k)] * 10) / 10;
        ok(
          `4x CPU ${mode}`,
          at(idle, 0.5) < 33.4 && at(busy, 0.5) < 33.4,
          `idle median ${at(idle, 0.5)} p95 ${at(idle, 0.95)} ms, action median ${at(busy, 0.5)} p95 ${at(busy, 0.95)} ms`,
        );
        await page.keyboard.press("Escape");
        await page.click('[data-do="quit"]');
      }
      await fast.close();
    },
  };
  async function playPhone(page, rounds) {
    for (let i = 0; i < 20; i += 1) {
      await ready(page, "ask");
      await page
        .locator(".sg-a")
        .nth(await placeOf(page, true, rounds))
        .tap();
      await ready(page, "card");
      if (await page.locator('[data-k="shield"]').count())
        await page.locator('[data-k="shield"]').tap();
      await page.locator('[data-k="next"]').tap();
      if (await page.locator(".sg-end").count()) return;
    }
  }

  const t0 = Date.now();
  const names = Object.keys(checks).filter((n) => !only || only.split(",").includes(n));
  const guard = (n) =>
    checks[n]().catch((e) => ok(n, false, e.message.split("\n").slice(0, 4).join(" ")));
  await Promise.all(names.filter((n) => n !== "speed").map(guard));
  if (names.includes("speed")) await guard("speed");
  await browser.close();
  own?.server.close();
  console.log(
    `${failed ? `${failed} failed` : "all passed"} in ${Math.round((Date.now() - t0) / 1000)}s`,
  );
  process.exitCode = failed ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

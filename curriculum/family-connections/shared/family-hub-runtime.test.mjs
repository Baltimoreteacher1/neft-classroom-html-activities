import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { weekStartFor } from "./family-state.js";

const start = weekStartFor(new Date());
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day, index) => ({
  date: new Date(new Date(`${start}T12:00:00`).setDate(new Date(`${start}T12:00:00`).getDate() + index)).toISOString().slice(0, 10),
  status: "lesson", lessonId: "7-4", label: "7.4", title: { en: "Static title", es: "Título estático" }, url: "/families/lessons/7-4/",
}));
const week = { start, days, nights: days.map((day) => day.date) };

async function boot(shown = week) {
  const dom = new JSDOM('<main><section id="tonight-hub"></section><ul id="hub-replay-days"></ul></main>', {
    url: "https://eduwonderlab.com/curriculum/family-connections/?section=all-families&lang=es",
  });
  const keys = ["document", "window", "location", "localStorage"];
  const previous = Object.fromEntries(keys.map((key) => [key, globalThis[key]]));
  for (const key of keys) Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    json: async () => String(url).includes("weeks.json") ? { weeks: [structuredClone(shown)] } : {
      weeks: [{ sectionId: "all-families", publishedAt: "2026-11-20T12:00:00Z", week: {
        startDate: start,
        days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => ({ day, status: "lesson", lessonId: "8-2" })),
      }}],
    },
  });
  try {
    await import(`./family-hub.js?test=${Date.now()}`);
    return dom;
  } finally {
    globalThis.fetch = oldFetch;
    for (const key of keys) {
      if (previous[key] === undefined) delete globalThis[key];
      else Object.defineProperty(globalThis, key, { configurable: true, value: previous[key] });
    }
  }
}

const dom = await boot();
try {
  const { document } = dom.window;
  assert.match(document.querySelector(".tonight-practice h2").textContent, /Static title|Título estático/);
  const [game, problems] = document.querySelectorAll(".tonight-actions a");
  assert.match(game.href, /\/lessons\/8-2(-part2)?\/homework\.html\?lang=es&play=1$/);
  assert.match(problems.href, /\/lessons\/8-2(-part2)?\/homework\.html\?lang=es&start=problem$/);
  assert.match(document.querySelector(".tonight-more-links a[href*=math-studio]").href, /math-studio\/\?lesson=8-2&lang=es$/);
  assert.match(document.querySelector(".tonight-more-links a[download]").href, /week-\d{4}-\d{2}-\d{2}-es\.pdf$/);
  assert.equal(document.querySelectorAll(".tonight-progress input[type=checkbox]").length, 5);
  assert.equal(document.documentElement.lang, "es");
} finally {
  dom.window.close();
}

// A holiday is not a night a family can miss: only school nights are offered and counted.
const holidays = (count) => ({
  ...week,
  days: days.map((day, index) => (index < 5 - count ? day : { date: day.date, status: "no-class" })),
});
for (const off of [3, 5]) {
  const closed = await boot(holidays(off));
  try {
    const { document } = closed.window;
    const boxes = document.querySelectorAll(".tonight-progress input[type=checkbox]");
    assert.equal(boxes.length, 5 - off, `${off} days off offers ${boxes.length} nights`);
    const badge = document.querySelector(".tonight-rhythm-badge")?.textContent ?? "";
    assert.equal(badge, off === 5 ? "" : `0 de ${5 - off} noches`);
  } finally {
    closed.window.close();
  }
}

// A break week is not in the schedule file at all: nothing from another week may stand in for "this week".
const shift = (date) => new Date(Date.parse(`${date}T12:00:00Z`) + 14 * 864e5).toISOString().slice(0, 10);
const later = { start: shift(start), days: days.map((day) => ({ ...day, date: shift(day.date) })) };
later.nights = later.days.map((day) => day.date);
const resting = await boot(later);
try {
  const { document } = resting.window;
  assert.equal(document.querySelectorAll(".tonight-progress, .tonight-rhythm-head").length, 0, "another week's nights are offered as this week");
  assert.equal(document.getElementById("hub-replay-days").textContent, "Esta semana no hay clases.");
  const print = document.querySelector(".tonight-more-links a[download]");
  if (print) assert.equal(print.textContent, "Imprimir la próxima hoja semanal");
} finally {
  resting.window.close();
}

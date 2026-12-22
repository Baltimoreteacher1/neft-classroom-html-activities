#!/usr/bin/env node
/**
 * build-gn-library: the two graphic-novel library pages, from the books themselves.
 *
 *   node tools/build-gn-library.mjs           writes graphic-novels/_shared/library.json, then the pages
 *   node tools/build-gn-library.mjs --check   fails when a page or library.json is out of date
 *
 *   /graphic-novels/             every unit: its volume, its episodes and lesson stories, the earlier novels
 *   /graphic-novels/axiom-city/  the ten volumes in order, then the episodes and the four other worlds
 *
 * Titles and topics are read from each book. Only the region between the gn-library markers is written, so
 * the injected mobile, save/resume, chrome and workbench tags around it stay as their own tools left them.
 * After adding a book: run this, `gn-art-hd.py covers`, then this again (cover strips carry a content hash).
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CORE_ID_RE, listLessonDirs, loadLessonConfig } from "./lib/curriculum-source.mjs";

const ROOT = join(fileURLToPath(import.meta.url), "../..");
const GN = join(ROOT, "graphic-novels");
const CHECK = process.argv.includes("--check");

const UNITS = [
  ["Math Is… (Launch)", "The launch mystery. Spot the patterns that wake the city."],
  ["Statistics", "A rigged headcount. Use data and spread to expose the fraud."],
  ["Ratios and Rates", "A transit race won with ratios, rates, and ratio tables."],
  ["Percentages", "Beat the market's tricks by mastering percent."],
  ["Area, Surface Area, and Volume", "Rebuild a district using area, surface area, and volume."],
  [
    "Numerical and Algebraic Expressions",
    "Power the engine with exponents and algebraic expressions.",
  ],
  [
    "Integers, Rational Numbers, and the Coordinate Plane",
    "Go negative with integers, absolute value, and the coordinate plane.",
  ],
  [
    "Equations and Inequalities",
    "Crack the vault by writing and solving equations and inequalities.",
  ],
  [
    "Relationships Between Two Variables",
    "Link dependent and independent variables to predict the outcome.",
  ],
  ["Math Is… (Capstone)", "The finale. Remix every unit and look back on the year."],
];
/** The earlier novels: folder numbers follow an older unit order, so they are listed by the unit they teach. */
const CLASSICS = {
  2: [
    [
      "unit8",
      "Court Vision: The Data Analyst",
      "Make the winning call using statistical questions, mean, median, range, and MAD.",
      "Lessons 2-1, 2-3, 2-5, 2-8, 2-9",
    ],
  ],
  3: [
    [
      "unit3",
      "Global Travel Planner",
      "Plan an around-the-world trip using ratios and ratio tables.",
      "Lessons 3-1, 3-3",
    ],
  ],
  4: [
    [
      "unit4",
      "Shopping Mall Mogul",
      "Run the mall and read every sale sign with percents: discounts, estimates, and the whole.",
      "Lessons 4-1 to 4-5",
    ],
  ],
  5: [
    [
      "unit5",
      "Theme Park Engineer",
      "Design rides and plazas by finding the area of parallelograms, triangles, and trapezoids.",
      "Lessons 5-1, 5-2, 5-3",
    ],
    [
      "unit10",
      "Aquarium Architect",
      "Design aquarium tanks using volume and surface area from nets.",
      "Lessons 5-5, 5-6",
    ],
  ],
  6: [
    [
      "unit2",
      "Master Chef Kitchen",
      "Fill orders and scale recipes by dividing fractions in a high-tech kitchen.",
      "Lessons 6-1, 6-9",
    ],
    [
      "unit6",
      "Music Festival Producer",
      "Power the stages using exponents and algebraic expressions.",
      "Lessons 6-3, 6-4",
    ],
    [
      "unit1",
      "Prime Station: The Factor Code",
      "Restore a damaged space station using prime factorization and the greatest common factor.",
      "Lessons 6-7, 6-13",
    ],
  ],
  7: [
    [
      "unit9",
      "Treasure Map Navigator",
      "Navigate to the treasure using the coordinate plane, integers, and absolute value.",
      "Lessons 7-3, 7-5",
    ],
  ],
  8: [
    [
      "unit7",
      "Detective Case Files",
      "Crack the case by writing and solving one-step equations and inequalities.",
      "Lessons 8-1 to 8-6",
    ],
  ],
  9: [
    [
      "unit9-relationships",
      "Global Travel Planner: Route Relationships",
      "Lina and Abena's world tour continues. Name independent and dependent variables, read tables and graphs, and write rules for each route.",
      "Lessons 9-1 to 9-4",
      "unit3",
    ],
  ],
};
/**
 * Lessons an episode teaches, as its own teacher guide states them (tools/lesson-novels.test.mjs checks each one
 * against the book). An episode that is missing here is a whole-unit review: it belongs to every lesson of its unit.
 */
const LESSONS = {
  "u1-e3": "Lessons 6-7, 6-12, 6-13",
  "u1-e4": "Lessons 2-6, 2-7, 2-12",
  "u2-e1": "Lessons 2-1, 2-2",
  "u2-e2": "Lessons 2-3, 2-4, 2-5",
  "u2-e3": "Lessons 2-6, 2-7, 2-8",
  "u2-e4": "Lessons 2-9, 2-10",
  "u3-e1": "Lessons 3-1, 3-2",
  "u3-e2": "Lessons 3-3, 3-4, 3-5",
  "u3-e3": "Lessons 3-6, 3-7",
  "u4-e1": "Lessons 4-1, 4-2",
  "u4-e2": "Lessons 4-3, 4-4, 4-5",
  "u5-e1": "Lessons 5-1, 5-2, 5-3",
  "u5-e2": "Lessons 5-4, 5-5",
  "u5-e3": "Lessons 5-6, 5-7, 5-8",
  "u6-e1": "Lessons 6-1, 6-2",
  "u6-e2": "Lessons 6-3, 6-4, 6-5",
  "u6-e3": "Lessons 6-6, 6-7, 6-8",
  "u7-e1": "Lessons 7-1, 7-2, 7-4", // its Cold Ledger gate is 7-4's ordering
  "u7-e2": "Lesson 7-3",
  "u7-e3": "Lessons 7-4, 7-5, 7-6",
  "u8-e1": "Lessons 8-1, 8-2",
  "u8-e2": "Lesson 8-3",
  "u8-e3": "Lessons 8-4, 8-5, 8-6",
  "u9-e1": "Lessons 9-1, 9-2",
  "u9-e2": "Lessons 9-3, 9-4",
};
/** The other worlds, in unit order; each file holds the premise its books were written from. */
const WORLDS = ["agent-academy", "dungeon-delvers", "screamline-park", "mars-colony-alpha"].map(
  (w) => {
    const { title: name, premise } = JSON.parse(
      readFileSync(join(GN, `axiom-city/_engine/worlds/${w}.json`), "utf8"),
    );
    return [name, premise];
  },
);

const text = (s) =>
  s
    .replace(/<br\s*\/?>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&middot;/g, "·")
    .replace(/\s+/g, " ")
    .trim();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const SMALL = new Set([
  "and",
  "the",
  "of",
  "in",
  "by",
  "with",
  "to",
  "on",
  "or",
  "for",
  "a",
  "all",
]);
const title = (s) =>
  s
    .toLowerCase()
    .replace(/[a-z][a-z'-]*/g, (w, at) =>
      at && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1),
    )
    .replace(/\b(gcf|lcm|mad|iqr)\b/gi, (w) => w.toUpperCase())
    .replace(/Two-variable/g, "Two-Variable")
    .replace(/One-step/g, "One-Step");

function readBook(path) {
  const html = readFileSync(join(GN, "axiom-city", path), "utf8");
  const slug = path.replace(/^episodes\/|\.html$/g, "");
  const cover = html.match(/<div id="coverTitle">([\s\S]*?)<\/div>\s*<div id="coverBottom"/)[1];
  const [, series] = cover.match(/class="series">([\s\S]*?)<\/div>/);
  const [, name] = cover.match(/<h1>([\s\S]*?)<\/h1>/);
  const [, first, last] = name.match(/^([\s\S]*?)<em>([\s\S]*?)<\/em>/);
  const vol = text(cover.match(/class="vol">([\s\S]*?)<\/span>/)[1]);
  const page = text(html.match(/<title>([\s\S]*?)<\/title>/)[1]);
  const m = slug.match(/-(?:vol-(\d+)|u(\d+)-e(\d+)|l(\d+)-(\d+))-/);
  const unit = Number(m[1] || m[2] || m[4]);
  const kind = m[1] ? "volume" : m[2] ? "episode" : "lesson";
  const topic = page.split(" | ").pop();
  const key = html.match(/slug: ?["']([^"']+)["']/)[1]; // the book's own saved-progress key
  return {
    slug,
    key,
    path: `/graphic-novels/axiom-city/${path}`,
    unit,
    kind,
    order: Number(m[1] || m[3] || m[5]),
    world: title(text(series)),
    // the book's own full name; its cover sometimes shortens it
    title: page.split(" | ")[0].split(" — ").slice(1).join(" — "),
    lines: [text(first), text(last)],
    // one word lettered across two lines ("BOUND" "LESS")
    split: !page.split(" | ")[0].includes(" ", page.indexOf(" — ") + 3) || undefined,
    label:
      kind === "volume"
        ? `Volume ${m[1] * 1}`
        : kind === "episode"
          ? `Unit ${m[2]}, Episode ${m[3]}`
          : `Lesson ${m[4]}-${m[5]}`,
    topic: /[a-z]/.test(topic) ? topic : title(topic),
    lessons: LESSONS[`u${m[2]}-e${m[3]}`],
    cover: vol,
  };
}

function shelves() {
  const vols = readdirSync(join(GN, "axiom-city")).filter((f) =>
    /^axiom-city-vol-.*\.html$/.test(f),
  );
  const eps = readdirSync(join(GN, "axiom-city/episodes")).filter((f) => f.endsWith(".html"));
  const books = [...vols, ...eps.map((f) => `episodes/${f}`)].map(readBook);
  const rank = { volume: 0, episode: 1, lesson: 2 };
  let n = 0;
  return {
    units: UNITS.map(([name, blurb], i) => ({
      unit: i + 1,
      name,
      blurb,
      books: books
        .filter((b) => b.unit === i + 1)
        .sort((a, b) => rank[a.kind] - rank[b.kind] || a.order - b.order)
        .map(({ cover, order, unit, ...b }, at) => ({ ...b, at })),
      classics: (CLASSICS[i + 1] || []).map(([dir, t, about, lessons, art]) => ({
        dir,
        title: t,
        about,
        lessons,
        art: `/graphic-novels/_art/${art || dir}/cover.png`,
        at: n++,
      })),
    })),
  };
}

const hash = (file) =>
  existsSync(file)
    ? createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8)
    : "0";
const asset = (name) => `/graphic-novels/_shared/${name}?v=${hash(join(GN, "_shared", name))}`;
/** One cover cut from its unit's strip: the image is as tall as the frame and slides sideways. */
const strip = (file, at, count, w, h, alt = "") =>
  `<img src="${asset(`covers/${file}.webp`)}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async" style="object-position:${count > 1 ? +((at / (count - 1)) * 100).toFixed(4) : 0}% 0">`;

/** "6-13" and "IS-IT-TRUE" stay on one line. */
const whole = (s) => esc(s).replace(/\S+-\S+/g, '<span class="gnl-nb">$&</span>');
const named = (b) =>
  `<span class="gnl-name" aria-hidden="true"><small>${esc(b.world)}</small><b>${whole(b.lines[0])}${b.split ? "" : " "}<em>${whole(b.lines[1])}</em></b></span>`;

function coverCard(b, unit, count, { big = false } = {}) {
  return `<a class="gnl-book${big ? " is-big" : ""}" href="${b.path}" data-key="${b.key}">
  <span class="gnl-cover">${strip(`unit-${unit}`, b.at, count, 400, 560)}${named(b)}</span>
  <span class="gnl-meta"><strong>${esc(b.label)}</strong><span class="gnl-title">${esc(b.title)}</span><span class="gnl-topic">${esc(b.topic)}</span>${b.lessons ? `<span class="gnl-topic">${whole(b.lessons)}</span>` : ""}</span>
</a>`;
}

function classicRow(c, count) {
  return `<li class="gnl-classic">
  <span class="gnl-thumb">${strip("classics", c.at, count, 320, 200)}</span>
  <div><h4>${esc(c.title)}</h4><p>${esc(c.about)}</p><p class="gnl-topic">${whole(c.lessons)}</p>
  <p class="gnl-pair"><a href="/graphic-novels/${c.dir}/graphic-novel-1.html" aria-label="${esc(c.title)}, Graphic Novel 1, Support">Novel 1 <small>Support</small></a><a href="/graphic-novels/${c.dir}/graphic-novel-2.html" aria-label="${esc(c.title)}, Graphic Novel 2, Enrichment">Novel 2 <small>Enrichment</small></a></p></div>
</li>`;
}

const jump = (units, label) =>
  `<nav class="gnl-jump" aria-label="${label}">${units.map((u) => `<a href="#unit-${u.unit}"><small>Unit</small> ${u.unit}</a>`).join("")}</nav>`;

function hero(lib, { h1, sub, back, links, picks }) {
  const fan = picks
    .map(([u, slug]) => {
      const unit = lib.units[u - 1];
      const b = unit.books.find((x) => x.slug.includes(slug));
      if (!b) throw new Error(`no book ${slug} in unit ${u}`);
      return `<span class="gnl-cover">${strip(`unit-${u}`, b.at, unit.books.length, 400, 560).replace('loading="lazy"', 'loading="eager"')}${named(b)}</span>`;
    })
    .join("");
  return `<header class="gnl-hero"><div class="gnl-wide">
  <div class="gnl-lead">${back ? `<a class="gnl-back" href="/graphic-novels/">All graphic novels</a>` : ""}
  <h1>${h1}</h1><p>${sub}</p><p class="gnl-links">${links}</p></div>
  <div class="gnl-fan" aria-hidden="true">${fan}</div>
</div></header>`;
}

const resume = `<section class="gnl-resume" id="gnlResume" aria-labelledby="gnlResumeT" hidden><h2 id="gnlResumeT">Keep reading</h2><div class="gnl-shelf"></div></section>`;

function hub(lib) {
  const total = lib.units.reduce((n, u) => n + u.books.length, 0);
  const classics = lib.units.reduce((n, u) => n + u.classics.length, 0);
  const units = lib.units
    .map((u) => {
      const [volume, ...rest] = u.books;
      const n = u.books.length;
      const groups = [];
      for (const b of rest) {
        const key =
          b.kind === "episode"
            ? "Axiom City episodes"
            : b.world === "Axiom City"
              ? "Axiom City lesson stories"
              : b.world;
        const g = groups.find((x) => x.key === key) || groups[groups.push({ key, books: [] }) - 1];
        g.books.push(b);
      }
      return `<section class="gnl-unit" id="unit-${u.unit}" aria-labelledby="unit-${u.unit}-t">
<h2 id="unit-${u.unit}-t"><span>Unit ${u.unit}</span> ${esc(u.name)}</h2>
<div class="gnl-row">
<div class="gnl-feature">${coverCard(volume, u.unit, n, { big: true })}<p>${esc(u.blurb)}</p><a class="gnl-go" href="${volume.path}" aria-label="Read ${esc(volume.title)}">Read ${esc(volume.label)}</a></div>
<div class="gnl-side">
${groups.map((g) => `<h3>${esc(g.key)}</h3>\n<div class="gnl-shelf">${g.books.map((b) => coverCard(b, u.unit, n)).join("\n")}</div>`).join("\n")}
${u.classics.length ? `<h3>More stories for this unit</h3>\n<ul class="gnl-classics">${u.classics.map((c) => classicRow(c, classics)).join("\n")}</ul>` : ""}
</div></div></section>`;
    })
    .join("\n");
  return `${hero(lib, {
    h1: "Math <em>Graphic Novels</em>",
    sub: `${total} illustrated stories for Grade 6. Read the panels, solve the gates, and open the city one problem at a time.`,
    links: `<a class="gnl-go" href="/graphic-novels/axiom-city/">Start with Axiom City</a><a class="gnl-alt" href="/lumen-harbor/">Visit Lumen Harbor</a>`,
    picks: [
      [7, "dungeon-delvers-l7-8"],
      [3, "vol-03"],
      [1, "vol-01"],
      [6, "agent-academy-l6-12"],
      [9, "mars-colony-alpha-l9-2"],
    ],
  })}
<main class="gnl-wide">
${jump(lib.units, "Jump to a unit")}
${resume}
${units}
</main>`;
}

function series(lib) {
  const of = (test) =>
    lib.units
      .flatMap((u) => u.books.filter(test).map((b) => coverCard(b, u.unit, u.books.length)))
      .join("\n");
  const volumes = lib.units
    .map(
      (u) =>
        `<div class="gnl-step" id="unit-${u.unit}">${coverCard(u.books[0], u.unit, u.books.length)}<p>${esc(u.blurb)}</p></div>`,
    )
    .join("\n");
  return `${hero(lib, {
    h1: "Axiom <em>City</em>",
    sub: "Four sixth graders and VEX, a fragment of a century-old Pattern Engine, solve city mysteries that run on grade-level math. Read the ten volumes in order, or start with any one of them.",
    back: true,
    links: `<a class="gnl-go" href="${lib.units[0].books[0].path}">Read Volume 1</a>`,
    picks: [
      [8, "vol-08"],
      [4, "vol-04"],
      [1, "vol-01"],
      [7, "vol-07"],
      [10, "vol-10"],
    ],
  })}
<main class="gnl-wide">
${resume}
<section class="gnl-unit" aria-labelledby="volumes-t"><h2 id="volumes-t">The ten volumes</h2>
<div class="gnl-shelf gnl-volumes">${volumes}</div></section>
<section class="gnl-unit" aria-labelledby="episodes-t"><h2 id="episodes-t">Episodes and lesson stories</h2>
<p class="gnl-note">Shorter cases from the same city. Each one covers a lesson or two.</p>
<div class="gnl-shelf">${of((b) => b.world === "Axiom City" && b.kind !== "volume")}</div></section>
${WORLDS.map(
  (
    [w, about],
    i,
  ) => `<section class="gnl-unit" aria-labelledby="world-${i}"><h2 id="world-${i}">${esc(w)}</h2>
<p class="gnl-note">${esc(about)}</p>
<div class="gnl-shelf">${of((b) => b.world === w)}</div></section>`,
).join("\n")}
</main>`;
}

const BEGIN = "<!-- gn-library:begin (tools/build-gn-library.mjs) -->";
const END = "<!-- gn-library:end -->";
const HEAD = /[ \t]*<!-- gn-library-head -->[^\n]*\n/;
function put(file, body) {
  let html = readFileSync(file, "utf8");
  const head = `    <!-- gn-library-head --><link rel="stylesheet" href="${asset("gn-library.css")}"><script src="${asset("gn-library.js")}" defer></script>\n`;
  html = HEAD.test(html)
    ? html.replace(HEAD, () => head)
    : html.replace(/[ \t]*<style>[\s\S]*?<\/style>\n/, () => head);
  const block = `${BEGIN}\n<div class="gnl">\n${body}\n<footer class="gnl-foot">Neft Teacher · Grade 6 Math · Interactive Graphic Novels</footer>\n</div>\n${END}`;
  const at = html.indexOf(BEGIN);
  if (at >= 0) html = html.slice(0, at) + block + html.slice(html.indexOf(END) + END.length);
  else html = html.replace(/<div class="wrap">[\s\S]*?<\/footer>\s*<\/div>/, () => block);
  if (!html.includes(BEGIN) || !HEAD.test(html))
    throw new Error(`${file}: no place for the library`);
  return save(file, html);
}
let stale = 0;
function save(file, next) {
  if (existsSync(file) && readFileSync(file, "utf8") === next) return;
  stale++;
  console.log(`${CHECK ? "out of date" : "wrote"}: ${file.slice(ROOT.length + 1)}`);
  if (!CHECK) writeFileSync(file, next);
}

/**
 * The books for each lesson, best match first: the story written for that lesson, episodes that teach it, the book its
 * config names, then the unit's whole-unit reviews and volume. A book is its slug; an earlier novel is written out.
 * The lesson drop-downs on /curriculum/ and /curriculum/units/ (tools/sync-lesson-novels.mjs) both read this.
 */
function byLesson(units) {
  const books = units.flatMap((u) => u.books.map((b) => ({ ...b, unit: u.unit })));
  const out = {};
  for (const id of listLessonDirs({ filter: CORE_ID_RE })) {
    const unit = Number(id.split("-")[0]);
    const teaches = (b) => (b.lessons || b.label).match(/\d+-\d+/g)?.includes(id);
    const named = loadLessonConfig(id).graphicNovel;
    const chosen = named && books.find((b) => b.path === named.href);
    const list = [
      ...books.filter((b) => b.kind === "lesson" && teaches(b)),
      ...books.filter((b) => b.kind === "episode" && teaches(b)),
      ...(chosen ? [chosen] : []),
    ].map((b) => b.slug);
    if (named && !chosen)
      list.push({ path: named.href, title: named.menuTitle, from: "Earlier novel" });
    const whole = books.filter((b) => b.unit === unit && b.kind === "episode" && !b.lessons);
    const volume = books.filter((b) => b.unit === unit && b.kind === "volume");
    list.push(...[...whole, ...volume].map((b) => b.slug));
    out[id] = [...new Set(list)];
  }
  return out;
}

const lib = shelves();
lib.byLesson = byLesson(lib.units);
save(join(GN, "_shared/library.json"), `${JSON.stringify(lib, null, 1)}\n`);
put(join(GN, "index.html"), hub(lib));
put(join(GN, "axiom-city/index.html"), series(lib));
if (!stale)
  console.log(`library is up to date: ${lib.units.reduce((n, u) => n + u.books.length, 0)} books`);
if (CHECK && stale) process.exit(1);

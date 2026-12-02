#!/usr/bin/env node
// Renders about/data-map/index.html from data/data-map.json (the one source of truth for what the site collects,
// sends and keeps). Never edit the page by hand.
//
//   node tools/generate-data-map-page.mjs            write the page
//   node tools/generate-data-map-page.mjs --check    exit 1 when the page on disk differs from what would be written
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = resolve(fileURLToPath(import.meta.url), "../..");
export const MAP = "data/data-map.json";
export const PAGE = "about/data-map/index.html";

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const AUDIENCE = {
  student: "Students",
  teacher: "Teachers",
  family: "Families",
  anonymous: "Anyone who visits",
};
const list = (items) => items.map(esc).join(", ");

function row(label, body) {
  return `<div class="dm-row"><dt>${esc(label)}</dt><dd>${body}</dd></div>`;
}

function renderFlow(f) {
  const leaves = f.leavesDevice
    ? `Yes${f.caveat ? `. ${esc(f.caveat)}` : ""}`
    : `No${f.caveat ? `. ${esc(f.caveat)}` : ""}`;
  const kept = `${esc(f.retention.summary)}${f.retention.caveat ? ` <strong>Note:</strong> ${esc(f.retention.caveat)}` : ""}`;
  const rows = [
    row("Who it is about", list(f.audience.map((a) => AUDIENCE[a] || a))),
    row("Kinds of data", f.dataClasses.length ? list(f.dataClasses) : "None about a person"),
    row("Where it goes", `${esc(f.destination)} (${esc(f.processor)})`),
    row("Leaves your device", leaves),
    row("How long it is kept", kept),
    row("How to delete it", esc(f.deletion.summary)),
    row("When it happens", esc(f.consent)),
  ];
  const detail = [];
  if (f.tables?.length)
    detail.push(
      `<li>Database tables: ${f.tables.map((t) => `<code>${esc(t)}</code>`).join(", ")} (columns are listed in <code>docs/privacy/data-inventory.md</code>)</li>`,
    );
  if (f.kv?.length) detail.push(`<li>Key-value or object storage: ${list(f.kv)}</li>`);
  if (f.r2?.length) detail.push(`<li>File storage: ${list(f.r2)}</li>`);
  if (f.hosts?.length)
    detail.push(
      `<li>Websites contacted: ${f.hosts.map((h) => `<code>${esc(h)}</code>`).join(", ")}</li>`,
    );
  if (f.routes?.length)
    detail.push(`<li>Routes: ${f.routes.map((r) => `<code>${esc(r)}</code>`).join(", ")}</li>`);
  detail.push(`<li>Code: ${f.sources.map((s) => `<code>${esc(s)}</code>`).join(", ")}</li>`);
  return `<article class="dm-flow" id="flow-${esc(f.id)}">
          <h3>${esc(f.title)}</h3>
          <p>${esc(f.summary)}</p>
          <dl>${rows.join("")}</dl>
          <details><summary>Where in the code</summary><ul>${detail.join("")}</ul></details>
        </article>`;
}

export function renderPage(map) {
  const groups = Object.entries(map.groups);
  const byChannel = (c) => map.flows.filter((f) => f.channel === c);
  const toc = groups
    .map(
      ([id, g]) =>
        `<li><a href="#group-${esc(id)}">${esc(g.title)}</a> (${byChannel(id).length})</li>`,
    )
    .join("\n          ");
  const sections = groups
    .map(
      ([id, g]) => `<section aria-labelledby="group-${esc(id)}">
        <h2 id="group-${esc(id)}">${esc(g.title)}</h2>
        <p>${esc(g.lead)}</p>
        ${byChannel(id).map(renderFlow).join("\n        ")}
      </section>`,
    )
    .join("\n      ");
  const caveats = map.caveats.map((c) => `<li>${esc(c)}</li>`).join("\n          ");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Data map — Neft Classroom Platform</title>
    <meta
      name="description"
      content="Every kind of data eduwonderlab.com handles, grouped by where it goes: your device, our server, an AI service, or another website. Includes how long it is kept and how to delete it."
    />
    <link rel="stylesheet" href="/about/styles.css" />
    <style>
      .toc {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 22px;
        padding: 0;
        margin: 0 0 12px;
        list-style: none;
      }
      .toc a {
        display: inline-block;
        min-height: 44px;
        line-height: 44px;
      }
      .dm-flow {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 10px;
        padding: 4px 18px 10px;
        margin: 0 0 16px;
      }
      .dm-flow h3 {
        margin-top: 14px;
      }
      .dm-flow dl {
        margin: 0;
      }
      .dm-row {
        display: grid;
        grid-template-columns: 11rem 1fr;
        gap: 2px 16px;
        padding: 6px 0;
        border-top: 1px solid var(--border);
      }
      .dm-row dt {
        font-weight: 700;
        font-size: 16px;
        color: var(--muted);
      }
      .dm-row dd {
        margin: 0;
        font-size: 17px;
        overflow-wrap: anywhere;
      }
      .dm-flow code {
        font-size: 0.9em;
        overflow-wrap: anywhere;
      }
      .dm-flow details {
        margin: 6px 0 4px;
      }
      .dm-flow summary {
        cursor: pointer;
        min-height: 44px;
        font-weight: 700;
        display: flex;
        align-items: center;
      }
      .es {
        color: var(--muted);
      }
      a:focus-visible,
      summary:focus-visible {
        outline: 3px solid var(--accent);
        outline-offset: 2px;
      }
      @media (max-width: 640px) {
        .dm-row {
          grid-template-columns: 1fr;
        }
      }
    </style>
    <!-- mobile-access-injected:begin (shared mobile a11y — tools/inject-mobile-access.js) -->
    <link rel="stylesheet" href="/assets/mobile-access.css" />
    <!-- mobile-access-injected:end -->
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site">
      <nav aria-label="About pages">
        <a class="brand" href="/about/">Neft Classroom Platform</a>
        <a href="/about/">About</a>
        <a href="/about/impact.html">Impact</a>
        <a href="/about/multilingual.html">Multilingual Learners</a>
        <a href="/about/accessibility.html">Accessibility</a>
        <a href="/about/privacy.html">Privacy</a>
        <a href="/about/privacy-and-data/">Privacy and data</a>
        <a href="/about/data-map/" aria-current="page">Data map</a>
        <a href="/curriculum/">Curriculum Hub</a>
      </nav>
    </header>
    <main id="main">
      <h1>Data map</h1>
      <p class="lede">
        Every kind of data this site handles, grouped by where it goes. Each entry says what the
        code does today, including what it does not do.
      </p>
      <p class="es" lang="es">
        Resumen en español (borrador sin revisión de un hablante nativo): esta página enumera los
        datos que maneja el sitio y los agrupa según adónde van: tu dispositivo, nuestro servidor,
        un servicio de IA u otro sitio web. Las entradas están en inglés.
      </p>
      <p>
        The page is generated from <code>data/data-map.json</code>. A check fails the build when
        the code adds a storage write, an AI call or a request to another website that the map does
        not list. It was last checked against the code on ${esc(map.checkedAgainstCode)}. For the
        plain-language summary see <a href="/about/privacy.html">Privacy</a>; for column-by-column
        detail see <a href="/about/privacy-and-data/">Privacy and data in detail</a>.
      </p>

      <h2>Read this first</h2>
      <div class="note">
        <ul>
          ${caveats}
        </ul>
      </div>
      <p>
        This page describes behavior. It is not a legal compliance statement and it does not say
        the site meets any law.
      </p>

      <nav aria-label="Groups on this page">
        <ul class="toc">
          ${toc}
        </ul>
      </nav>

      ${sections}
    </main>
    <footer class="site">
      Neft Classroom Platform · Grade 6 Mathematics · Baltimore County Public Schools ·
      <a href="/curriculum/">Curriculum Hub</a>
    </footer>
    <!-- mwb-injected:begin (Math Workbench launcher — tools/inject-math-workbench.js) -->

    <!-- mwb-injected:end -->
    <script src="/assets/nt-usage.js" data-nt-usage="1" defer></script>
    <script src="/assets/math-workbench-launcher.js" defer></script>
    <script src="/assets/formula-popup.js" defer></script>
  </body>
</html>
`;
}

export function run(root, { check }) {
  const map = JSON.parse(readFileSync(join(root, MAP), "utf8"));
  const html = renderPage(map);
  const path = join(root, PAGE);
  if (check) {
    const current = existsSync(path) ? readFileSync(path, "utf8") : null;
    if (current !== html) {
      console.error(`${PAGE} is stale or missing; run node tools/generate-data-map-page.mjs`);
      return 1;
    }
    console.log(`generate-data-map-page: ${PAGE} is fresh (${map.flows.length} flows)`);
    return 0;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, html);
  console.log(`generate-data-map-page: wrote ${PAGE} (${map.flows.length} flows)`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(run(HERE, { check: process.argv.includes("--check") }));
}

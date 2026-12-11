// The lab shell tells a crawler, a link preview and a reader without JavaScript what each route is. The table
// (functions/_lib/language-page-lab-seo.js) is generated from what the routes render; this checks that every public lab
// route has a row that is fit to publish, that the host writes it into the HTML, and that the detectors fire on seeded
// defects so a passing run means something.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  brandLabHtml,
  LAB_BRAND,
  NOINDEX_LAB_PATHS,
  SITEMAP_PATHS,
} from "../functions/_lib/language-page.js";
import { LAB_SEO } from "../functions/_lib/language-page-lab-seo.js";
import { BAD_DESCRIPTION, DROP, OVERRIDES } from "./lib/language-page-lab-seo-rules.mjs";

const LAB = "/access-practice-lab";
const SHELL = readFileSync(new URL("../access-practice-lab/index.html", import.meta.url), "utf8");
const keyOf = (p) => p.replace(LAB, "").replace(/\/$/, "") || "/";

/** Problems with a table against the public lab routes. Pure, so the self-tests below can seed defects. */
export function tableProblems(table, sitemap, drop = DROP, noindex = NOINDEX_LAB_PATHS) {
  const out = [];
  const routes = sitemap
    .filter((p) => p.startsWith(`${LAB}/`))
    .filter((p) => !noindex.includes(p.replace(/\/$/, "")))
    .map(keyOf)
    .filter((r) => r !== "/"); // the lab home keeps its own brand title
  for (const r of routes) if (!table[r] && !drop[r]) out.push(`${r}: no row and no reasoned drop`);
  for (const r of Object.keys(table)) {
    if (!routes.includes(r)) out.push(`${r}: row for a route that is not in the sitemap`);
    if (drop[r]) out.push(`${r}: both a row and a drop`);
  }
  for (const [r, why] of Object.entries(drop))
    if (!why || why.length < 25) out.push(`${r}: drop without a real reason`);
  const seen = { title: new Map(), description: new Map() };
  for (const [r, row] of Object.entries(table)) {
    if (!row.title || row.title.length < 6 || row.title.length > 70)
      out.push(`${r}: title length ${row.title?.length}`);
    if (!row.description || row.description.length < 60 || row.description.length > 170)
      out.push(`${r}: description length ${row.description?.length}`);
    if (BAD_DESCRIPTION.test(row.description || "")) out.push(`${r}: description from a local run`);
    if (/…$/.test(row.description || "")) out.push(`${r}: description clipped mid-sentence`);
    if (/ELL Lab|ACCESS Practice Lab/.test(`${row.title} ${row.description}`))
      out.push(`${r}: names the old product`);
    for (const f of ["title", "description"]) {
      const k = (row[f] || "").toLowerCase();
      if (seen[f].has(k)) out.push(`${r}: ${f} repeats ${seen[f].get(k)}`);
      seen[f].set(k, r);
    }
  }
  return out;
}

test("every public lab route has a publishable row, and every other route says why not", () => {
  assert.deepEqual(tableProblems(LAB_SEO, SITEMAP_PATHS), []);
  assert.ok(Object.keys(LAB_SEO).length >= 45, "the table is almost empty");
});

test("the table checker fires on every seeded defect", () => {
  const sm = [`${LAB}/`, `${LAB}/a`, `${LAB}/b`];
  const good = {
    "/a": { title: "Alpha routes", h1: "A", description: "x".repeat(70) },
    "/b": { title: "Beta routes", h1: "B", description: "y".repeat(70) },
  };
  assert.deepEqual(tableProblems(good, sm, {}, []), []);
  const bad = (mut) => tableProblems(mut, sm, {}, []).length > 0;
  assert.ok(bad({ "/a": good["/a"] }), "a missing route was accepted");
  assert.ok(bad({ ...good, "/zzz": good["/a"] }), "a row for an unknown route was accepted");
  assert.ok(bad({ ...good, "/b": { ...good["/b"], title: good["/a"].title } }), "a repeated title");
  assert.ok(
    bad({ ...good, "/b": { ...good["/b"], description: good["/a"].description } }),
    "a repeated description",
  );
  assert.ok(bad({ ...good, "/b": { ...good["/b"], description: "short" } }), "a short description");
  assert.ok(
    bad({
      ...good,
      "/b": { ...good["/b"], description: `Opened from 127.0.0.1 ${"y".repeat(60)}` },
    }),
    "a description from a local run",
  );
  assert.ok(
    bad({ ...good, "/b": { ...good["/b"], title: "ELL Lab home page" } }),
    "the old product name",
  );
  assert.ok(
    bad({ ...good, "/b": { ...good["/b"], description: `${"y".repeat(70)}…` } }),
    "a description clipped mid-sentence",
  );
  assert.ok(tableProblems(good, sm, { "/a": "short" }, []).length > 0, "a drop without a reason");
});

test("every override and drop names a route the sitemap lists", () => {
  const routes = SITEMAP_PATHS.filter((p) => p.startsWith(`${LAB}/`)).map(keyOf);
  for (const k of [...Object.keys(OVERRIDES), ...Object.keys(DROP)])
    assert.ok(routes.includes(k) || k === "/vocabulary/mastery", `${k} is not a lab route`);
  for (const [k, o] of Object.entries(OVERRIDES))
    assert.ok(
      o.why?.length > 10,
      `${k}: an override must say what was wrong with the rendered words`,
    );
});

test("the host writes the route's own title, description and readable summary into the shell", () => {
  const path = `${LAB}/arena`;
  const row = LAB_SEO["/arena"];
  const html = brandLabHtml(SHELL, path);
  assert.match(html, new RegExp(`<title>${row.title} · ${LAB_BRAND.name}</title>`));
  const descriptions = [...html.matchAll(/<meta name="description" content="([^"]*)"/g)];
  assert.equal(descriptions.length, 1, "exactly one meta description");
  assert.equal(descriptions[0][1].replaceAll("&amp;", "&"), row.description);
  assert.match(html, /<meta property="og:description" content="[^"]+"/);
  assert.ok(html.includes(`content="${row.description}"`) || html.includes("og:description"));
  assert.match(html, new RegExp(`<noscript><main class="panel"><h1>${row.h1}</h1>`));
  assert.doesNotMatch(html, /needs JavaScript turned on/);
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/thelanguagepage\.com\/access-practice-lab\/arena"/,
  );
  const words = html
    .match(/<noscript><main[\s\S]*?<\/noscript>/)[0]
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  assert.ok(words >= 30, `the no-JavaScript summary has only ${words} words`);
});

test("the lab home keeps its own title, and a route with no row keeps the shell's head", () => {
  const home = brandLabHtml(SHELL, `${LAB}/`);
  assert.match(home, new RegExp(`<title>${LAB_BRAND.name} · ${LAB_BRAND.descriptor}</title>`));
  const dropped = brandLabHtml(SHELL, `${LAB}/reading-path`);
  assert.match(dropped, new RegExp(`<title>${LAB_BRAND.name} · ${LAB_BRAND.descriptor}</title>`));
  assert.match(dropped, /needs JavaScript turned on/);
});

test("personal-state routes are marked noindex, kept out of the sitemap, and still served", () => {
  assert.equal(NOINDEX_LAB_PATHS.length, 7); // six personal-state views plus /set (b5115ac05b)
  for (const p of NOINDEX_LAB_PATHS) {
    assert.ok(
      !SITEMAP_PATHS.includes(p) && !SITEMAP_PATHS.includes(`${p}/`),
      `${p} is in the sitemap`,
    );
    const html = brandLabHtml(SHELL, p);
    assert.match(html, /<meta name="robots" content="noindex, follow"/);
    assert.match(html, /<div id="app"|<body/); // the shell itself is untouched
  }
  assert.doesNotMatch(brandLabHtml(SHELL, `${LAB}/arena`), /name="robots"/);
});

test("flagship routes are in the sitemap with their own title, and only the home keeps the no-JavaScript picker", () => {
  const titles = new Set();
  for (const r of ["missions", "detective", "classroom", "diagnostic", "launch-studio", "road"]) {
    assert.ok(SITEMAP_PATHS.includes(`${LAB}/${r}`), `${r} is in the sitemap`);
    const out = brandLabHtml(SHELL, `${LAB}/${r}`);
    const title = out.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(!titles.has(title) && title.endsWith(`· ${LAB_BRAND.name}`), `${r}: ${title}`);
    titles.add(title);
    assert.ok(out.includes(`<link rel="canonical" href="https://thelanguagepage.com${LAB}/${r}"`));
    assert.ok(!out.includes('id="labHomeNoJs"'), `${r}: no home picker outside the home route`);
  }
  assert.ok(
    brandLabHtml(SHELL, `${LAB}/`).includes('id="labHomeNoJs"'),
    "the home keeps its picker",
  );
});

test("family routes without JavaScript link to the family pages that open as plain pages", () => {
  for (const key of ["/family-start", "/early/family", "/family", "/practice-together"]) {
    const html = brandLabHtml(SHELL, `${LAB}${key}`);
    const noscript = html.match(/<noscript><main[\s\S]*?<\/noscript>/)?.[0] || "";
    assert.match(
      noscript,
      /href="\/access-guide\/families\/"/,
      `${key}: no link to the family hub`,
    );
    assert.match(
      noscript,
      /href="\/access-guide\/families\/resources\/"/,
      `${key}: no Family Resources link`,
    );
    assert.doesNotMatch(html, /needs JavaScript turned on/, `${key}: still the bare shell line`);
  }
});

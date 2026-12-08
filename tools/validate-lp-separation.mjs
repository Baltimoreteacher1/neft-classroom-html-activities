#!/usr/bin/env node
// validate:lp-separation — thelanguagepage.com stands apart from eduwonderlab.com (decision lp-separate-from-eduwonderlab,
// Joel 2026-12-08: "Separate it from eduwonderlab"). Both sites are served from one codebase, so any change can bring the
// EduWonderLab name or an eduwonderlab.com link back onto this host. Six checks, each proven on a planted leak first:
//
//   1. FRONT     every generated front-layer page (lp/**/*.html) names neither EduWonderLab nor eduwonderlab.com, at all.
//   2. STRINGS   every string literal in the lab, the Teacher Hub, the front-layer scripts and the shared scripts the lab
//                shell loads that mentions EduWonderLab is listed in data/lp-separation-allowlist.json with a reason
//                (host-aware branches, machine identifiers, the progress transfer). Comments are ignored; an allowlist
//                entry that matches nothing fails, so the list cannot go stale.
//   3. HTML      lab, Teacher Hub, Learning Studios, BCPSS and Math Fluency Lab pages, put through the server's own
//                rewrite (brandLabHtml), show no EduWonderLab text or eduwonderlab.com link; Fluency pages load the guard.
//   4. RUNTIME   in jsdom: the Neft Teacher chrome (assets/nt-chrome.js) stays off this host and lp-brand-guard.js renames
//                text the page draws later, and both leave eduwonderlab.com exactly as it was.
//   5. STUDIOS   the /studios proxy rewrites the app's "Powered by EduWonderLab" tagline here and only here.
//   6. SITEMAP   on this host the site map lists no external (eduwonderlab.com) destinations.
//
// Pure Node plus the repo's own vite parser and jsdom. Exit 0 pass, 1 fail.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { parseAst } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const rel = (f) => path.relative(ROOT, f).split(path.sep).join("/");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const WORD = /eduwonderlab/i;
const LP = "thelanguagepage.com";
const failures = [];
const fail = (check, msg) => failures.push(`${check}: ${msg}`);

const walk = (dir, keep) => {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "node_modules" || e.name.startsWith(".")) return [];
    const p = path.join(abs, e.name);
    return e.isDirectory() ? walk(rel(p), keep) : keep(e.name) ? [rel(p)] : [];
  });
};

// ── detectors (pure, self-tested below) ──────────────────────────────────────────────────────────────────────────
/** String literals and template chunks that mention EduWonderLab, with their line. Comments never count. */
export function literalMentions(code) {
  const out = [];
  const visit = (n) => {
    if (!n || typeof n.type !== "string") return;
    const v =
      n.type === "Literal" && typeof n.value === "string"
        ? n.value
        : n.type === "TemplateElement"
          ? n.value.raw
          : null;
    if (v && WORD.test(v)) out.push({ value: v, line: code.slice(0, n.start).split("\n").length });
    for (const k of Object.keys(n)) {
      const c = n[k];
      if (Array.isArray(c)) c.forEach(visit);
      else if (c && typeof c.type === "string") visit(c);
    }
  };
  visit(parseAst(code));
  return out;
}

/** A bare word or domain matches only a literal that is exactly it; anything longer matches as a substring. */
const BARE =
  /^(eduwonderlab|eduwonderlab\.com|www\.eduwonderlab\.com|https:\/\/eduwonderlab\.com)$/i;
export const entryMatches = (entry, file, value) =>
  entry.file === file &&
  (BARE.test(entry.match) ? value === entry.match : value.includes(entry.match));

/** What a visitor can see or follow in an HTML page: text, label attributes, links. Scripts, styles and comments do not count. */
export function visibleMentions(html) {
  const body = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const found = [];
  for (const m of body.matchAll(/>([^<]+)</g))
    if (WORD.test(m[1])) found.push(`text "${m[1].trim().slice(0, 60)}"`);
  for (const m of body.matchAll(/\s(title|alt|aria-label|placeholder|content)="([^"]*)"/gi))
    if (/EduWonderLab/.test(m[2])) found.push(`${m[1]}="${m[2].slice(0, 60)}"`);
  for (const m of body.matchAll(/\s(href|action)="(https?:)?\/\/(www\.)?eduwonderlab\.com[^"]*"/gi))
    found.push(`link ${m[0].trim().slice(0, 80)}`);
  return found;
}

/**
 * Internal-looking links that the real router sends to eduwonderlab.com. This host redirects every path it does not serve
 * there, so a relative href can leave the site without ever naming it.
 */
export function offsiteLinks(html, pathname, route) {
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const out = new Set();
  for (const m of body.matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)) {
    const href = m[1].replace(/&amp;/g, "&");
    if (!href || href.startsWith("#") || /^(mailto|tel|data|javascript):/i.test(href)) continue;
    const url = new URL(href, `https://${LP}${pathname}`);
    if (url.hostname !== LP) continue;
    const answer = route(url);
    if (answer?.kind === "redirect" && /eduwonderlab\.com/i.test(answer.location)) out.add(href);
  }
  return [...out];
}

// ── self-tests: every detector must catch its planted leak and pass its clean twin ───────────────────────────────
function selfTest() {
  const t = (cond, msg) => cond || fail("SELF-TEST", msg);
  const lits = literalMentions(
    '// EduWonderLab in a comment\nconst a = "made by EduWonderLab"; const b = `x ${y} EduWonderLab`;',
  );
  t(
    lits.length === 2 && lits[0].line === 2,
    "literal scanner must find the string and template, never the comment",
  );
  t(
    literalMentions("const a = 1; /* eduwonderlab.com */").length === 0,
    "a block comment is not a mention",
  );
  const e = { file: "a.js", match: "EduWonderLab" };
  t(
    entryMatches(e, "a.js", "EduWonderLab") && !entryMatches(e, "a.js", "made by EduWonderLab"),
    "a bare-word entry must not cover a longer string",
  );
  t(
    entryMatches({ file: "a.js", match: "by EduWonderLab" }, "a.js", "made by EduWonderLab now") &&
      !entryMatches({ file: "b.js", match: "by EduWonderLab" }, "a.js", "by EduWonderLab"),
    "entries match by file and phrase",
  );
  const fake = (u) =>
    u.pathname.startsWith("/gone")
      ? { kind: "redirect", location: `https://eduwonderlab.com${u.pathname}` }
      : { kind: "serve" };
  t(
    offsiteLinks('<a href="../gone.html">x</a><a href="/gone/">y</a>', "/gone-dir/page.html", fake)
      .length === 2,
    "a relative or absolute link the router sends off-site must be flagged",
  );
  t(
    offsiteLinks(
      '<a href="/here/">x</a><a href="#a">y</a><a href="https://example.org/gone">z</a>',
      "/p/",
      fake,
    ).length === 0,
    "served, hash and third-party links are not off-site",
  );
  t(visibleMentions("<p>Powered by EduWonderLab</p>").length === 1, "visible text must be flagged");
  t(
    visibleMentions('<a href="https://eduwonderlab.com/x">Home</a>').length === 1,
    "a link to eduwonderlab.com must be flagged",
  );
  t(
    visibleMentions('<img alt="EduWonderLab logo">').length === 1,
    "a label attribute must be flagged",
  );
  t(
    visibleMentions(
      '<script>var a="EduWonderLab"</script><style>.x{}</style><div class="eduwonderlab-x"><!-- EduWonderLab --></div>',
    ).length === 0,
    "scripts, styles, comments and class names are not visible",
  );
}

// ── 1. FRONT ────────────────────────────────────────────────────────────────────────────────────────────────────
function checkFront(route) {
  const pages = walk("lp", (n) => n.endsWith(".html"));
  for (const f of pages) {
    const hit = read(f).match(/.{0,40}eduwonderlab.{0,30}/i);
    if (hit) fail("FRONT", `${f}: "${hit[0].trim()}"`);
    const pathname = `/${f.replace(/^lp\//, "").replace(/index\.html$/, "")}`;
    for (const href of offsiteLinks(read(f), pathname, route))
      fail("FRONT", `${f}: link "${href}" redirects to eduwonderlab.com`);
  }
  return pages.length;
}

// ── 2. STRINGS ──────────────────────────────────────────────────────────────────────────────────────────────────
function shellScripts() {
  const html = read("access-practice-lab/index.html");
  return [...html.matchAll(/<script[^>]+src="(\/(?:shared|assets)\/[^"?]+\.js)/g)]
    .map((m) => m[1].slice(1))
    .filter((f) => fs.existsSync(path.join(ROOT, f)));
}
function checkStrings() {
  const allow = JSON.parse(read("data/lp-separation-allowlist.json")).entries;
  for (const e of allow)
    if (!e.reason || e.reason.length < 40)
      fail("STRINGS", `allowlist ${e.file} "${e.match}": reason under 40 characters`);
  const isJs = (n) => /\.m?js$/.test(n) && !/\.(test|min|bundle)\.|\.spec\./.test(n);
  const files = [
    ...new Set([
      ...walk("access-practice-lab/src", isJs),
      ...walk("access-teacher", isJs),
      ...walk("lp/assets", isJs),
      ...shellScripts(),
      "assets/lp-brand-guard.js",
      "assets/nt-chrome.js",
    ]),
  ];
  const used = new Set();
  for (const f of files) {
    const code = read(f);
    if (!WORD.test(code)) continue;
    let lits;
    try {
      lits = literalMentions(code);
    } catch (err) {
      fail("STRINGS", `${f}: could not parse (${err.message.split("\n")[0]})`);
      continue;
    }
    for (const l of lits) {
      const hits = allow.filter((e) => entryMatches(e, f, l.value));
      if (!hits.length)
        fail(
          "STRINGS",
          `${f}:${l.line} names EduWonderLab with no allowlist entry: "${l.value.slice(0, 70)}"`,
        );
      for (const h of hits) used.add(h);
    }
  }
  // The two runtime files carry the word on purpose: it is what they look for. RUNTIME proves their behaviour.
  for (const e of allow)
    if (!used.has(e))
      fail(
        "STRINGS",
        `stale allowlist entry ${e.file} "${e.match}": nothing matches it now, delete it`,
      );
  return files.length;
}

// ── 3. HTML ─────────────────────────────────────────────────────────────────────────────────────────────────────
async function checkHtml() {
  const { brandLabHtml, languagePageRoute } = await import(
    pathToFileURL(path.join(ROOT, "functions/_lib/language-page.js")).href
  );
  const isHtml = (n) => n.endsWith(".html");
  const pages = [
    ...walk("access-practice-lab", isHtml),
    ...walk("access-teacher", isHtml),
    ...walk("learning-studios", isHtml),
    ...walk("bcpss-teachers", isHtml),
    ...walk("math/fluency-lab", isHtml),
  ].filter((f) => !/\/(node_modules|dist|tests?|fixtures)\//.test(f));
  for (const f of pages) {
    const pathname = `/${f.replace(/index\.html$/, "")}`;
    const out = brandLabHtml(read(f), pathname);
    for (const m of visibleMentions(out)) fail("HTML", `${pathname}: ${m}`);
    // A page this host does not serve itself is never shown here, so its links do not matter.
    if (languagePageRoute(new URL(`https://${LP}${pathname}`))?.kind !== "redirect")
      for (const href of offsiteLinks(out, pathname, languagePageRoute))
        fail("HTML", `${pathname}: link "${href}" redirects to eduwonderlab.com`);
    if (
      pathname.startsWith("/math/fluency-lab/") &&
      /<head/i.test(out) &&
      !out.includes("/assets/lp-brand-guard.js")
    )
      fail("HTML", `${pathname}: Fluency Lab page without the brand guard`);
  }
  return pages.length;
}

// ── 4. RUNTIME ──────────────────────────────────────────────────────────────────────────────────────────────────
function runIn(host, script, body) {
  const dom = new JSDOM(
    `<!doctype html><html><head><title>Math · EduWonderLab</title></head><body>${body}</body></html>`,
    {
      url: `https://${host}/access-practice-lab/Reading`,
      runScripts: "outside-only",
    },
  );
  // jsdom has no layout; nt-chrome.js asks where its corner dock may sit.
  dom.window.document.elementFromPoint = () => null;
  dom.window.eval(read(script));
  dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  return dom.window;
}
async function checkRuntime() {
  const chromeLp = runIn(LP, "assets/nt-chrome.js", "<main>x</main>");
  const chromeEwl = runIn("eduwonderlab.com", "assets/nt-chrome.js", "<main>x</main>");
  const footer = (w) => w.document.querySelector(".nt-chrome-footer");
  if (!footer(chromeEwl))
    fail(
      "RUNTIME",
      "control failed: nt-chrome.js no longer draws its footer on eduwonderlab.com, so the check proves nothing",
    );
  if (footer(chromeLp))
    fail("RUNTIME", "nt-chrome.js draws the Neft Teacher footer on thelanguagepage.com");

  const body =
    "<h1>EduWonderLab · Math</h1><h2>EDUWONDERLAB · MATH FLUENCY LAB</h2><img alt='EduWonderLab logo'><textarea>EduWonderLab</textarea><script>var k='EduWonderLab'</script>";
  const lp = runIn(LP, "assets/lp-brand-guard.js", body);
  const d = lp.document;
  const later = d.createElement("p");
  later.textContent = "Made by EduWonderLab";
  d.body.append(later);
  d.title = "Practice | EduWonderLab";
  await new Promise((r) => setTimeout(r, 20));
  if (
    /EduWonderLab/i.test(d.querySelector("h1").textContent + d.querySelector("h2").textContent) ||
    /EduWonderLab/.test(d.querySelector("img").alt)
  )
    fail("RUNTIME", "lp-brand-guard.js left EduWonderLab in the page");
  if (d.querySelector("h2").textContent !== "THE LANGUAGE PAGE · MATH FLUENCY LAB")
    fail("RUNTIME", "lp-brand-guard.js must keep capitals as capitals");
  if (/EduWonderLab/.test(later.textContent))
    fail("RUNTIME", "lp-brand-guard.js missed text added after load");
  if (/EduWonderLab/.test(d.title))
    fail("RUNTIME", "lp-brand-guard.js missed a title set after load");
  if (
    d.querySelector("textarea").value !== "EduWonderLab" ||
    !d.querySelector("script").textContent.includes("EduWonderLab")
  )
    fail("RUNTIME", "lp-brand-guard.js must never change form fields or scripts");
  const ewl = runIn("eduwonderlab.com", "assets/lp-brand-guard.js", body);
  if (!/EduWonderLab/.test(ewl.document.querySelector("h1").textContent))
    fail("RUNTIME", "lp-brand-guard.js changed eduwonderlab.com");
}

// ── 5. STUDIOS ──────────────────────────────────────────────────────────────────────────────────────────────────
async function checkStudios() {
  const { studioPageTitle } = await import(
    pathToFileURL(path.join(ROOT, "functions/_lib/studios-proxy.js")).href
  );
  const page =
    '<html><head><title>x</title></head><body><span>Powered by EduWonderLab</span><script>self.__next_f.push([1,"Powered by EduWonderLab"])</script></body></html>';
  if (/EduWonderLab/.test(studioPageTitle(page, "/studios/language", LP)))
    fail("STUDIOS", "the studios tagline still names EduWonderLab on thelanguagepage.com");
  if (
    !/Powered by EduWonderLab/.test(studioPageTitle(page, "/studios/language", "eduwonderlab.com"))
  )
    fail("STUDIOS", "the studios rewrite changed eduwonderlab.com");
}

// ── 6. SITEMAP ──────────────────────────────────────────────────────────────────────────────────────────────────
async function checkSitemap() {
  const url = pathToFileURL(path.join(ROOT, "access-practice-lab/src/sitemap.js")).href;
  const all = (await import(`${url}?host=node`)).DESTINATIONS;
  if (!all.some((d) => d.external))
    fail("SITEMAP", "control failed: no external destination exists, so the filter is untested");
  globalThis.location = { hostname: LP };
  try {
    const here = (await import(`${url}?host=lp`)).DESTINATIONS;
    for (const d of here.filter((x) => x.external))
      fail("SITEMAP", `external destination "${d.id}" is listed on thelanguagepage.com`);
  } finally {
    delete globalThis.location;
  }
}

selfTest();
const { languagePageRoute } = await import(
  pathToFileURL(path.join(ROOT, "functions/_lib/language-page.js")).href
);
// Control: the router must still send an unserved path off-site, or the link check proves nothing.
if (
  !/eduwonderlab\.com/.test(languagePageRoute(new URL(`https://${LP}/directory/`))?.location || "")
)
  fail("SELF-TEST", "the router no longer redirects /directory/ off-site; revisit the link check");
const front = checkFront(languagePageRoute);
const strings = checkStrings();
const pages = await checkHtml();
await checkRuntime();
await checkStudios();
await checkSitemap();
// A sweep that read almost nothing has verified almost nothing.
if (front < 150) fail("FLOOR", `only ${front} front-layer pages found (expected 150+)`);
if (strings < 800) fail("FLOOR", `only ${strings} scripts scanned (expected 800+)`);
if (pages < 40)
  fail("FLOOR", `only ${pages} lab/teacher/Fluency HTML pages checked (expected 40+)`);

if (failures.length) {
  console.error(`✗ validate:lp-separation — ${failures.length} problem(s):`);
  for (const f of failures.slice(0, 60)) console.error(`   ${f}`);
  process.exit(1);
}
console.log(
  `✓ validate:lp-separation — ${front} front-layer pages, ${strings} scripts, ${pages} lab/teacher/Fluency pages, runtime, studios and site map: no EduWonderLab name on thelanguagepage.com, and no link in its HTML leads to eduwonderlab.com (links drawn by scripts are not checked).`,
);

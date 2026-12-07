#!/usr/bin/env node
// Post-build: name the Teacher Hub's module graph in its <head>. The page loads about 190 small ES modules, and without
// this the browser finds each level of imports only after the level above has arrived. modulepreload fetches them
// together and runs nothing, so execution order and module identity are exactly what they were.
//
// Resolved to the same URLs the browser will request (query string included).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseAst } from "rolldown/parseAst";

const ORIGIN = "https://site.invalid";
const PAGE = "/access-teacher/";
const BEGIN = "<!-- teacher-preload:begin -->";
const END = "<!-- teacher-preload:end -->";

/** Import paths in `code`: static ones, plus literal import() calls when `lazy` is set. */
function specifiers(code, file, lazy = false) {
  const found = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    const named = /^(Import|Export)/.test(node.type) && node.source?.type === "Literal";
    if (named && (lazy || node.type !== "ImportExpression")) found.push(node.source.value);
    for (const key in node) if (key !== "parent") visit(node[key]);
  };
  visit(parseAst(code, { sourceType: "module" }, file).body);
  return found;
}

/**
 * The page's module entries, everything they import statically, and the panels its inline startup script import()s.
 * Other import() calls are real lazy loading (following them names hundreds of modules nobody asked for).
 */
export function modulePreloads(html, dist) {
  const seen = new Set();
  const queue = [];
  const add = (spec, base) => {
    if (!/^(\.{0,2}\/)/.test(spec)) return;
    const url = new URL(spec, base);
    if (url.origin !== ORIGIN || seen.has(url.href)) return;
    if (!existsSync(join(dist, decodeURIComponent(url.pathname)))) return;
    seen.add(url.href);
    queue.push(url);
  };
  const page = new URL(PAGE, ORIGIN);
  for (const [, attrs, body] of html.matchAll(
    /<script\b([^>]*type="module"[^>]*)>([\s\S]*?)<\/script>/g,
  )) {
    const src = attrs.match(/\bsrc="([^"]+)"/)?.[1];
    if (src) add(src, page);
    else for (const spec of specifiers(body, "inline.js", true)) add(spec, page);
  }
  for (let url = queue.shift(); url; url = queue.shift()) {
    const file = join(dist, decodeURIComponent(url.pathname));
    for (const spec of specifiers(readFileSync(file, "utf8"), file)) add(spec, url);
  }
  return [...seen].map((href) => href.slice(ORIGIN.length));
}

export function withPreloads(html, urls) {
  const bare = html.replace(new RegExp(`${BEGIN}[\\s\\S]*?${END}\\n?`), "");
  const links = urls.map((u) => `<link rel="modulepreload" href="${u}">`).join("\n");
  if (!bare.includes("</head>")) throw new Error("Teacher Hub page has no </head>");
  return bare.replace("</head>", () => `${BEGIN}\n${links}\n${END}\n</head>`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = join(dirname(fileURLToPath(import.meta.url)), "../dist");
  const file = join(dist, PAGE, "index.html");
  const html = readFileSync(file, "utf8");
  const urls = modulePreloads(html, dist);
  if (urls.length < 20) throw new Error(`only ${urls.length} Teacher Hub modules found`);
  writeFileSync(file, withPreloads(html, urls));
  console.log(`preload-access-teacher: ${urls.length} modules named in the Teacher Hub head.`);
}

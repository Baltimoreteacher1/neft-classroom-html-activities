// A page's markup -> plain text with "# " headings. The result is never markup: tags are dropped, scripts, styles and
// forms are dropped with their content, and a teacher's page shows the text escaped.

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "-",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  hellip: "...",
  eacute: "é",
  aacute: "á",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  ntilde: "ñ",
  times: "×",
  divide: "÷",
};
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (all, e) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? all;
    const cp = /^#x/i.test(e) ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
    return cp > 31 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff)
      ? String.fromCodePoint(cp)
      : " ";
  });

const DROP = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "math",
  "iframe",
  "object",
  "form",
  "select",
  "textarea",
  "button",
  "nav",
  "footer",
  "title",
]);
const BREAK =
  /^(p|div|section|article|main|header|aside|ul|ol|li|table|tr|br|hr|dl|dt|dd|blockquote|pre|figure|figcaption|h[1-6])$/;

/** One pass over the text; every step moves forward, so a broken page cannot make it loop or backtrack. */
export function htmlToText(html) {
  let out = "";
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt < 0) {
      out += decode(html.slice(i).replace(/\s+/g, " "));
      break;
    }
    out += decode(html.slice(i, lt).replace(/\s+/g, " "));
    if (html.startsWith("<!--", lt)) {
      const e = html.indexOf("-->", lt + 4);
      i = e < 0 ? html.length : e + 3;
      continue;
    }
    const m = /^<(\/?)([a-z][a-z0-9-]{0,30})/i.exec(html.slice(lt, lt + 34));
    if (!m) {
      const declaration = html[lt + 1] === "!" || html[lt + 1] === "?" || html[lt + 1] === "/";
      const e = declaration ? html.indexOf(">", lt) : lt;
      if (!declaration) out += "<";
      i = e < 0 ? html.length : e + 1;
      continue;
    }
    let gt = lt + m[0].length;
    for (let q = ""; gt < html.length; gt++) {
      const c = html[gt];
      if (q) {
        if (c === q) q = "";
      } else if (c === '"' || c === "'") q = c;
      else if (c === ">") break;
    }
    i = gt + 1;
    const tag = m[2].toLowerCase();
    if (DROP.has(tag) && !m[1]) {
      const close = new RegExp(`</${tag}[\\s>/]`, "gi");
      close.lastIndex = i;
      const end = close.exec(html);
      if (!end) break; // never closed: nothing after it can be trusted to be text
      const e = html.indexOf(">", end.index);
      i = e < 0 ? html.length : e + 1;
      continue;
    }
    if (BREAK.test(tag))
      out += !m[1] && /^h[1-6]$/.test(tag) ? "\n\n# " : /^(td|th)$/.test(tag) ? " " : "\n";
    else if (tag === "td" || tag === "th") out += m[1] ? "\t" : "";
  }
  return tidy(out);
}

/** Plain text without control or direction characters and without long runs of blank lines. */
export function tidy(text) {
  return String(text)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f​‎‏‪-‮⁠-⁩﻿]/g, "")
    .split("\n")
    .map((l) => l.replace(/[  ]+/g, " ").trim())
    .filter((l) => l !== "#")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// A small, inert XML reader for Office parts. Module workers have no DOMParser, and this one cannot be talked into
// more than reading tags and text: a DOCTYPE or ENTITY declaration is refused, only the five built-in entities and
// numeric references are decoded, and nothing is ever fetched or run.
import { SourceError } from "./limits.js";

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const MAX_DEPTH = 400;

function decodeEntities(s) {
  if (!s.includes("&")) return s;
  return s.replace(/&([^;&\s]{1,40});/g, (_, e) => {
    if (NAMED[e]) return NAMED[e];
    const m = /^#(?:x([0-9a-f]{1,6})|(\d{1,7}))$/i.exec(e);
    if (!m) throw new SourceError("xml", "unknown entity");
    const cp = m[1] ? Number.parseInt(m[1], 16) : Number(m[2]);
    return cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : "";
  });
}

/** Bytes as text. Office writes UTF-8, sometimes UTF-16 with a byte-order mark. */
export function decodeXml(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  return new TextDecoder().decode(bytes);
}

// A name starts only after a space, so a long run without "=" is read once, not from every letter.
const ATTR = /(?:^|\s)([^\s=/]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
function attributes(src) {
  const out = {};
  for (const m of src.matchAll(ATTR)) out[m[1]] = decodeEntities(m[2] ?? m[3] ?? "");
  return out;
}

/** Parse to nodes {name (no prefix), attrs (names as written), kids: [node|string]}. */
export function parseXml(text, budget) {
  const root = { name: "#root", attrs: {}, kids: [] };
  const stack = [root];
  let i = 0;
  let nodes = 0;
  while (i < text.length) {
    const lt = text.indexOf("<", i);
    const top = stack[stack.length - 1];
    if (lt < 0) {
      if (text.slice(i).trim()) throw new SourceError("corrupt", "text after the document");
      break;
    }
    if (lt > i && top !== root) top.kids.push(decodeEntities(text.slice(i, lt)));
    if (text.startsWith("<!--", lt)) {
      const e = text.indexOf("-->", lt + 4);
      if (e < 0) throw new SourceError("corrupt", "open comment");
      i = e + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", lt)) {
      const e = text.indexOf("]]>", lt + 9);
      if (e < 0) throw new SourceError("corrupt", "open CDATA");
      top.kids.push(text.slice(lt + 9, e));
      i = e + 3;
      continue;
    }
    if (text[lt + 1] === "!") throw new SourceError("xml", "declaration");
    if (text[lt + 1] === "?") {
      const e = text.indexOf("?>", lt + 2);
      if (e < 0) throw new SourceError("corrupt", "open instruction");
      i = e + 2;
      continue;
    }
    // A ">" may sit inside a quoted attribute value.
    let gt = lt + 1;
    for (let q = ""; gt < text.length; gt++) {
      const c = text[gt];
      if (q) {
        if (c === q) q = "";
      } else if (c === '"' || c === "'") q = c;
      else if (c === ">") break;
    }
    if (gt >= text.length) throw new SourceError("corrupt", "open tag");
    i = gt + 1;
    if (text[lt + 1] === "/") {
      const name = text.slice(lt + 2, gt).trim();
      if (stack.length < 2 || top.full !== name) throw new SourceError("corrupt", "tag order");
      stack.pop();
      continue;
    }
    const selfClose = text[gt - 1] === "/";
    const body = text.slice(lt + 1, selfClose ? gt - 1 : gt);
    const sp = body.search(/\s/);
    const full = sp < 0 ? body : body.slice(0, sp);
    const node = {
      name: full.slice(full.indexOf(":") + 1),
      full,
      attrs: sp < 0 ? {} : attributes(body.slice(sp)),
      kids: [],
    };
    if (++nodes > budget.lim.xmlNodes) throw new SourceError("too-many", "XML nodes");
    if (nodes % 5000 === 0) budget.tick();
    top.kids.push(node);
    if (!selfClose) {
      if (stack.length > MAX_DEPTH) throw new SourceError("xml", "nesting");
      stack.push(node);
    }
  }
  if (stack.length !== 1) throw new SourceError("corrupt", "unclosed tag");
  const doc = root.kids.find((k) => typeof k === "object");
  if (!doc) throw new SourceError("corrupt", "no root element");
  return doc;
}

/* ---------- walking helpers (by local name, so strict and transitional Office files read the same) ---------- */

/** Child elements. An mc:AlternateContent is replaced by its Choice (or, without one, its Fallback). */
export function kids(node, name) {
  const out = [];
  for (const k of node?.kids || []) {
    if (typeof k === "string") continue;
    if (k.name === "AlternateContent") {
      const els = k.kids.filter((x) => typeof x === "object");
      const pick = els.find((x) => x.name === "Choice") || els.find((x) => x.name === "Fallback");
      out.push(...kids(pick, name));
    } else if (!name || k.name === name) out.push(k);
  }
  return out;
}
export const kid = (node, ...path) => path.reduce((n, name) => n && kids(n, name)[0], node);

/** Every descendant element with this local name, in document order. */
export function all(node, name, out = []) {
  for (const k of kids(node)) {
    if (k.name === name) out.push(k);
    all(k, name, out);
  }
  return out;
}
/** Raw text inside a node. */
export const textOf = (node) =>
  (node?.kids || []).map((k) => (typeof k === "string" ? k : textOf(k))).join("");
/** An attribute by local name; a prefixed one (r:id) only when asked for with its colon (":id"). */
export function attr(node, name) {
  if (!node) return undefined;
  if (!name.startsWith(":")) return node.attrs[name];
  const key = Object.keys(node.attrs).find((k) => k.endsWith(name) && !k.startsWith("xmlns"));
  return key && node.attrs[key];
}

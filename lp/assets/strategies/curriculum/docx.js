// Word: the body in reading order, split at headings. Deleted tracked changes, field codes, comments, headers and
// footers are left out; tables, pictures and simple equations are kept.
import { clean, makePart, skipCounter, SourceError } from "./limits.js";
import { blips, equationInline, graphicKind, imageReader, openPackage } from "./ooxml.js";
import { all, attr, kid, kids, textOf } from "./xml.js";

/** Style id -> heading level (0 = title), from style names and outline levels. */
async function headingStyles(pkg, rels) {
  const path = [...rels.values()].find((r) => r.type === "styles")?.path;
  const doc = path && (await pkg.xml(path));
  const map = new Map();
  for (const s of kids(doc, "style")) {
    const name = attr(kid(s, "name"), ":val") || "";
    const outline = attr(kid(s, "pPr", "outlineLvl"), ":val");
    const m = /^heading (\d)$/i.exec(name);
    if (/^title$/i.test(name)) map.set(attr(s, ":styleId"), 0);
    else if (m) map.set(attr(s, ":styleId"), Number(m[1]));
    else if (outline != null && Number(outline) < 9)
      map.set(attr(s, ":styleId"), Number(outline) + 1);
  }
  return map;
}

function headingLevel(p, styles) {
  const pPr = kid(p, "pPr");
  const outline = attr(kid(pPr, "outlineLvl"), ":val");
  if (outline != null && Number(outline) < 9) return Number(outline) + 1;
  const id = attr(kid(pPr, "pStyle"), ":val");
  if (id == null) return null;
  if (styles.has(id)) return styles.get(id);
  const m = /^Heading(\d)$/i.exec(id);
  return m ? Number(m[1]) : null;
}

/** Rows of a table or cells of a row, seen through content controls but not into a table inside a cell. */
function direct(node, name) {
  return kids(node).flatMap((k) => {
    if (k.name === name) return [k];
    return /^(sdt|sdtContent|ins|customXml)$/.test(k.name) ? direct(k, name) : [];
  });
}

export async function readDocx(u8, budget, warn) {
  const pkg = await openPackage(u8, "docx", budget);
  const doc = await pkg.xml(pkg.main);
  const rels = await pkg.rels(pkg.main);
  const styles = await headingStyles(pkg, rels);
  const addImage = imageReader(pkg, budget, warn);
  const parts = [];
  let part;
  let skip;
  const open = (title, level) => {
    if (part) part.skipped = skip.list();
    const n = parts.length + 1;
    part = makePart(n, { en: `Section ${n}`, es: `Sección ${n}` }, { title, level });
    skip = skipCounter();
    parts.push(part);
  };
  open("", 0);

  async function drawing(node) {
    const inner = all(node, "graphicData")[0];
    const found = blips(node);
    const alt = clean(all(node, "docPr")[0]?.attrs.descr);
    for (const b of found) await addImage(b, rels, alt, part, skip);
    const boxes = all(node, "txbxContent");
    for (const box of boxes) await blocks(box, true);
    if (!found.length && !boxes.length) skip.add(graphicKind(inner?.attrs.uri));
  }

  /** Text of one paragraph's runs; drawings inside it are read into the current part. */
  async function runs(node) {
    let out = "";
    for (const k of kids(node)) {
      if (k.name === "t") out += textOf(k);
      else if (k.name === "tab") out += " ";
      else if (k.name === "br" || k.name === "cr") out += "\n";
      else if (k.name === "noBreakHyphen") out += "-";
      else if (k.name === "oMath" || k.name === "oMathPara") out += equationInline(k, skip, warn);
      else if (k.name === "drawing") await drawing(k);
      else if (k.name === "object") skip.add("embedded");
      else if (k.name === "pict") skip.add("image");
      else if (/^(r|ins|hyperlink|smartTag|sdt|sdtContent|fldSimple|moveTo|bdo|dir)$/.test(k.name))
        out += await runs(k);
      // del, moveFrom, instrText, comment marks and properties carry nothing a reader sees.
    }
    return out;
  }

  async function cellText(tc) {
    const out = [];
    for (const b of kids(tc)) {
      if (b.name === "p") out.push(clean(await runs(b)));
      else if (b.name === "tbl") for (const r of await rowsOf(b)) out.push(r.join(" "));
      else if (b.name === "sdt") out.push(await cellText(kid(b, "sdtContent")));
    }
    return out.filter(Boolean).join(" ");
  }
  async function rowsOf(tbl) {
    const rows = [];
    for (const tr of direct(tbl, "tr")) {
      budget.tick();
      const row = [];
      for (const tc of direct(tr, "tc")) {
        const pr = kid(tc, "tcPr");
        const span = Number(attr(kid(pr, "gridSpan"), ":val")) || 1;
        const merge = kid(pr, "vMerge");
        if (span > 1 || merge) warn("merged-cells");
        row.push(merge && attr(merge, ":val") !== "restart" ? "" : await cellText(tc));
        for (let i = 1; i < Math.min(span, 60); i++) row.push("");
      }
      rows.push(row);
    }
    return rows;
  }

  async function blocks(body, inBox = false) {
    for (const b of kids(body)) {
      budget.tick();
      if (b.name === "p") {
        const level = inBox ? null : headingLevel(b, styles);
        const lines = (await runs(b)).split("\n").map(clean).filter(Boolean);
        if (level != null && lines.length) open(lines.join(" "), level);
        else part.text.push(...lines);
      } else if (b.name === "tbl") part.tables.push(await rowsOf(b));
      else if (/^(sdt|sdtContent|ins|customXml)$/.test(b.name)) await blocks(b, inBox);
      if (parts.length > budget.lim.rows) throw new SourceError("too-many", "sections");
    }
  }
  await blocks(kid(doc, "body"));
  part.skipped = skip.list();
  const kept = parts.filter(
    (p) => p.title || p.text.length || p.tables.length || p.images.length || p.skipped.length,
  );
  return kept.map((p, i) => ({
    ...p,
    n: i + 1,
    label: { en: `Section ${i + 1}`, es: `Sección ${i + 1}` },
  }));
}

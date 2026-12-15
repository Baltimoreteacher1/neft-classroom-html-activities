// PowerPoint: slides in the order the deck shows them, with titles, paragraphs, simple tables, speaker notes and
// pictures. What cannot be carried over (charts, animation, media...) is counted on the slide it came from.
import { clean, makePart, skipCounter, SourceError } from "./limits.js";
import { equationInline, graphicKind, imageReader, openPackage } from "./ooxml.js";
import { all, attr, kid, kids, textOf } from "./xml.js";

const FURNITURE = new Set(["sldNum", "dt", "ftr", "hdr"]); // page number, date, footer, header
const placeholder = (shape) => kid(shape, "nvSpPr", "nvPr", "ph")?.attrs.type;

/** One a:p as lines of text (a line break inside a paragraph starts a new line). */
function paragraph(p, skip, warn) {
  let out = "";
  const walk = (node) => {
    for (const k of kids(node)) {
      if (k.name === "r") out += textOf(kid(k, "t"));
      else if (k.name === "br") out += "\n";
      else if (k.name === "fld") {
        if (!/^(slidenum|datetime)/i.test(k.attrs.type || "")) out += textOf(kid(k, "t"));
      } else if (k.name === "oMath" || k.name === "oMathPara") out += equationInline(k, skip, warn);
      else if (k.name === "m") walk(k); // a14:m wraps an equation
    }
  };
  walk(p);
  return out.split("\n").map(clean).filter(Boolean);
}
const paragraphs = (body, skip, warn) => kids(body, "p").flatMap((p) => paragraph(p, skip, warn));

function table(tbl, skip, warn) {
  return kids(tbl, "tr").map((tr) =>
    kids(tr, "tc").map((tc) => {
      if (tc.attrs.gridSpan > 1 || tc.attrs.rowSpan > 1) warn("merged-cells");
      if (tc.attrs.hMerge === "1" || tc.attrs.vMerge === "1") return "";
      return paragraphs(kid(tc, "txBody"), skip, warn).join(" ");
    }),
  );
}

/** Animation effects on a slide. Playing a video is also stored as timing, so "mediacall" is not counted. */
function animations(sld) {
  const timing = kid(sld, "timing");
  if (!timing) return 0;
  return all(timing, "cTn").filter((x) => x.attrs.presetClass && x.attrs.presetClass !== "mediacall")
    .length;
}

async function readShapes(tree, ctx) {
  const { part, skip, warn, addImage, rels } = ctx;
  for (const s of kids(tree)) {
    if (s.name === "grpSp") {
      await readShapes(s, ctx);
    } else if (s.name === "sp") {
      const ph = placeholder(s);
      if (FURNITURE.has(ph)) continue;
      const lines = paragraphs(kid(s, "txBody"), skip, warn);
      if ((ph === "title" || ph === "ctrTitle") && !part.title) part.title = lines.join(" ");
      else part.text.push(...lines);
      // Canva and Google Slides exports often place a picture as the fill of a shape.
      const fill = kid(s, "spPr", "blipFill", "blip");
      if (fill) await addImage(fill, rels, clean(kid(s, "nvSpPr", "cNvPr")?.attrs.descr), part, skip);
    } else if (s.name === "pic") {
      const nv = kid(s, "nvPicPr", "nvPr");
      if (kids(nv).some((x) => /^(video|audio|quickTime)File$|^wavAudioFile$/.test(x.name))) {
        skip.add("media"); // the picture here is only the poster of the video
        continue;
      }
      const blip = kid(s, "blipFill", "blip");
      if (blip)
        await addImage(blip, rels, clean(kid(s, "nvPicPr", "cNvPr")?.attrs.descr), part, skip);
    } else if (s.name === "graphicFrame") {
      const data = kid(s, "graphic", "graphicData");
      const tbl = kid(data, "tbl");
      if (tbl) part.tables.push(table(tbl, skip, warn));
      else skip.add(graphicKind(data?.attrs.uri));
    } else if (s.name === "contentPart") skip.add("other"); // ink
  }
}

/** Speaker notes: the body text of the notes page, without its slide picture and number. */
function notesText(doc, skip, warn) {
  return kids(kid(doc, "cSld", "spTree"), "sp")
    .filter((s) => placeholder(s) === "body")
    .flatMap((s) => paragraphs(kid(s, "txBody"), skip, warn));
}

export async function readPptx(u8, budget, warn) {
  const pkg = await openPackage(u8, "pptx", budget);
  const deck = await pkg.xml(pkg.main);
  const deckRels = await pkg.rels(pkg.main);
  const order = kids(kid(deck, "sldIdLst"), "sldId").map((x) => deckRels.get(attr(x, ":id")));
  if (!order.length) throw new SourceError("empty");
  if (order.length > budget.lim.slides) throw new SourceError("too-many", "slides");
  const addImage = imageReader(pkg, budget, warn);
  const parts = [];
  for (const [i, rel] of order.entries()) {
    budget.tick();
    budget.progress(i, order.length);
    const doc = rel?.path && (await pkg.xml(rel.path));
    if (!doc) throw new SourceError("corrupt", "missing slide");
    const n = i + 1;
    const part = makePart(n, { en: `Slide ${n}`, es: `Diapositiva ${n}` });
    const skip = skipCounter();
    const rels = await pkg.rels(rel.path);
    const background = kid(doc, "cSld", "bg", "bgPr", "blipFill", "blip");
    if (background) await addImage(background, rels, "", part, skip);
    await readShapes(kid(doc, "cSld", "spTree"), { part, skip, warn, addImage, rels });
    skip.add("animation", animations(doc));
    const notes = [...rels.values()].find((r) => r.type === "notesSlide" && !r.external);
    if (notes) part.notes = notesText(await pkg.xml(notes.path), skip, warn);
    if (doc.attrs.show === "0" || doc.attrs.show === "false") {
      part.hidden = true;
      warn("hidden-slides");
    }
    part.skipped = skip.list();
    parts.push(part);
  }
  return parts;
}

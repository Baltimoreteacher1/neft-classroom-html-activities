// PowerPoint (.pptx) writer for the lab's neutral document model (src/download/model.js blocks). No dependencies: the
// package is OpenXML in a stored ZIP (assets/lib/zip-store.js), the same way the Word writer works, so a browser builds a
// real PowerPoint file. A 16:9 deck with one title and one theme: a title slide, then one slide per heading and per item
// (a picture on the left and the item's text on the right, or a grid of pictures). All text is real text boxes, so it
// edits normally in PowerPoint, Keynote and Google Slides, and every picture carries its alt text.
//
//   toPptx(doc, { images })  → Uint8Array. `images` maps a picture block's `png` path to its bytes; a picture with no
//                              bytes falls back to its alt text, so the deck never silently drops an item.
//   deckText(doc)           → the slides' text, for tests.
import { zipStore } from "../../../assets/lib/zip-store.js";
import { clean, esc } from "../download/docx-writer.js";

const EMU = 914400;
const IN = (n) => Math.round(n * EMU);
const SLIDE = { w: 13.333, h: 7.5 };
const MARGIN = 0.6;
const BODY_TOP = 1.45;
const BODY_H = 5.55;
const COLOR = {
  navy: "143361",
  ink: "182230",
  mute: "475467",
  teal: "0F766E",
  bg: "FAF9F6",
  line: "C8D1DC",
};

/* ------------------------------------------------------------------ doc blocks → slide plans */

const isNumbered = (text) => /^\s*\d+\.\s*$/.test(text || "");
const plain = (it) =>
  typeof it === "string"
    ? it
    : [it.mark, it.letter ? `${it.letter}.` : "", it.visual, it.text].filter(Boolean).join(" ");

/** Estimated wrapped lines for a text at `pt` in a box `widthIn` wide. */
const wrapLines = (text, pt, widthIn) =>
  Math.max(1, Math.ceil((String(text).length * pt * 0.5) / (widthIn * 72)));

function planSlides(doc) {
  const slides = [];
  let cur = null;
  const start = (title) => {
    cur = { title: title || doc.title, lines: [], image: null, gallery: null };
    slides.push(cur);
    return cur;
  };
  const line = (text, o = {}) => {
    if (!cur) start(doc.title);
    for (const part of String(text ?? "").split("\n")) cur.lines.push({ text: part, ...o });
  };
  // Title slide.
  start(doc.title);
  line(doc.meta, { size: 22, color: COLOR.mute });
  line(
    `${doc.labels?.name || "Name"}: ______________________      ${doc.labels?.date || "Date"}: ______________`,
    { size: 20 },
  );
  cur = null;

  const blocks = doc.blocks;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const next = blocks[i + 1];
    switch (b.t) {
      case "h":
        start(b.text).heading = true;
        break;
      case "label":
        // An item label that is followed by its picture opens an item slide (picture left, text right).
        if (next?.t === "picture")
          start(isNumbered(b.text) ? `Item ${b.text.replace(/\D/g, "")}` : b.text);
        else line(b.text, { bold: true });
        break;
      case "p":
        if (b.strong && (next?.t === "choices" || next?.t === "gallery" || next?.t === "list")) {
          const qTitle = /^\s*(\d+)\./.test(b.text) ? `Question ${/^\s*(\d+)\./.exec(b.text)[1]}` : doc.title;
          // A heading slide that holds only its one line (for example "Question") becomes the first question's slide.
          if (cur?.heading && cur.lines.length <= 1 && !cur.image && !cur.gallery) {
            cur.title = qTitle;
            cur.heading = false;
            cur.lines = [];
          } else start(qTitle);
          cur.lines.push({ text: b.text, bold: true, size: 28 });
        } else line(b.text, { italic: b.em, bold: b.strong });
        break;
      case "note":
        line(b.text, { italic: true });
        break;
      case "picture":
        if (!cur || cur.image || cur.gallery) start(doc.title);
        cur.image = b;
        break;
      case "gallery": {
        const per = (b.cols || 3) * 2;
        for (let k = 0; k < b.items.length; k += per) {
          const keepHere = k === 0 && cur && !cur.image && !cur.gallery && cur.lines.length <= 3;
          if (!keepHere) start(cur?.title || doc.title);
          cur.gallery = { cols: b.cols || 3, items: b.items.slice(k, k + per) };
        }
        break;
      }
      case "passage":
        start(b.title || doc.title);
        for (const p of b.paras) line(p, { size: 22 });
        break;
      case "script":
        line(b.label, { bold: true });
        for (const l of b.lines) line(l);
        break;
      case "choices":
        for (const it of b.items) line(plain(it), { indent: true });
        break;
      case "list":
        for (const it of b.items)
          line(`${b.box ? `${b.box}  ` : "•  "}${plain(it)}`, { indent: true });
        break;
      case "lines":
        for (let k = 0; k < b.n; k++) line("_".repeat(52), { color: COLOR.mute });
        break;
      case "table":
        if (cur && cur.lines.length > 2) start(b.caption || doc.title);
        if (b.caption) line(b.caption, { bold: true });
        if (b.headers) line(b.headers.join("   |   "), { bold: true });
        for (const r of b.rows) line(r.join("   |   "));
        break;
      case "help":
        line(b.title, { bold: true });
        line(b.note, { italic: true });
        blocks.splice(i + 1, 0, ...b.blocks);
        break;
      case "link":
        if (!cur?.footer) start("About this activity").footer = true;
        line(`${b.label}: ${b.url}`, { size: 16, color: COLOR.mute });
        break;
      case "honest":
        if (!cur?.footer) start("About this activity").footer = true;
        line(b.text, { size: 16, italic: true, color: COLOR.mute });
        break;
      case "pagebreak":
        cur = null;
        break;
      default:
        throw new Error(`pptx: unknown block "${b.t}"`);
    }
  }
  return paginate(slides);
}

/** Split a slide whose text would run off the bottom into "(continued)" slides. */
function paginate(slides) {
  const out = [];
  for (const s of slides) {
    const width = s.image ? 7.2 : SLIDE.w - MARGIN * 2;
    const cap = s.gallery ? 3 : s.image ? 11 : 12;
    let rows = [];
    let used = 0;
    const push = (lines, first) =>
      out.push({
        ...s,
        title: first ? s.title : `${s.title} (continued)`,
        lines,
        image: first ? s.image : null,
        gallery: first ? s.gallery : null,
      });
    let first = true;
    for (const l of s.lines) {
      const n = wrapLines(l.text, l.size || 20, width - (l.indent ? 0.4 : 0));
      if (used + n > cap && rows.length) {
        push(rows, first);
        first = false;
        rows = [];
        used = 0;
      }
      rows.push(l);
      used += n;
    }
    push(rows, first);
  }
  return out;
}

/** The slides' visible text, for tests and search. */
export function deckText(doc) {
  const out = [];
  for (const s of planSlides(structuredClone(doc))) {
    out.push(s.title, ...s.lines.map((l) => l.text));
    if (s.image?.alt) out.push(s.image.alt);
    for (const it of s.gallery?.items || []) out.push(it.label || "", it.alt || "");
  }
  return out.filter(Boolean).join("\n");
}

/* ------------------------------------------------------------------ OpenXML parts */

const NS_P =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const run = (text, { size = 24, bold = false, italic = false, color = COLOR.ink } = {}) =>
  `<a:r><a:rPr lang="en-US" sz="${size * 100}"${bold ? ' b="1"' : ""}${italic ? ' i="1"' : ""} dirty="0"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:rPr><a:t>${esc(clean(text))}</a:t></a:r>`;
const para = (l) =>
  `<a:p><a:pPr${l.indent ? ' marL="342900"' : ""}><a:spcBef><a:spcPts val="${l.size > 22 ? 0 : 300}"/></a:spcBef></a:pPr>${l.text ? run(l.text, l) : '<a:endParaRPr lang="en-US" sz="2400"/>'}</a:p>`;

const xfrm = (x, y, w, h) =>
  `<a:xfrm><a:off x="${IN(x)}" y="${IN(y)}"/><a:ext cx="${IN(w)}" cy="${IN(h)}"/></a:xfrm>`;

function textBox(id, name, x, y, w, h, lines) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${esc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0"><a:normAutofit/></a:bodyPr><a:lstStyle/>${lines.map(para).join("")}</p:txBody></p:sp>`;
}

function titleShape(id, text) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Title"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${esc(clean(text))}</a:t></a:r></a:p></p:txBody></p:sp>`;
}

function pictureShape(id, rid, alt, x, y, w, h) {
  return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Picture ${id}" descr="${esc(clean(alt))}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:ln w="12700"><a:solidFill><a:srgbClr val="${COLOR.line}"/></a:solidFill></a:ln></p:spPr></p:pic>`;
}

/** The slide XML and its image relationships: rels = [{ id, media }]. */
function slideXml(s, imageFor, isTitle) {
  const shapes = [];
  const rels = [];
  let id = 2;
  const addImage = (png) => {
    const media = imageFor(png);
    if (!media) return null;
    const rid = `rId${rels.length + 2}`;
    rels.push({ id: rid, media });
    return rid;
  };
  shapes.push(titleShape(id++, s.title));
  const left = MARGIN;
  const fullW = SLIDE.w - MARGIN * 2;
  let top = BODY_TOP;
  if (isTitle) {
    shapes.push(textBox(id++, "Details", left, 3.6, fullW, 2.4, s.lines));
  } else if (s.gallery) {
    if (s.lines.length) {
      const h = Math.min(
        1.7,
        s.lines.reduce((n, l) => n + wrapLines(l.text, l.size || 20, fullW) * 0.42, 0.1),
      );
      shapes.push(textBox(id++, "Text", left, top, fullW, h, s.lines));
      top += h + 0.15;
    }
    const cols = s.gallery.cols;
    const gap = 0.3;
    const rowsN = Math.ceil(s.gallery.items.length / cols);
    const LABEL = 0.55;
    const availH = SLIDE.h - 0.3 - top;
    const ch = Math.min(((fullW - gap * (cols - 1)) / cols) * 0.75, cols >= 4 ? 2.1 : 2.5, (availH - rowsN * LABEL) / rowsN);
    const cw = ch / 0.75;
    s.gallery.items.forEach((it, k) => {
      const x = left + (k % cols) * (cw + gap);
      const y = top + Math.floor(k / cols) * (ch + LABEL + 0.1);
      const rid = addImage(it.png);
      if (rid) shapes.push(pictureShape(id++, rid, it.alt, x, y, cw, ch));
      else
        shapes.push(
          textBox(id++, "Picture description", x, y, cw, ch, [
            { text: `[${it.alt}]`, italic: true, size: 14 },
          ]),
        );
      if (it.label)
        shapes.push(
          textBox(id++, "Caption", x, y + ch + 0.08, cw, 0.5, [
            { text: it.label, bold: true, size: 18 },
          ]),
        );
    });
  } else if (s.image) {
    const rid = addImage(s.image.png);
    const pw = 4.8;
    if (rid) shapes.push(pictureShape(id++, rid, s.image.alt, left, top + 0.1, pw, pw * 0.75));
    else
      shapes.push(
        textBox(id++, "Picture description", left, top + 0.1, pw, 2.4, [
          { text: `[${s.image.alt}]`, italic: true, size: 16 },
        ]),
      );
    shapes.push(
      textBox(id++, "Text", left + pw + 0.5, top + 0.1, fullW - pw - 0.5, BODY_H - 0.2, s.lines),
    );
  } else {
    shapes.push(textBox(id++, "Text", left, top, fullW, BODY_H, s.lines));
  }
  const xml = `${XML}<p:sld ${NS_P}><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join("")}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
  return { xml, rels };
}

const THEME = `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Language Page"><a:themeElements><a:clrScheme name="Language Page"><a:dk1><a:srgbClr val="${COLOR.ink}"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="${COLOR.navy}"/></a:dk2><a:lt2><a:srgbClr val="${COLOR.bg}"/></a:lt2><a:accent1><a:srgbClr val="${COLOR.navy}"/></a:accent1><a:accent2><a:srgbClr val="${COLOR.teal}"/></a:accent2><a:accent3><a:srgbClr val="B45309"/></a:accent3><a:accent4><a:srgbClr val="C8553D"/></a:accent4><a:accent5><a:srgbClr val="E2A72E"/></a:accent5><a:accent6><a:srgbClr val="3FA79A"/></a:accent6><a:hlink><a:srgbClr val="0B5BD3"/></a:hlink><a:folHlink><a:srgbClr val="475467"/></a:folHlink></a:clrScheme><a:fontScheme name="Language Page"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Language Page"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="28575"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

const titlePh = (id) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Title"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr>${xfrm(MARGIN, 0.35, SLIDE.w - MARGIN * 2, 0.95)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>Click to edit the title</a:t></a:r></a:p></p:txBody></p:sp>`;
const GROUP =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

const MASTER = `${XML}<p:sldMaster ${NS_P}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="${COLOR.bg}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GROUP}${titlePh(2)}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="3200" b="1"><a:solidFill><a:srgbClr val="${COLOR.navy}"/></a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="2000"><a:solidFill><a:srgbClr val="${COLOR.ink}"/></a:solidFill><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="2000"><a:solidFill><a:srgbClr val="${COLOR.ink}"/></a:solidFill><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`;

const LAYOUT = `${XML}<p:sldLayout ${NS_P} type="titleOnly" preserve="1"><p:cSld name="Title Only"><p:spTree>${GROUP}${titlePh(2)}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

const rels = (items) =>
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([id, type, target, mode]) => `<Relationship Id="${id}" Type="${type}" Target="${esc(target)}"${mode ? ` TargetMode="${mode}"` : ""}/>`).join("")}</Relationships>`;

/** The deck as a .pptx (Uint8Array). */
export function toPptx(doc, { images = null } = {}) {
  const plan = planSlides(structuredClone(doc));
  const media = new Map(); // png path → { name, bytes }
  const imageFor = (path) => {
    const bytes = images?.get(path);
    if (!bytes) return null;
    if (!media.has(path)) media.set(path, { name: `image${media.size + 1}.png`, bytes });
    return media.get(path).name;
  };
  const files = {};
  const slideRels = [];
  plan.forEach((s, i) => {
    const { xml, rels: r } = slideXml(s, imageFor, i === 0);
    files[`ppt/slides/slide${i + 1}.xml`] = xml;
    files[`ppt/slides/_rels/slide${i + 1}.xml.rels`] = rels([
      ["rId1", `${REL}/slideLayout`, "../slideLayouts/slideLayout1.xml"],
      ...r.map((x) => [x.id, `${REL}/image`, `../media/${x.media}`]),
    ]);
    slideRels.push([`rId${i + 2}`, `${REL}/slide`, `slides/slide${i + 1}.xml`]);
  });
  for (const m of media.values()) files[`ppt/media/${m.name}`] = m.bytes;
  const title = esc(clean(doc.title));
  files["[Content_Types].xml"] =
    `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${plan.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join("")}</Types>`;
  files["_rels/.rels"] = rels([
    ["rId1", `${REL}/officeDocument`, "ppt/presentation.xml"],
    [
      "rId2",
      "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties",
      "docProps/core.xml",
    ],
  ]);
  files["docProps/core.xml"] =
    `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${title}</dc:title><dc:language>${doc.lang === "es" ? "es" : "en"}</dc:language></cp:coreProperties>`;
  files["ppt/presentation.xml"] =
    `${XML}<p:presentation ${NS_P} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${plan.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${IN(SLIDE.w)}" cy="${IN(SLIDE.h)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
  files["ppt/_rels/presentation.xml.rels"] = rels([
    ["rId1", `${REL}/slideMaster`, "slideMasters/slideMaster1.xml"],
    ...slideRels,
    [`rId${plan.length + 2}`, `${REL}/theme`, "theme/theme1.xml"],
  ]);
  files["ppt/slideMasters/slideMaster1.xml"] = MASTER;
  files["ppt/slideMasters/_rels/slideMaster1.xml.rels"] = rels([
    ["rId1", `${REL}/slideLayout`, "../slideLayouts/slideLayout1.xml"],
    ["rId2", `${REL}/theme`, "../theme/theme1.xml"],
  ]);
  files["ppt/slideLayouts/slideLayout1.xml"] = LAYOUT;
  files["ppt/slideLayouts/_rels/slideLayout1.xml.rels"] = rels([
    ["rId1", `${REL}/slideMaster`, "../slideMasters/slideMaster1.xml"],
  ]);
  files["ppt/theme/theme1.xml"] = THEME;
  return zipStore(files);
}

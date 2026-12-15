// What PowerPoint, Word and Excel files share: opening the package safely, following its relationships, pictures,
// and turning simple equations into plain text. External targets are noted and never fetched.
import { hashBytes, SourceError } from "./limits.js";
import { all, attr, decodeXml, kid, kids, parseXml, textOf } from "./xml.js";
import { openZip } from "./zip.js";

const MAIN = {
  pptx: "ppt/presentation.xml",
  docx: "word/document.xml",
  xlsx: "xl/workbook.xml",
};

/** "ppt/slides/slide1.xml" + "../media/a.png" -> "ppt/media/a.png" */
export function resolvePath(base, target) {
  if (target.startsWith("/")) return target.slice(1);
  const out = base.split("/").slice(0, -1);
  for (const seg of target.split("/")) {
    if (seg === "..") out.pop();
    else if (seg && seg !== ".") out.push(seg);
  }
  return out.join("/");
}

/** Open an Office package and check that it is the kind its name says. */
export async function openPackage(u8, kind, budget) {
  const zip = openZip(u8, budget);
  if (zip.names.some((n) => /vbaproject|vbadata|(^|\/)activex\//i.test(n)))
    throw new SourceError("macro");
  if (zip.has("EncryptedPackage")) throw new SourceError("encrypted");
  if (!zip.has("[Content_Types].xml")) throw new SourceError("signature", "not an Office file");
  const xml = async (path) => {
    const bytes = await zip.bytes(path);
    return bytes && parseXml(decodeXml(bytes), budget);
  };
  const types = await xml("[Content_Types].xml");
  if (kids(types).some((x) => /macroEnabled|vbaProject/i.test(x.attrs.ContentType || "")))
    throw new SourceError("macro");
  const rels = async (path) => {
    const at = path.lastIndexOf("/") + 1;
    const doc = await xml(`${path.slice(0, at)}_rels/${path.slice(at)}.rels`);
    const map = new Map();
    for (const r of kids(doc, "Relationship")) {
      const external = /^external$/i.test(r.attrs.TargetMode || "");
      map.set(r.attrs.Id, {
        type: (r.attrs.Type || "").split("/").pop(),
        external,
        path: external ? "" : resolvePath(path, r.attrs.Target || ""),
      });
    }
    return map;
  };
  // The main part is normally at a fixed path; the package relationships are the authority.
  const start = [...(await rels("")).values()].find((r) => r.type === "officeDocument")?.path;
  const main = start && zip.has(start) ? start : MAIN[kind];
  if (!zip.has(main) || main.split("/")[0] !== MAIN[kind].split("/")[0])
    throw new SourceError("signature", "another kind of Office file");
  return { zip, xml, rels, main };
}

/* ---------- pictures ---------- */

/** The type of a raster picture from its first bytes, or "" when it is something else (SVG, EMF, WMF, TIFF...). */
export function imageType(b) {
  const at = (i, ...v) => v.every((x, k) => b[i + k] === x);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x47, 0x49, 0x46, 0x38)) return "image/gif";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return "";
}

/** One picture reader per file: caps per picture and in total, and the same picture is unpacked only once. */
export function imageReader(pkg, budget, warn) {
  const seen = new Map();
  let total = 0;
  return async function add(blip, rels, alt, part, skip) {
    const rel = rels.get(attr(blip, ":embed"));
    if (!rel || rel.external) {
      if (attr(blip, ":link") || rel?.external) warn("linked-images");
      skip.add("image");
      return;
    }
    if (!seen.has(rel.path)) {
      let image = null;
      if (seen.size >= budget.lim.images || total >= budget.lim.imagesTotalBytes) warn("image-limit");
      else {
        const bytes = await pkg.zip.bytes(rel.path);
        const type = bytes ? imageType(bytes) : "";
        if (type && (bytes.length > budget.lim.imageBytes || total + bytes.length > budget.lim.imagesTotalBytes))
          warn("image-limit");
        else if (type) {
          total += bytes.length;
          image = { id: `i-${hashBytes(bytes)}`, name: rel.path.split("/").pop(), type, bytes };
        }
      }
      seen.set(rel.path, image);
    }
    const image = seen.get(rel.path);
    if (!image) skip.add("image");
    else if (!part.images.some((x) => x.id === image.id)) part.images.push({ ...image, alt });
  };
}

/* ---------- equations ---------- */

const simple = (s) => /^[\w.]+$/.test(s);
const group = (s) => (simple(s) ? s : `(${s})`);

/**
 * An Office equation as plain text, only when plain text says the same thing: runs of characters and fractions.
 * Anything with other structure (roots, matrices, exponents...) returns null and is counted, never guessed.
 */
export function equationText(math) {
  let out = "";
  for (const k of kids(math)) {
    if (k.name === "r") out += kids(k, "t").map(textOf).join("");
    else if (k.name === "f") {
      const num = equationText(kid(k, "num"));
      const den = equationText(kid(k, "den"));
      if (!num || !den) return null;
      out += `${group(num)}/${group(den)}`;
    } else if (/^oMath(Para)?$/.test(k.name)) {
      const inner = equationText(k);
      if (inner == null) return null;
      out += inner;
    } else if (!/Pr$/.test(k.name)) return null;
  }
  return out.trim() || null;
}
/** Equation text for a paragraph; an unreadable one leaves a visible marker and is counted. */
export function equationInline(math, skip, warn) {
  const text = equationText(math);
  if (text) {
    warn("equation-text");
    return text;
  }
  skip.add("equation");
  return " [?] ";
}

/** Count a drawing that cannot be carried over, by the kind of content it names. */
export function graphicKind(uri = "") {
  if (/chart/i.test(uri)) return "chart";
  if (/diagram/i.test(uri)) return "smartart";
  if (/ole|object/i.test(uri)) return "embedded";
  return "other";
}
export const blips = (node) => all(node, "blip");

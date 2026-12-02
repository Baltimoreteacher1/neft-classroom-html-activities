#!/usr/bin/env node
/**
 * inventory.mjs: census of every raster image the site can show, for the image alt-text audit.
 *
 * One record per UNIQUE FILE CONTENT (sha256), listing every path that holds it and every
 * page <img> that references it with its alt text, in `git ls-files` order. Rasters no HTML
 * page references are kept when code (js/css/json) names them, or when they live in a site
 * asset folder, because a script can still put them in front of a student.
 *
 * Skipped on purpose and listed under `skipped` (never sent to AWS):
 *   privacy      path matches roster|student-work|grades|submissions|private|backup|export
 *   possible-photo  camera EXIF (make/model/GPS), a photo-style file name, a video poster frame, or a
 *                   publisher stock JPEG (a .jpg under lessons/<id>/reveal-assets): a real person may be in it
 *   too-small    under 80px on a side (Rekognition's floor): nothing readable to audit
 *   unreadable   sharp cannot decode it
 *   external     http(s) src (not ours to audit) and data: URIs are counted, not stored
 * SVG is excluded by design (text in SVG is already text).
 *
 * Cache: $IMAGE_AUDIT_STATE (default ~/neft-backups/aws-credits/vision/). Holds no secrets.
 *   node tools/image-audit/inventory.mjs [--out <dir>]
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const STATE_DIR =
  process.env.IMAGE_AUDIT_STATE || join(homedir(), "neft-backups", "aws-credits", "vision");

/** Same pattern the AWS credits tooling uses everywhere (tools/aws-credits addendum). */
export const PRIVACY_EXCLUDE = /roster|student-work|grades|submissions|private|backup|export/i;
export const RASTER_RE = /\.(png|jpe?g|webp|gif|avif)$/i;
export const MIN_SIDE = 80;

/** Folders that are dev evidence, not site content. A raster here is audited only if a page references it. */
const DEV_ONLY =
  /^(docs|reports|\.qa-logs|output|tests?|tour|personal|node_modules|research|evidence|audit|scripts|tools|night-shift)\//i;
const DEV_ONLY_ANY =
  /(^|\/)(snapshots?|baselines?|before|after|screenshots?|lab-qa|visual-baseline)\//i;
const PHOTO_NAME =
  /(^|[\/_-])(photo|photograph|headshot|portrait|selfie|staff|teachers?-photo|class-?pic|group-?photo|poster|IMG_?\d|DSC_?\d|PXL_|\d{8}_\d{6})|reveal-assets\/[^/]*\.jpe?g$/i;
const CAMERA_EXIF =
  /Apple|iPhone|Canon|NIKON|SONY|SAMSUNG|Google|Pixel|FUJIFILM|OLYMPUS|Panasonic|GPS/;

const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(tag);
  return m ? (m[2] ?? m[3]) : null;
};

/** Every <img> in an HTML string, with enough context to judge decorative vs informative. */
export function parseImgs(html) {
  const out = [];
  const re = /<img\b[^>]*>/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const tag = m[0];
    const before = html.slice(Math.max(0, m.index - 600), m.index);
    const lastOpen = Math.max(before.lastIndexOf("<a "), before.lastIndexOf("<button"));
    const lastClose = Math.max(before.lastIndexOf("</a>"), before.lastIndexOf("</button>"));
    const inControl = lastOpen > lastClose;
    let controlHasText = false;
    if (inControl) {
      const after = html.slice(m.index + tag.length, m.index + tag.length + 400);
      const end = after.search(/<\/(a|button)>/i);
      const text = (end >= 0 ? after.slice(0, end) : after).replace(/<[^>]*>/g, "").trim();
      controlHasText = text.length > 0;
    }
    const figure =
      /<figure\b/i.test(before) && before.lastIndexOf("<figure") > before.lastIndexOf("</figure>");
    out.push({
      src: attr(tag, "src") ?? attr(tag, "data-src"),
      alt: attr(tag, "alt"), // null = attribute absent
      role: attr(tag, "role"),
      ariaHidden: attr(tag, "aria-hidden") === "true",
      cls: attr(tag, "class") || "",
      inControl,
      controlHasText,
      figure,
      line: html.slice(0, m.index).split("\n").length,
      isTemplate: /\$\{|\{\{|<%/.test(tag),
    });
  }
  return out;
}

export function resolveSrc(pagePath, src, tracked) {
  if (!src || /^(data:|blob:|javascript:)/i.test(src)) return { kind: "data" };
  if (/^(https?:)?\/\//i.test(src)) return { kind: "external" };
  const clean = decodeURIComponent(src.split("#")[0].split("?")[0]);
  if (!RASTER_RE.test(clean)) return { kind: "not-raster" };
  const abs = clean.startsWith("/")
    ? clean.slice(1)
    : posix.normalize(posix.join(posix.dirname(pagePath), clean));
  return tracked.has(abs) ? { kind: "file", path: abs } : { kind: "missing", path: abs };
}

/** Sibling keys that can hold the alt for an image path stored under key `k`. */
const altKeysFor = (k) => {
  const stem = k.replace(/(Image|Img|Src|Url|Path|File)$/i, "");
  return [
    `${k}Alt`,
    `${k}_alt`,
    `${stem}Alt`,
    `${stem}ImageAlt`,
    "alt",
    "imageAlt",
    "altText",
    "alt_text",
  ];
};

/**
 * When a lesson config carries no alt key, the renderer still writes one. These mirror those
 * fallbacks so the audit judges the alt a student's screen reader actually gets:
 *   revealWordProblem.image -> imageAlt || title   (engine/core/part-two-renderer.js)
 *   revealSlides[n].src     -> caption || "Reveal Math slide <page>"   (engine/core/lesson-renderer.js)
 * A pointer with no known fallback stays null (alt genuinely absent).
 */
export function rendererFallbackAlt(ptr, node) {
  if (/\/revealWordProblem\/image$/.test(ptr)) return node.title ? String(node.title) : null;
  const m = /\/revealSlides\/(\d+)\/src$/.exec(ptr);
  if (m)
    return node.caption
      ? String(node.caption)
      : `Reveal Math slide ${Number.isFinite(node.page) ? node.page : Number(m[1]) + 1}`;
  return null;
}

/** Raster paths held in JSON data (lesson configs render them at runtime), each with its sibling alt. */
export function jsonImageRefs(file, value, tracked) {
  const out = [];
  const walk = (node, ptr) => {
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${ptr}/${i}`));
    if (!node || typeof node !== "object") return;
    for (const [k, v] of Object.entries(node)) {
      if (
        typeof v === "string" &&
        RASTER_RE.test(v.split("?")[0].split("#")[0]) &&
        !/^(https?:|data:)/i.test(v)
      ) {
        const clean = v.split("?")[0].split("#")[0];
        const abs = clean.startsWith("/")
          ? clean.slice(1)
          : posix.normalize(posix.join(posix.dirname(file), clean));
        const altKey = altKeysFor(k).find((a) => typeof node[a] === "string");
        const fb = altKey ? null : rendererFallbackAlt(`${ptr}/${k}`, node);
        let imgPath = tracked.has(abs) ? abs : null;
        // data files often name images relative to a folder above themselves: try each ancestor
        for (
          let dir = posix.dirname(file);
          !imgPath && dir && dir !== ".";
          dir = posix.dirname(dir)
        ) {
          const cand = posix.normalize(posix.join(dir, clean));
          if (tracked.has(cand)) imgPath = cand;
        }
        out.push({
          path: imgPath,
          src: v,
          alt: altKey ? node[altKey] : fb,
          ptr: `${ptr}/${k}`,
          altKey: altKey || (fb !== null ? "renderer-fallback" : null),
        });
      } else walk(v, `${ptr}/${k}`);
    }
  };
  walk(value, "");
  return out;
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

async function describe(path) {
  const buf = readFileSync(join(ROOT, path));
  const hash = sha(buf);
  try {
    const meta = await sharp(buf, { animated: false }).metadata();
    const exifCamera = meta.exif ? CAMERA_EXIF.test(meta.exif.toString("latin1")) : false;
    return {
      hash,
      bytes: buf.length,
      width: meta.width,
      height: meta.height,
      format: meta.format,
      exifCamera,
    };
  } catch {
    return { hash, bytes: buf.length, unreadable: true };
  }
}

function codeReferencedNames(tracked) {
  const files = tracked.filter(
    (p) => /\.(m?js|css|json|ts)$/.test(p) && !DEV_ONLY.test(p) && !PRIVACY_EXCLUDE.test(p),
  );
  const names = new Map();
  const re = /[A-Za-z0-9_@.%/-]+\.(?:png|jpe?g|webp|gif|avif)\b/gi;
  for (let i = 0; i < files.length; i += 400) {
    let text;
    try {
      text = execFileSync(
        "rg",
        [
          "-o",
          "--no-heading",
          "--with-filename",
          "-N",
          re.source,
          "--",
          ...files.slice(i, i + 400),
        ],
        { cwd: ROOT, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
      );
    } catch (e) {
      text = e.stdout?.toString() || "";
    }
    for (const line of text.split("\n")) {
      const k = line.indexOf(":");
      if (k < 0) continue;
      const base = line
        .slice(k + 1)
        .split("/")
        .pop()
        .toLowerCase();
      if (!names.has(base)) names.set(base, line.slice(0, k));
    }
  }
  return names;
}

export async function buildInventory() {
  const tracked = execFileSync("git", ["ls-files"], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  })
    .split("\n")
    .filter(Boolean);
  const set = new Set(tracked);
  const pages = tracked.filter(
    (p) => /\.html?$/i.test(p) && !DEV_ONLY.test(p) && !PRIVACY_EXCLUDE.test(p),
  );
  const refs = new Map(); // path -> [{page, ...img}]
  const counts = {
    pages: pages.length,
    imgTags: 0,
    external: 0,
    data: 0,
    notRaster: 0,
    svg: 0,
    missing: [],
    templated: 0,
  };
  for (const page of pages) {
    let html;
    try {
      html = readFileSync(join(ROOT, page), "utf8");
    } catch {
      continue;
    }
    for (const img of parseImgs(html)) {
      counts.imgTags++;
      if (img.isTemplate) {
        counts.templated++;
        continue;
      }
      const r = resolveSrc(page, img.src, set);
      if (r.kind === "external") counts.external++;
      else if (r.kind === "data") counts.data++;
      else if (r.kind === "not-raster")
        /\.svg(\?|#|$)/i.test(img.src || "") ? counts.svg++ : counts.notRaster++;
      else if (r.kind === "missing") counts.missing.push({ page, src: img.src, line: img.line });
      else {
        if (PRIVACY_EXCLUDE.test(r.path)) continue;
        const { src, ...rest } = img;
        (refs.get(r.path) || refs.set(r.path, []).get(r.path)).push({ page, src, ...rest });
      }
    }
  }
  const jsonFiles = tracked.filter(
    (p) =>
      /\.json$/i.test(p) &&
      !DEV_ONLY.test(p) &&
      !PRIVACY_EXCLUDE.test(p) &&
      !/package(-lock)?\.json$/.test(p),
  );
  const jsonNamed = new Map();
  counts.jsonRefs = 0;
  counts.jsonMissing = [];
  for (const file of jsonFiles) {
    let text;
    try {
      text = readFileSync(join(ROOT, file), "utf8");
    } catch {
      continue;
    }
    if (!/\.(png|jpe?g|webp|gif|avif)/i.test(text)) continue;
    let doc;
    try {
      doc = JSON.parse(text);
    } catch {
      continue;
    }
    for (const r of jsonImageRefs(file, doc, set)) {
      if (!r.path) {
        counts.jsonMissing.push({ page: file, src: r.src, ptr: r.ptr });
        continue;
      }
      if (PRIVACY_EXCLUDE.test(r.path)) continue;
      // Only lesson configs render the image with this alt; other data (prompt lists, manifests) just names it.
      if (r.alt === null && !/^lessons\/[^/]+\/config\.json$/.test(file)) {
        (jsonNamed.get(r.path) || jsonNamed.set(r.path, []).get(r.path)).push(file);
        continue;
      }
      counts.jsonRefs++;
      (refs.get(r.path) || refs.set(r.path, []).get(r.path)).push({
        page: `${file}#${r.ptr}`,
        src: r.src,
        alt: r.alt,
        role: null,
        ariaHidden: false,
        cls: "",
        inControl: false,
        controlHasText: false,
        figure: false,
        line: 0,
        source: "json",
        altKey: r.altKey,
      });
    }
  }
  const byCode = codeReferencedNames(tracked);
  const rasters = tracked.filter((p) => RASTER_RE.test(p));
  const files = []; // in repo order
  const skipped = [];
  for (const path of rasters) {
    if (PRIVACY_EXCLUDE.test(path)) {
      skipped.push({ path, reason: "privacy" });
      continue;
    }
    const referenced = refs.has(path);
    const codeRef = byCode.get(path.split("/").pop().toLowerCase()) || jsonNamed.get(path)?.[0];
    const devOnly = DEV_ONLY.test(path) || DEV_ONLY_ANY.test(path);
    if (!referenced && devOnly) continue; // evidence screenshots: not site content
    if (!referenced && !codeRef && PHOTO_NAME.test(path) === false && devOnly) continue;
    files.push({ path, referenced, codeRef: referenced ? null : codeRef || null });
  }
  const unique = new Map(); // hash -> record
  for (const f of files) {
    const d = await describe(f.path);
    const rec =
      unique.get(d.hash) ||
      unique
        .set(d.hash, {
          hash: d.hash,
          bytes: d.bytes,
          width: d.width,
          height: d.height,
          format: d.format,
          paths: [],
          refs: [],
          codeRefs: [],
          status: "audit",
        })
        .get(d.hash);
    rec.paths.push(f.path);
    if (f.codeRef) rec.codeRefs.push(f.codeRef);
    for (const r of refs.get(f.path) || []) rec.refs.push({ ...r, file: f.path });
    if (d.unreadable) rec.status = "unreadable";
    else if (Math.min(d.width, d.height) < MIN_SIDE) rec.status = "too-small";
    else if (d.exifCamera || rec.paths.some((p) => PHOTO_NAME.test(p)))
      rec.status = "possible-photo";
  }
  return { generatedAt: new Date().toISOString(), counts, skipped, images: [...unique.values()] };
}

async function main() {
  const out = process.argv.includes("--out")
    ? process.argv[process.argv.indexOf("--out") + 1]
    : STATE_DIR;
  const inv = await buildInventory();
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "inventory.json"), JSON.stringify(inv));
  const by = {};
  for (const i of inv.images) by[i.status] = (by[i.status] || 0) + 1;
  const refd = inv.images.filter((i) => i.refs.length).length;
  const allRefs = inv.images.reduce((s, i) => s + i.refs.length, 0);
  console.log(
    JSON.stringify(
      {
        out: join(out, "inventory.json"),
        ...inv.counts,
        missing: inv.counts.missing.length,
        jsonMissing: inv.counts.jsonMissing.length,
        uniqueFiles: inv.images.length,
        rasterPageRefs: allRefs,
        referencedByPage: refd,
        unreferencedKept: inv.images.length - refd,
        byStatus: by,
        privacySkipped: inv.skipped.length,
      },
      null,
      2,
    ),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

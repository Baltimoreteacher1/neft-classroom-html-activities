// Shared Print & Download (Print / PDF / Word .docx) top card for all BCPSS Unit subpages and activities.
// Reuses the hidden-iframe print pattern from writing-lab/wl-export.js and the repo's zero-dependency zipStore
// for client-side .docx generation whenever a page has no server-side export part (or as an offline fallback).
import { zipStore } from "../assets/lib/zip-store.js";

export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const FILE_NAME_RE = /filename="([^"]+)"/;

const xesc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Strip illegal XML 1.0 control characters.
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");

export function slugifyFilename(title, fallback = "bcpss-resource") {
  const slug = String(title || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return slug || fallback;
}

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "onclick" && typeof v === "function") node.addEventListener("click", v);
      else node.setAttribute(k, v === true ? "" : String(v));
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

export function saveBlob(blob, filename) {
  const href = URL.createObjectURL(blob);
  const a = el("a", { href, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

/** Print HTML cleanly inside a hidden iframe (same pattern as writing-lab/wl-export.js). */
export function printHtml(html, { auto = false } = {}) {
  const frame = el("iframe", {
    class: "bcpss-export-sr",
    title: "Print BCPSS resource",
    "aria-hidden": "true",
    tabindex: "-1",
  });
  if (!auto) {
    frame.addEventListener("load", () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        window.print();
      }
    });
  }
  frame.srcdoc = html;
  document.body.append(frame);
  window.setTimeout(() => frame.remove(), 120_000);
}

/** Build a valid, accessible Word (.docx) Uint8Array from structured blocks: { type, text, level, rows }. */
export function buildBlocksDocx({ title = "BCPSS Resource", subtitle = "", blocks = [] } = {}) {
  const safeTitle = String(title || "BCPSS Resource").trim() || "BCPSS Resource";
  const bodyParts = [];

  const paraXml = (text, { style = "", bold = false, italic = false, sizePt = 11, color = "182230", after = 120, before = 0, left = 0 } = {}) => {
    const pPr = [];
    if (style) pPr.push(`<w:pStyle w:val="${xesc(style)}"/>`);
    if (before || after) pPr.push(`<w:spacing w:before="${before}" w:after="${after}"/>`);
    if (left) pPr.push(`<w:ind w:left="${left}"/>`);
    const rPr = [
      `<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>`,
      `<w:sz w:val="${Math.round(sizePt * 2)}"/>`,
      `<w:szCs w:val="${Math.round(sizePt * 2)}"/>`,
      `<w:color w:val="${color}"/>`,
    ];
    if (bold) rPr.push("<w:b/>");
    if (italic) rPr.push("<w:i/>");
    return `<w:p>${pPr.length ? `<w:pPr>${pPr.join("")}</w:pPr>` : ""}<w:r><w:rPr>${rPr.join("")}</w:rPr><w:t xml:space="preserve">${xesc(text)}</w:t></w:r></w:p>`;
  };

  bodyParts.push(
    paraXml(safeTitle, { style: "Heading1", bold: true, sizePt: 18, color: "1E3A5F", after: 80 }),
  );
  if (subtitle) {
    bodyParts.push(paraXml(subtitle, { italic: true, sizePt: 10, color: "475467", after: 160 }));
  }

  for (const b of blocks) {
    if (!b) continue;
    if (b.type === "heading") {
      const lvl = Math.max(1, Math.min(3, Number(b.level) || 2));
      const sizePt = lvl === 1 ? 15 : lvl === 2 ? 13 : 11.5;
      bodyParts.push(
        paraXml(b.text, {
          style: `Heading${lvl}`,
          bold: true,
          sizePt,
          color: "1E3A5F",
          before: 180,
          after: 80,
        }),
      );
    } else if (b.type === "bullet") {
      bodyParts.push(
        paraXml(`• ${b.text}`, { sizePt: 11, color: "182230", after: 80, left: 360 }),
      );
    } else if (b.type === "table" && Array.isArray(b.rows) && b.rows.length) {
      const colCount = Math.max(1, ...b.rows.map((r) => r.length));
      const cellW = Math.floor(9360 / colCount);
      const grid = Array.from({ length: colCount }, () => `<w:gridCol w:w="${cellW}"/>`).join("");
      const rowsXml = b.rows
        .map((r, ri) => {
          const isHead = ri === 0 && b.hasHeader;
          const cellsXml = Array.from({ length: colCount }, (_, ci) => {
            const val = r[ci] ?? "";
            const shd = isHead ? `<w:shd w:val="clear" w:color="auto" w:fill="EEF2F6"/>` : "";
            return `<w:tc><w:tcPr><w:tcW w:w="${cellW}" w:type="dxa"/>${shd}</w:tcPr>${paraXml(val, {
              bold: isHead,
              sizePt: 10,
              color: isHead ? "1E3A5F" : "182230",
              after: 40,
            })}</w:tc>`;
          }).join("");
          return `<w:tr>${isHead ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${cellsXml}</w:tr>`;
        })
        .join("");
      bodyParts.push(
        `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/></w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="04A0" w:firstRow="${b.hasHeader ? 1 : 0}" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rowsXml}</w:tbl>`,
      );
    } else if (b.text) {
      bodyParts.push(paraXml(b.text, { sizePt: 11, color: "182230", after: 110 }));
    }
  }

  if (bodyParts.length <= 2) {
    bodyParts.push(
      paraXml("Printed from Baltimore City Public Schools Teacher Studio.", {
        italic: true,
        sizePt: 10,
        color: "475467",
      }),
    );
  }

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="1"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="2"/></w:pPr></w:style>
</w:styles>`;

  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${xesc(safeTitle)}</dc:title>
  <dc:language>en-US</dc:language>
</cp:coreProperties>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join("\n    ")}
    <w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr>
  </w:body>
</w:document>`;

  return zipStore({
    "[Content_Types].xml": contentTypes,
    "_rels/.rels": rootRels,
    "word/_rels/document.xml.rels": docRels,
    "word/styles.xml": stylesXml,
    "docProps/core.xml": coreXml,
    "word/document.xml": documentXml,
  });
}

/** Extract visible semantic content from a DOM subtree into structured blocks for .docx export. */
export function extractDomBlocks(root) {
  if (!root) return [];
  const blocks = [];
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "BUTTON", "NAV", "DIALOG", "IFRAME", "TEMPLATE"]);

  const isHidden = (node) => {
    if (node.hidden) return true;
    if (node.getAttribute?.("aria-hidden") === "true") return true;
    if (node.classList?.contains("no-print") || node.classList?.contains("bcpss-export-card")) return true;
    if (node.classList?.contains("visually-hidden") || node.classList?.contains("st-sr")) return true;
    try {
      const cs = window.getComputedStyle?.(node);
      if (cs && (cs.display === "none" || cs.visibility === "hidden")) return true;
    } catch {
      // ignore in non-browser DOMs
    }
    return false;
  };

  const cleanText = (s) => String(s || "").replace(/\s+/g, " ").trim();

  const walk = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (SKIP_TAGS.has(node.tagName) || isHidden(node)) return;

    const tag = node.tagName;
    if (/^H[1-4]$/.test(tag)) {
      const text = cleanText(node.textContent);
      if (text) blocks.push({ type: "heading", level: Number(tag[1]), text });
      return;
    }
    if (tag === "TABLE") {
      const rows = [];
      let hasHeader = false;
      for (const tr of node.querySelectorAll("tr")) {
        if (isHidden(tr)) continue;
        const cells = [...tr.children]
          .filter((c) => c.tagName === "TH" || c.tagName === "TD")
          .map((c) => cleanText(c.textContent));
        if (cells.length) {
          if (rows.length === 0 && tr.querySelector("th")) hasHeader = true;
          rows.push(cells);
        }
      }
      if (rows.length) blocks.push({ type: "table", rows, hasHeader });
      return;
    }
    if (tag === "LI") {
      const text = cleanText(node.textContent);
      if (text) blocks.push({ type: "bullet", text });
      return;
    }
    if (tag === "TEXTAREA" || (tag === "INPUT" && ["text", "search", "email", "number"].includes(node.type))) {
      const val = cleanText(node.value);
      const lbl = node.getAttribute("aria-label") || node.placeholder || "";
      if (val) blocks.push({ type: "paragraph", text: lbl ? `${lbl}: ${val}` : val });
      return;
    }
    if (tag === "P" || tag === "BLOCKQUOTE" || tag === "DT" || tag === "DD") {
      const text = cleanText(node.textContent);
      if (text) blocks.push({ type: "paragraph", text });
      return;
    }
    for (const child of node.children) walk(child);
  };

  walk(root);
  // Deduplicate identical consecutive lines.
  return blocks.filter((b, i) => {
    if (i === 0 || b.type === "table") return true;
    const prev = blocks[i - 1];
    return !(prev.type === b.type && prev.text === b.text);
  });
}

export function downloadDomDocx({ title, subtitle = "", root = null, filename = "" } = {}) {
  const target = root || document.querySelector("main") || document.body;
  const pageTitle =
    title ||
    document.querySelector("main h1, h1")?.textContent?.trim() ||
    document.title.replace(/\s*[—–-]\s*The Language Page.*$/i, "").trim() ||
    "BCPSS Resource";
  const blocks = extractDomBlocks(target);
  const bytes = buildBlocksDocx({ title: pageTitle, subtitle, blocks });
  const name = filename || `${slugifyFilename(pageTitle)}.docx`;
  saveBlob(new Blob([bytes], { type: DOCX_MIME }), name);
  return name;
}

/** Fetch a server export URL and print or download it, falling back cleanly if offline or unavailable. */
async function runUrlAction(url, { mode, fallbackTitle, fallbackSubtitle, fallbackRoot, setStatus }) {
  setStatus(mode === "print" ? "Opening print view…" : "Preparing file…");
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("text/html")) {
      const auto = res.headers.get("x-bcpss-pdf-fallback") === "print-html";
      printHtml(await res.text(), { auto });
      setStatus(
        mode === "pdf"
          ? "Print window opening — choose Save as PDF."
          : "Print window opening.",
      );
      return;
    }
    const blob = await res.blob();
    const fallbackExt = mode === "docx" ? "docx" : "pdf";
    const name =
      FILE_NAME_RE.exec(res.headers.get("content-disposition") || "")?.[1] ||
      `${slugifyFilename(fallbackTitle)}.${fallbackExt}`;
    saveBlob(blob, name);
    setStatus(`Downloaded ${name}.`);
  } catch {
    if (mode === "docx") {
      const name = downloadDomDocx({
        title: fallbackTitle,
        subtitle: fallbackSubtitle,
        root: fallbackRoot,
      });
      setStatus(`Downloaded ${name}.`);
    } else {
      window.print();
      setStatus(
        mode === "pdf"
          ? "Print window opened — choose Save as PDF."
          : "Print window opened.",
      );
    }
  }
}

/**
 * Open an accessible modal dialog listing multiple printable / downloadable resources
 * (each with Print, PDF, and Word .docx actions).
 */
export function openExportDialog({ title = "Print & Download", items = [] } = {}) {
  const opener = document.activeElement;
  const dlg = el("dialog", {
    class: "bcpss-export-dlg no-print",
    "aria-labelledby": "bcpssExportDlgTitle",
  });
  const close = () => {
    dlg.close();
    dlg.remove();
    opener?.focus?.();
  };
  const status = el("p", {
    class: "bcpss-export-card__status",
    role: "status",
    "aria-live": "polite",
  });
  const setStatus = (msg, tone = "ok") => {
    status.textContent = msg;
    status.dataset.tone = tone;
  };

  const rows = items.map((item) => {
    const printBtn = el(
      "button",
      {
        type: "button",
        class: "bcpss-export-btn",
        "aria-label": `Print ${item.title}`,
        onclick: () =>
          runUrlAction(item.printUrl, {
            mode: "print",
            fallbackTitle: item.title,
            setStatus,
          }),
      },
      "Print",
    );
    const pdfLink = el(
      "a",
      {
        class: "bcpss-export-btn",
        href: item.pdfUrl,
        target: "_blank",
        rel: "noopener",
        "aria-label": `Download ${item.title} as PDF`,
      },
      "PDF",
    );
    const docxLink = el(
      "a",
      {
        class: "bcpss-export-btn bcpss-export-btn--docx",
        href: item.docxUrl,
        download: "",
        "aria-label": `Download ${item.title} as Word (.docx)`,
      },
      "Word (.docx)",
    );
    return el(
      "li",
      { class: "bcpss-export-dlg__row" },
      el(
        "div",
        { class: "bcpss-export-dlg__meta" },
        el("strong", null, item.title),
        item.desc ? el("span", null, item.desc) : null,
      ),
      el("div", { class: "bcpss-export-dlg__links" }, printBtn, pdfLink, docxLink),
    );
  });

  dlg.append(
    el(
      "div",
      { class: "bcpss-export-dlg__head" },
      el("h2", { id: "bcpssExportDlgTitle" }, title),
      el(
        "button",
        { type: "button", class: "bcpss-export-btn bcpss-export-btn--ghost", onclick: close },
        "Close",
      ),
    ),
    status,
    el("ul", { class: "bcpss-export-dlg__list" }, rows),
  );
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) close();
  });
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  document.body.append(dlg);
  dlg.showModal();
}

/**
 * Create a top Print & Download card (`<section class="bcpss-export-card no-print">`).
 * Works in both server-backed mode (printUrl/pdfUrl/docxUrl) and client-only mode (DOM -> .docx + window.print).
 */
export function createExportCard({
  title = "Print & Download",
  subtitle = "",
  printUrl = "",
  pdfUrl = "",
  docxUrl = "",
  onPrint = null,
  onPdf = null,
  onDocx = null,
  moreLabel = "",
  onMore = null,
  getFallbackTitle = null,
  getFallbackRoot = null,
} = {}) {
  const status = el("p", {
    class: "bcpss-export-card__status",
    role: "status",
    "aria-live": "polite",
  });
  const setStatus = (msg, tone = "ok") => {
    status.textContent = msg;
    status.dataset.tone = tone;
  };
  const resolveTitle = () =>
    (typeof getFallbackTitle === "function" ? getFallbackTitle() : "") ||
    document.querySelector("main h1, h1")?.textContent?.trim() ||
    title;
  const resolveRoot = () =>
    (typeof getFallbackRoot === "function" ? getFallbackRoot() : null) ||
    document.querySelector("main") ||
    document.body;

  const printBtn = el(
    "button",
    {
      type: "button",
      class: "bcpss-export-btn bcpss-export-btn--primary",
      "data-export-action": "print",
      onclick: async () => {
        if (onPrint) return onPrint(setStatus);
        if (printUrl) {
          return runUrlAction(printUrl, {
            mode: "print",
            fallbackTitle: resolveTitle(),
            fallbackSubtitle: subtitle,
            fallbackRoot: resolveRoot(),
            setStatus,
          });
        }
        window.print();
        setStatus("Print window opened.");
      },
    },
    "Print",
  );

  const pdfControl =
    pdfUrl && !onPdf
      ? el(
          "a",
          {
            class: "bcpss-export-btn",
            href: pdfUrl,
            target: "_blank",
            rel: "noopener",
            "data-export-action": "pdf",
          },
          "PDF",
        )
      : el(
          "button",
          {
            type: "button",
            class: "bcpss-export-btn",
            "data-export-action": "pdf",
            onclick: async () => {
              if (onPdf) return onPdf(setStatus);
              window.print();
              setStatus("Print window opened — choose Save as PDF.");
            },
          },
          "PDF",
        );

  const docxControl =
    docxUrl && !onDocx
      ? el(
          "a",
          {
            class: "bcpss-export-btn bcpss-export-btn--docx",
            href: docxUrl,
            download: "",
            "data-export-action": "docx",
          },
          "Word (.docx)",
        )
      : el(
          "button",
          {
            type: "button",
            class: "bcpss-export-btn bcpss-export-btn--docx",
            "data-export-action": "docx",
            onclick: async () => {
              if (onDocx) return onDocx(setStatus);
              const name = downloadDomDocx({
                title: resolveTitle(),
                subtitle,
                root: resolveRoot(),
              });
              setStatus(`Downloaded ${name}.`);
            },
          },
          "Word (.docx)",
        );

  const moreBtn =
    onMore && moreLabel
      ? el(
          "button",
          {
            type: "button",
            class: "bcpss-export-btn bcpss-export-btn--ghost",
            "aria-haspopup": "dialog",
            "data-export-action": "more",
            onclick: onMore,
          },
          moreLabel,
        )
      : null;

  return el(
    "section",
    {
      class: "bcpss-export-card no-print",
      role: "region",
      "aria-label": `${title} — Print, PDF, or Word (.docx)`,
    },
    el(
      "div",
      { class: "bcpss-export-card__copy" },
      el("p", { class: "bcpss-export-card__title" }, title),
      subtitle ? el("p", { class: "bcpss-export-card__sub" }, subtitle) : null,
    ),
    el("div", { class: "bcpss-export-card__actions" }, printBtn, pdfControl, docxControl, moreBtn),
    status,
  );
}

/**
 * Convenience helper for standalone BCPSS subpages: mounts the Print & Download card at the top of `<main>`.
 */
export function mountAutoExportBar({
  target = null,
  title = "Print & Download",
  subtitle = "Print this page, save as PDF, or download an editable Word (.docx) file.",
  getFallbackTitle = null,
  getFallbackRoot = null,
} = {}) {
  const run = () => {
    const host = target || document.querySelector("main");
    if (!host || host.querySelector(":scope > .bcpss-export-card")) return;
    host.prepend(
      createExportCard({
        title,
        subtitle,
        getFallbackTitle,
        getFallbackRoot: getFallbackRoot || (() => host),
      }),
    );
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    run();
  }
}

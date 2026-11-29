import { applyCustom, decodeCustom } from "../../../../shared/bcpss/writing-custom.js";
import { getUnitDetail } from "../../../_lib/bcpss/db.js";
import { DOCX_MIME } from "../../../_lib/bcpss/docx-kit.js";
import { renderStudioDocx } from "../../../_lib/bcpss/studio-docx.js";
import {
  isKnownPart,
  partFilename,
  renderStudioPart,
} from "../../../_lib/bcpss/studio-print-html.js";
import {
  packetFilename,
  renderUnitDocxPacket,
  renderUnitHtmlPacket,
} from "../../../_lib/bcpss/unit-packet.js";
import { sanitizeWork } from "../../../_lib/bcpss/writing-work.js";
import {
  badRequest,
  clientIp,
  createRateLimiter,
  handler,
  json,
  notFound,
  tooManyRequests,
} from "../../../_lib/http.js";

const VALID_FORMATS = new Set(["html", "pdf", "docx"]);
const VALID_WIDA = new Set(["1_2", "3_4", "5_6"]);

// Parts: packet (teacher overview, default), book, activity-<n>, key, cards, bingo, wall, poster, strips, talk, family,
// writing (Writing Lab student packet), writing-key (Writing Lab teacher guide),
// rt-* (routine blocks: shared/bcpss-routines; e.g. rt-infogap, rt-doctor, rt-doctorkey).
// POST (body { work }) renders the part "writing-work": a student's own Writing Lab answers as Word/PDF/HTML.
// It is never cached and nothing is stored.
const PARTS_HELP =
  "packet, book, activity-<n>, key, cards, bingo, wall, poster, strips, talk, family, writing, writing-key, rt-<routine block>";
const WORK_PARTS = new Set(["writing-work", "writing-published"]);
const WRITING_PARTS = new Set(["writing", "writing-key", ...WORK_PARTS]);
// Student files are rendered on demand, so POST is rate-limited per client. A PDF uses Browser Rendering (costly, so
// tight); a print page or a Word file is plain text work, and a whole class can share one school address, so it is looser.
const pdfRateLimited = createRateLimiter({ max: 12, windowMs: 60_000 });
const workRateLimited = createRateLimiter({ max: 240, windowMs: 60_000 });
const MAX_WORK_BODY_BYTES = 200_000;

const AUTO_PRINT_SCRIPT = `<script>window.addEventListener("load",function(){setTimeout(function(){window.print();},150);});</script>`;

function injectAutoPrint(html) {
  if (html.includes("</body>")) {
    return html.replace("</body>", `${AUTO_PRINT_SCRIPT}</body>`);
  }
  return `${html}${AUTO_PRINT_SCRIPT}`;
}

export const onRequest = handler({
  methods: ["GET", "POST"],
  maxBodyBytes: MAX_WORK_BODY_BYTES,
  async handle({ request, params, env, body }) {
    const isWork = request.method === "POST";
    const unitId = String(params?.unitId || "").trim();
    if (!unitId || !/^[a-zA-Z0-9_-]{2,80}$/.test(unitId)) {
      return badRequest("Invalid unitId parameter.");
    }

    const url = new URL(request.url);
    const format = String(url.searchParams.get("format") || "html")
      .trim()
      .toLowerCase();
    if (!VALID_FORMATS.has(format)) {
      return badRequest('Invalid format parameter. Expected "html", "pdf", or "docx".');
    }

    if (isWork) {
      const ip = clientIp(request);
      if ((format === "pdf" ? pdfRateLimited(ip) : false) || workRateLimited(ip))
        return tooManyRequests();
    }

    const wida = String(url.searchParams.get("wida") || "3_4").trim();
    if (!VALID_WIDA.has(wida)) {
      return badRequest('Invalid wida parameter. Expected "1_2", "3_4", or "5_6".');
    }

    // POST = the student's own work: "writing-work" (everything) or "writing-published" (the finished piece only).
    const part = isWork
      ? url.searchParams.get("part") === "writing-published"
        ? "writing-published"
        : "writing-work"
      : String(url.searchParams.get("part") || "packet")
          .trim()
          .toLowerCase();
    if (!isKnownPart(part) || (!isWork && WORK_PARTS.has(part))) {
      return badRequest(`Invalid part parameter. Expected one of: ${PARTS_HELP}.`);
    }

    const download = url.searchParams.get("download") === "1";

    let work = null;
    if (isWork) {
      const clean = sanitizeWork(body?.work);
      if (!clean.ok) return badRequest(clean.error);
      work = clean.work;
    }
    const cacheControl = isWork ? "no-store" : "public, s-maxage=3600";

    const { backend, detail } = await getUnitDetail(env, unitId);
    if (!detail?.unit) {
      return notFound(`Unit "${unitId}" not found.`);
    }

    // A teacher's Writing Lab customization (?c=, shared/bcpss/writing-custom.js) prints exactly as it reads on screen.
    if (WRITING_PARTS.has(part) && detail.writing) {
      const custom = decodeCustom(url.searchParams.get("c"));
      if (custom) detail.writing = applyCustom(detail.writing, custom);
    }

    // The legacy packet renderers only serve the packet of a unit with no authored Studio content yet.
    const legacyPacket = part === "packet" && !detail.studio;

    const source =
      part === "family"
        ? { ok: detail.family, label: "family guide" }
        : WRITING_PARTS.has(part)
          ? { ok: detail.writing, label: "Writing Lab" }
          : { ok: detail.studio, label: "Studio content" };
    const missing =
      !legacyPacket && !source.ok
        ? notFound(`Unit "${unitId}" has no authored ${source.label} yet.`)
        : null;

    if (format === "docx") {
      if (missing) return missing;
      let docxBytes;
      try {
        docxBytes = legacyPacket
          ? renderUnitDocxPacket(detail, wida)
          : renderStudioDocx(detail, { part, wida, work });
      } catch (err) {
        return notFound(
          `Part "${part}" is not available for unit "${unitId}": ${err?.message || err}`,
        );
      }
      const filename = partFilename(packetFilename(detail.unit, wida, "docx"), part);
      return new Response(docxBytes, {
        status: 200,
        headers: {
          "Content-Type": DOCX_MIME,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": cacheControl,
          "X-BCPSS-Backend": backend,
        },
      });
    }

    let html;
    if (legacyPacket) {
      html = renderUnitHtmlPacket(detail, wida);
    } else {
      if (missing) return missing;
      try {
        html = renderStudioPart(detail, { part, level: wida, work });
      } catch (err) {
        return notFound(
          `Part "${part}" is not available for unit "${unitId}": ${err?.message || err}`,
        );
      }
    }

    const filename = partFilename(packetFilename(detail.unit, wida, format), part);

    if (format === "html") {
      const headers = new Headers({
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": isWork
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=86400",
        "X-BCPSS-Backend": backend,
      });
      if (download) headers.set("Content-Disposition", `attachment; filename="${filename}"`);
      return new Response(html, { status: 200, headers });
    }

    // format === "pdf"
    if (env?.BROWSER && typeof env.BROWSER.quickAction === "function") {
      try {
        const pdfResult = await env.BROWSER.quickAction("pdf", {
          html,
          pdfOptions: { format: "letter", printBackground: true, preferCSSPageSize: true },
          gotoOptions: { waitUntil: "load", timeout: 30_000 },
        });
        const pdfBody = pdfResult instanceof Response ? await pdfResult.arrayBuffer() : pdfResult;
        return new Response(pdfBody, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": cacheControl,
            "X-BCPSS-Backend": backend,
          },
        });
      } catch (err) {
        console.error("bcpss pdf browser fallback", unitId, err?.message || err);
      }
    }

    const printHtml = injectAutoPrint(html);
    return new Response(printHtml, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-BCPSS-Backend": backend,
        "X-BCPSS-PDF-Fallback": "print-html",
      },
    });
  },
});

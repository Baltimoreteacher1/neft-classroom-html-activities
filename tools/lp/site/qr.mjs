// Build-time QR codes as static SVG: no client JS, prints crisply, works under the site's CSP.
// Uses the same self-hosted encoder as the Playlist and Game makers (lp/assets/vendor/qrcode.js).
import qrcode from "../../../lp/assets/vendor/qrcode.js";
import { SITE } from "./util.mjs";

const QUIET = 4; // modules of white border the QR spec asks for

/** Absolute URL on the live site for a site path (QR codes must carry the full address). */
export const siteUrl = (path) => `${SITE.origin}${path}`;

/**
 * One <svg> for `text`. Error correction M survives a smudged printout.
 * @param {string} text   what the code encodes (a full https URL)
 * @param {{ label: string, cls?: string, size?: number }} opts  label is the accessible name
 */
export function qrSvg(text, { label, cls = "", size = 160 } = {}) {
  if (!text || !label) throw new Error("qrSvg needs text and a label");
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const dim = n + QUIET * 2;
  let d = "";
  // One rectangle per horizontal run of dark modules keeps the markup small.
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!q.isDark(r, c)) continue;
      let w = 1;
      while (c + w < n && q.isDark(r, c + w)) w += 1;
      d += `M${c + QUIET} ${r + QUIET}h${w}v1h-${w}z`;
      c += w - 1;
    }
  }
  const esc = (s) =>
    String(s).replace(
      /[&<>"]/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
    );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"${cls ? ` class="${esc(cls)}"` : ""} shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#fff"/><path fill="#17324d" d="${d}"/></svg>`;
}

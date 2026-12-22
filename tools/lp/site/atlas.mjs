// Language Atlas building blocks for the front layer: illustration paths, the hero band, domain colour classes.
// Art is original and lives in access-practice-lab/pictures/atlas/ (the Language Page host serves that folder).
// Every illustration here is decorative (alt=""): the words next to it carry the meaning.
import { esc, html, raw } from "./util.mjs";

export const ATLAS = "/access-practice-lab/pictures/atlas/";
/** Intrinsic sizes of each art family, so width/height are always set and nothing shifts while it loads. */
export const SIZE = {
  scene: [1200, 520],
  grade: [640, 400],
  subject: [640, 400],
  aud: [640, 400],
  tool: [320, 200],
  state: [360, 260],
  emblem: [96, 96],
};
const family = (name) => name.split("-")[0];

/** <img> for an Atlas SVG by file name (without .svg). `eager` marks the one image that paints first. */
export function art(name, { cls = "", eager = false, alt = "" } = {}) {
  const key = family(name);
  const [w, h] = SIZE[key] ?? SIZE.scene;
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return raw(
    `<img class="at-art${cls ? ` ${cls}` : ""}" src="${ATLAS}${name}.svg" width="${w}" height="${h}" alt="${esc(alt)}" ${load} decoding="async">`,
  );
}

export const DOMAIN_CLASS = {
  listening: "d-listening",
  reading: "d-reading",
  speaking: "d-speaking",
  writing: "d-writing",
};
/** The domain emblem, a 96px square drawn by the illustrators. */
export const emblem = (slug, cls = "") => art(`emblem-${slug}`, { cls: `at-emblem ${cls}` });

/** Text that the interface-language toggle can swap: a string, or {t, k} with an i18n key. */
const frag = (x, tag = "span", extra = "") => {
  const attrs = extra ? ` ${extra}` : "";
  if (x == null) return "";
  if (typeof x === "string") return `<${tag}${attrs}>${esc(x)}</${tag}>`;
  if (x instanceof Object && x.s !== undefined) return String(x); // raw html
  return `<${tag}${attrs}${x.k ? ` data-i18n="${x.k}"` : ""}>${esc(x.t)}</${tag}>`;
};
export const tx = (x, tag = "span", extra = "") => raw(frag(x, tag, extra));

/** Headline: plain text parts, plus one `em` part set in the serif voice. Each part swaps on its own, so the
 * voice word survives the English/Spanish toggle. */
function headline(parts, size) {
  const list = typeof parts === "string" ? [parts] : parts;
  const inner = list.map((p) => (p?.em ? frag(p, "em") : frag(p))).join(" ");
  return raw(`<h1 class="atlas-display${size === "xl" ? "" : `-${size}`} at-h1">${inner}</h1>`);
}

const action = (a) =>
  html`<a class="btn${a.kind === "ghost" ? " on-dark" : ""}${a.kind === "secondary" ? " secondary" : ""}" href="${a.href}"${a.attrs ? raw(` ${a.attrs}`) : ""}>${tx(a.label)}${a.arrow === false ? "" : raw(' <span aria-hidden="true">→</span>')}</a>`;

/**
 * The page hero: a Harbor band (or the colour of one language domain) with a serif voice word in the headline,
 * a scene on the right and a paper-cut edge into the page.
 * h: { tone: "harbor" | domain slug, eyebrow, title: [parts], size: xl|lg|md, lede, actions, extra, scene, mini, noPrint }
 */
export function heroBand(h, crumbsHtml = "") {
  const tone = h.tone && h.tone !== "harbor" ? DOMAIN_CLASS[h.tone] : "";
  const cls = [
    "atlas-band atlas-grain at-hero",
    tone,
    h.tone && h.tone !== "harbor" ? "at-hero--domain" : "",
    h.mini ? "at-hero--mini" : "",
    h.variant ? `at-hero--${h.variant}` : "",
    h.noPrint ? "at-hero--noprint" : "",
    h.scene || h.cover ? "has-scene" : "",
    h.cover ? "has-cover" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return html`<section class="${cls}">
  <div class="wrap">
    ${raw(crumbsHtml)}
    <div class="at-hero-grid">
      <div class="at-hero-copy atlas-rise">
        ${h.eyebrow ? html`<p class="atlas-eyebrow at-eyebrow">${h.emblem ? emblem(h.emblem) : html`<span class="atlas-quad" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`}${tx(h.eyebrow)}</p>` : ""}
        ${headline(h.title, h.size ?? "xl")}
        ${h.lede ? html`<p class="at-lede">${tx(h.lede, "span")}</p>` : ""}
        ${h.actions?.length ? html`<div class="btn-row at-actions">${h.actions.map(action)}</div>` : ""}
        ${h.extra ? html`<div class="at-hero-extra">${h.extra}</div>` : ""}
      </div>
      ${
        h.cover
          ? html`<div class="at-hero-scene at-hero-cover atlas-rise"><img class="at-art at-cover" src="/lp/assets/pictures/${h.cover.file}" width="640" height="400" alt="${h.cover.alt}" fetchpriority="high" decoding="async"></div>`
          : h.scene
            ? html`<div class="at-hero-scene atlas-rise">${art(h.scene, { eager: true })}</div>`
            : ""
      }
    </div>
  </div>
  <div class="atlas-edge atlas-edge--from-band" aria-hidden="true"></div>
</section>`;
}

/** A small section header: serif-free eyebrow, display heading, optional lede. level is the heading level. */
export function sectionHead({ eyebrow, title, lede, level = 2, id }) {
  const h = `h${level}`;
  return html`<div class="at-sec-head">
  ${eyebrow ? html`<p class="atlas-eyebrow">${tx(eyebrow)}</p>` : ""}
  ${raw(`<${h} class="atlas-display-md"${id ? ` id="${id}"` : ""}>`)}${typeof title === "string" || title.k ? tx(title) : headlineInner(title)}${raw(`</${h}>`)}
  ${lede ? html`<p class="at-lede">${tx(lede)}</p>` : ""}
</div>`;
}
const headlineInner = (parts) => raw(parts.map((p) => (p?.em ? frag(p, "em") : frag(p))).join(" "));

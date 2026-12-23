/**
 * Math at the table, build side: the front door placed on a lesson's family page.
 *
 * A lesson gets it when assets/family-table/lessons/<id>.json exists; every other page is unchanged. The page carries
 * only this launcher (one drawing, four rows, one button). The activity itself loads from /assets/family-table/ when a
 * family taps Start. The full lesson stays on the page under "All lesson tools", and a link that names a stage, or a
 * browser without scripts, shows it straight away.
 */
import { existsSync, readFileSync } from "node:fs";

const DIR = new URL("../../assets/family-table/", import.meta.url);
const read = (rel) => JSON.parse(readFileSync(new URL(rel, DIR), "utf8"));
const has = (id) => existsSync(new URL(`lessons/${id}.json`, DIR));
const esc = (v) =>
  String(v).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const bi = (p) =>
  `<span class="lang-en">${esc(p.en)}</span><span class="lang-es" lang="es">${esc(p.es)}</span>`;

const BEATS = [
  ["play", 2],
  ["prove", 2],
  ["solve", 4],
  ["send", 1],
];
const WORDS = {
  lead: {
    en: "Two people, one problem. About 10 minutes.",
    es: "Dos personas, un problema. Unos 10 minutos.",
  },
  start: { en: "Start", es: "Empezar" },
  resume: { en: "Keep going", es: "Continuar" },
  stop: {
    en: "Stop after any part. Your place is saved.",
    es: "Pueden parar después de cualquier parte. Su avance queda guardado.",
  },
  join: { en: "Join a table on this phone", es: "Unirse a una mesa en este teléfono" },
  more: { en: "All lesson tools", es: "Todas las herramientas de la lección" },
  done: { en: "Done", es: "Listo" },
};
const MURAL_LINE = {
  en: "Make art and music together. Build language as you go.",
  es: "Hagan arte y música en equipo. Aprendan palabras al hacerlo.",
};
const muralArt = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#cfe8f6"/><path d="M0 44q18-10 34-3t30-2v11a14 14 0 0 1-14 14H14A14 14 0 0 1 0 50z" fill="#a9d18e"/><circle cx="18" cy="19" r="9" fill="#f4c430" stroke="#14263e" stroke-width="2"/><path d="M43 46V18l14-4v27" fill="none" stroke="#14263e" stroke-width="3"/><ellipse cx="38" cy="46" rx="6" ry="4.5" fill="#d9483b"/><ellipse cx="52" cy="42" rx="6" ry="4.5" fill="#8a5bb5"/></svg>`;
const min = (n) => ({ en: `${n} min`, es: `${n} min` });

/* Four Baltimore rowhouses at night, one for each part. A house lights up when its part is finished. */
const BRICK = ["#8f4338", "#6d4763", "#a4603f", "#4d6480"];
function house([beat], i) {
  const x = 14 + i * 84;
  const top = [38, 30, 42, 34][i];
  const win = (wx, wy, w, h) =>
    `<rect class="ft-w" x="${wx}" y="${wy}" width="${w}" height="${h}" rx="1.5"/>`;
  const steps = [0, 1, 2]
    .map(
      (k) =>
        `<rect x="${x + 55 - k * 2}" y="${146 + k * 4}" width="${18 + k * 4}" height="4" fill="${["#fff", "#e6ebf0", "#cfd8e1"][k]}"/>`,
    )
    .join("");
  return `<g data-beat="${beat}"><rect x="${x}" y="${top}" width="82" height="${158 - top}" fill="${BRICK[i]}"/><path d="M${x - 2} ${top}h86v6h-86z" fill="#e9dcc3"/><path d="M${x + 4} ${top + 6}v5m12-5v5m12-5v5m12-5v5m12-5v5m12-5v5m12-5v5" stroke="#e9dcc3" stroke-width="3"/>${win(x + 12, top + 20, 18, 27)}${win(x + 50, top + 20, 18, 27)}<path d="M${x + 10} ${top + 49}h22m16 0h22" stroke="#e9dcc3" stroke-width="3"/>${win(x + 8, 101, 38, 36)}<g class="ft-room"><path d="M${x + 27} 101v8m-7 6q7-10 14 0z" stroke="#7a3c12" stroke-width="1.6" fill="#7a3c12"/><path d="M${x + 14} 130h26" stroke="#7a3c12" stroke-width="3"/><circle cx="${x + 18}" cy="121" r="3.6" fill="#7a3c12"/><circle cx="${x + 36}" cy="123" r="3" fill="#7a3c12"/><path d="M${x + 13} 130q5-8 10 0m8 0q5-7 10 0" fill="#7a3c12"/></g><path d="M${x + 6} 139h42" stroke="#e9dcc3" stroke-width="3"/><rect x="${x + 56}" y="108" width="16" height="38" fill="#1b2c40"/>${win(x + 56, 101, 16, 6)}${steps}</g>`;
}
const scene = () =>
  `<svg class="ft-scene" viewBox="0 0 364 166" aria-hidden="true" focusable="false"><rect width="364" height="166" fill="#14263e"/><circle cx="322" cy="17" r="8" fill="#f6e7bd"/><g fill="#cfdcec"><circle cx="40" cy="14" r="1.2"/><circle cx="112" cy="20" r="1"/><circle cx="196" cy="12" r="1.3"/><circle cx="262" cy="22" r="1"/></g>${BEATS.map(house).join("")}<rect y="158" width="364" height="8" fill="#2c3f58"/></svg>`;

const CSS = `
#family_table{display:none}
@media screen{
html[data-ft] #family_table{display:block;max-width:560px;margin:0 auto 24px;font-family:Nunito,system-ui,sans-serif;color:#17324d}
html[data-ft] :is(.hw-lab-start,.fm-hero__meta,.fm-hero__lead,.hw-hero .hw-mission-start){display:none!important}
html[data-ft]:not([data-ft-more]):not([data-ft-live="solve"]) .homework-tabs-shell,html[data-ft]:not([data-ft-more]) :is(.hw-lab-extras,.bottom-status-bar,.hw-tonight),html[data-ft]:not([data-ft-more]):not([data-ft-live="solve"]) #mathpad_fab,html[data-ft-live] :is(.hw-hero,.hw-lab-extras,.family-shell,.bottom-status-bar,.hw-skip,.ft-home,.ft-mural-card,.ft-under){display:none!important}
html[data-ft-live]:not([data-ft-live="solve"]) :is(.homework-tabs-shell,[id="mathpad_fab"]){display:none!important}
html[data-ft]:not([data-ft-more]) body.lang-mode-bilingual :is(.hw-hero .fm-eyebrow,.hw-session-banner){display:none!important}
.ft-home{background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 1px 2px #17324d1f,0 10px 28px #17324d14}
.ft-scene{display:block;width:100%;height:auto}
.ft-home>.ft-scene{background:linear-gradient(#14263e 95.18%,#2c3f58 0)}
@media (min-width:700px){.ft-home>.ft-scene{height:clamp(130px,100vh - 510px,200px)}}
@media (max-width:699px){.ft-home>.ft-scene{max-height:max(88px,100svh - 576px)}}
@media (min-width:700px){body.lang-mode-bilingual .ft-home>.ft-scene{height:clamp(70px,100vh - 580px,200px)}}
@media (max-width:699px){body.lang-mode-bilingual .ft-home>.ft-scene{max-height:max(72px,100svh - 592px)}}
.ft-w{fill:#22364f;transition:fill .6s}.ft-room{opacity:0;transition:opacity .6s}
[data-next]>.ft-w{fill:#53647c}[data-done]>.ft-w{fill:#ffd977}[data-done]>.ft-room{opacity:1}
.ft-home__in{padding:20px 20px 12px}
.ft-home h2{font:700 1.75rem/1.12 "Baloo 2",Nunito,sans-serif;margin:0 0 4px;color:#17324d}
.ft-home p{margin:0;font-size:1.0625rem;line-height:1.45}
.ft-home .ft-start{display:block;text-align:center;width:100%;min-height:56px;margin:16px 0 8px;border:0;border-radius:14px;background:#f4b942;color:#14263e;font:800 1.25rem/1 Nunito,sans-serif;cursor:pointer}
.ft-start:hover{background:#ffc95c}
.ft-home [data-resume],[data-started] .ft-home [data-first]{display:none}[data-started] .ft-home [data-resume]{display:inline}
.ft-beats{list-style:none;margin:0;padding:0}
.ft-beats button{display:grid;grid-template-columns:32px 1fr auto;gap:2px 12px;align-items:start;width:100%;min-height:64px;padding:12px 0;border:0;border-top:1px solid #dde5ec;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.ft-beats strong{font-size:1.125rem;line-height:1.3}
.ft-beats span.ft-d{grid-column:2/-1;font-size:1rem;line-height:1.4;color:#3d5468}
.ft-beats small{font-size:.9375rem;color:#4b6276}
.ft-dot{grid-row:1/3;width:28px;height:28px;border-radius:50%;border:2px solid #9db0c0;box-sizing:border-box}
[data-next]>.ft-dot{border-color:#b97a00;background:#fff3d6}
[data-done]>.ft-dot{border-color:#0f6f6c;background:#0f6f6c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.4'%3E%3Cpath d='M6 12.5l4 4L18 8'/%3E%3C/svg%3E")}
.ft-beats small [data-ok]{display:none}[data-done]>small [data-ok]{display:inline}[data-done]>small [data-min]{display:none}
.ft-home .ft-stopnote{font-size:1rem;color:#3d5468;padding:10px 0 2px;border-top:1px solid #dde5ec}
.ft-mural-card{display:grid;grid-template-columns:64px 1fr;gap:14px;align-items:center;width:100%;margin-top:14px;padding:14px;border:0;border-radius:20px;background:#fff;box-shadow:0 1px 2px #17324d1f,0 10px 28px #17324d14;color:#17324d;font:inherit;text-align:left;cursor:pointer}
.ft-mural-card svg{width:64px;height:64px}.ft-mural-card span span{display:block}.ft-mural-card strong{display:block;font:700 1.375rem/1.2 "Baloo 2",Nunito,sans-serif}
.ft-under{display:flex;flex-wrap:wrap;gap:4px 20px;justify-content:center;padding-top:10px}
.ft-under button{min-height:44px;border:0;background:none;color:#12507a;font:700 1rem/1.3 Nunito,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
#family_table :focus-visible{outline:3px solid #12507a;outline-offset:3px}
#family_table[aria-busy] .ft-start{opacity:.6}
}
@media (prefers-reduced-motion:reduce){.ft-w,.ft-room{transition:none}}`
  .replace(/\s*\n\s*/g, "")
  .trim();

/** In <head>: decides, before the first paint, whether the front door or the full lesson shows. */
export function familyTableHead(id) {
  if (!has(id)) return "";
  return `<style id="ft_css_home">${CSS}</style><script>(function(d,q){d.dataset.ft="";if(/[?&](route|section|tab|mission|print)=/.test(q.search)||q.hash.length>1)d.dataset.ftMore="";})(document.documentElement,location)</script>`;
}

/** Right after the lesson title. */
export function familyTable(id) {
  if (!has(id)) return "";
  const { launch } = read(`lessons/${id}.json`);
  const { beats } = read("common.json");
  const { ui: mural } = read("mural.json");
  const row = ([beat, minutes]) =>
    `<li><button type="button" data-beat="${beat}"><span class="ft-dot" aria-hidden="true"></span><strong>${bi(beats[beat])}</strong><small><span data-min>${bi(min(minutes))}</span><span data-ok>${bi(WORDS.done)}</span></small><span class="ft-d">${bi(launch[beat])}</span></button></li>`;
  return `<section id="family_table" data-lesson="${esc(id)}" aria-labelledby="ft_title"><div class="ft-home">${scene()}<div class="ft-home__in"><h2 id="ft_title">${bi(launch.title)}</h2><p>${bi(WORDS.lead)}</p><button type="button" class="ft-start" data-ft-start><span data-first>${bi(WORDS.start)}</span><span data-resume>${bi(WORDS.resume)}</span></button><ol class="ft-beats">${BEATS.map(row).join("")}</ol><p class="ft-stopnote">${bi(WORDS.stop)}</p></div></div><button type="button" class="ft-mural-card" data-ft-mural>${muralArt}<span><strong>${bi(mural.title)}</strong><span>${bi(MURAL_LINE)}</span></span></button><div class="ft-under"><button type="button" data-ft-join>${bi(WORDS.join)}</button><button type="button" data-ft-more-btn aria-expanded="false">${bi(WORDS.more)}</button></div></section>`;
}

/** At the end of the page. If it cannot load, the full lesson shows instead of a dead button. */
export const familyTableTag = (id) =>
  has(id)
    ? `<script type="module" src="/assets/family-table/launch.mjs" onerror="document.documentElement.removeAttribute('data-ft')"></script>\n`
    : "";

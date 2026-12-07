// Static pictures for the Visual Model Builder (models/lib/render-svg.js). Pure string builders, no DOM.
// Each returns one self-contained <svg> (its own <style>, no external CSS or fonts), so the same picture is shown
// on screen, projected, saved as SVG/PNG and placed in a Word file. Shapes and labels carry the meaning; colour
// only repeats it. Every picture has a <title> and <desc> that state what it shows in words.
import { scaleSvg } from "../../algebra-balance-scale/scale-view.js";
import { eqText } from "../../algebra-balance-scale/balance-model.js";
import { lineMultiples, tableRows, tapeParts } from "./ratio-model.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const W = 720;

const STYLE = `<style>
.t{font:700 22px system-ui,-apple-system,"Segoe UI",sans-serif;fill:#17233a}
.s{font:16px system-ui,-apple-system,"Segoe UI",sans-serif;fill:#17233a}
.m{font:600 18px system-ui,-apple-system,"Segoe UI",sans-serif;fill:#17233a}
.q{font:italic 15px system-ui,-apple-system,"Segoe UI",sans-serif;fill:#44546a}
.ln{stroke:#17233a;stroke-width:2;fill:none}
.cellA{fill:#e3f2f1;stroke:#0f5c63;stroke-width:2}
.cellB{fill:#fff3df;stroke:#8a4b00;stroke-width:2;stroke-dasharray:6 3}
.ask{fill:#fff;stroke:#1a56c4;stroke-width:3}
.card{fill:#fff;stroke:#d5dde6;stroke-width:2}
.yes{fill:#e4f4ea;stroke:#1d6b3f;stroke-width:2}
.no{fill:#fde8ea;stroke:#a3262e;stroke-width:2;stroke-dasharray:8 4}
.bb-stand{fill:#44546a}.bb-pivot{fill:#17233a}.bb-beam{stroke:#17233a;stroke-width:8;stroke-linecap:round}
.bb-hangers path{stroke:#44546a;stroke-width:2;fill:none}.bb-pan{fill:#d5dde6;stroke:#44546a;stroke-width:2}
.bb-box rect{fill:#e3f2f1;stroke:#0f5c63;stroke-width:2}.bb-weight circle{fill:#fff3df;stroke:#8a4b00;stroke-width:2}
.bb-balloon ellipse{fill:#fde8ea;stroke:#a3262e;stroke-width:2}.bb-balloon path{stroke:#a3262e;stroke-width:1.5;fill:none}
.bb-chip-text{font:700 15px system-ui,sans-serif;fill:#17233a}
</style>`;

let seq = 0;
function frame(height, title, desc, body) {
  const id = `vmsvg${(seq += 1)}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-labelledby="${id}-t ${id}-d">` +
    `<title id="${id}-t">${esc(title)}</title><desc id="${id}-d">${esc(desc)}</desc>${STYLE}` +
    `<rect width="${W}" height="${height}" fill="#ffffff"/>${body}</svg>`
  );
}

/** Greedy word wrap to about `max` characters per line. */
export function wrap(text, max = 60) {
  const words = String(text ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    if (line && (line + " " + w).length > max) {
      lines.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  return lines;
}
const textLines = (lines, x, y, cls, gap = 22) =>
  lines.map((l, i) => `<text x="${x}" y="${y + i * gap}" class="${cls}">${esc(l)}</text>`).join("");

// ── equation ──────────────────────────────────────────────────────────────
/** The balance for an equation, level, with the equation in large type. */
export function equationSvg(model, { heading = "Solve on the balance" } = {}) {
  const text = eqText(model.eq, model.v);
  const scale = scaleSvg(model.eq, model.v, 0).replace(
    "<svg ",
    `<svg x="100" y="56" width="520" height="250" `,
  );
  return frame(
    380,
    `${heading}: ${text}`,
    `A level balance. Left pan: ${text.split(" = ")[0]}. Right pan: ${text.split(" = ")[1]}. Boxes are ${model.v}, round weights are numbers, balloons are negative amounts.`,
    `<text x="24" y="36" class="t">${esc(heading)}</text>${scale}` +
      `<text x="${W / 2}" y="350" class="t" text-anchor="middle">${esc(text)}</text>`,
  );
}

// ── ratio ─────────────────────────────────────────────────────────────────
const num = (n) => String(Number.isInteger(n) ? n : Math.round(n * 100) / 100);

function ratioTableSvg(c, reveal) {
  const rows = tableRows(c);
  const x0 = 120;
  const cw = 240;
  const rh = 46;
  let body = `<rect x="${x0}" y="70" width="${cw}" height="${rh}" class="cellA"/><rect x="${x0 + cw}" y="70" width="${cw}" height="${rh}" class="cellB"/>`;
  body += `<text x="${x0 + cw / 2}" y="100" class="m" text-anchor="middle">${esc(c.au)}</text><text x="${x0 + cw * 1.5}" y="100" class="m" text-anchor="middle">${esc(c.bu)}</text>`;
  rows.forEach((r, i) => {
    const y = 70 + rh * (i + 1);
    const hide = r.ask && !reveal;
    body += `<rect x="${x0}" y="${y}" width="${cw}" height="${rh}" class="card"/><rect x="${x0 + cw}" y="${y}" width="${cw}" height="${rh}" class="${hide ? "ask" : "card"}"/>`;
    body += `<text x="${x0 + cw / 2}" y="${y + 30}" class="m" text-anchor="middle">${r.a}</text><text x="${x0 + cw * 1.5}" y="${y + 30}" class="m" text-anchor="middle">${hide ? "?" : r.b}</text>`;
  });
  const h = 70 + rh * (rows.length + 1) + 30;
  const desc = `Ratio table. ${rows.map((r) => `${r.a} ${c.au} to ${r.ask && !reveal ? "unknown" : r.b} ${c.bu}`).join("; ")}.`;
  return { h, body, desc };
}

function doubleLineSvg(c, reveal) {
  const ms = lineMultiples(c);
  const x0 = 60;
  const x1 = W - 60;
  const X = (m) => x0 + ((x1 - x0) * m) / ms[ms.length - 1];
  let body = `<text x="${x0}" y="84" class="m">${esc(c.au)}</text><text x="${x0}" y="236" class="m">${esc(c.bu)}</text>`;
  body += `<line x1="${x0}" y1="120" x2="${x1}" y2="120" class="ln"/><line x1="${x0}" y1="190" x2="${x1}" y2="190" class="ln"/>`;
  for (const m of ms) {
    const hide = m === c.k && !reveal;
    body += `<line x1="${X(m)}" y1="110" x2="${X(m)}" y2="130" class="ln"/><line x1="${X(m)}" y1="180" x2="${X(m)}" y2="200" class="ln"/>`;
    body += `<text x="${X(m)}" y="104" class="s" text-anchor="middle">${c.a * m}</text>`;
    body += hide
      ? `<rect x="${X(m) - 18}" y="206" width="36" height="28" class="ask"/><text x="${X(m)}" y="226" class="m" text-anchor="middle">?</text>`
      : `<text x="${X(m)}" y="222" class="s" text-anchor="middle">${c.b * m}</text>`;
  }
  const desc = `Double number line. Top line counts ${c.au} by ${c.a}s, bottom line counts ${c.bu} by ${c.b}s; marks line up in pairs from 0.${reveal ? "" : ` The bottom value under ${c.a * c.k} is the unknown.`}`;
  return { h: 260, body, desc };
}

function tapeSvg(c, reveal) {
  const t = tapeParts(c);
  const part = Math.min(48, Math.floor((W - 260) / Math.max(t.pa, t.pb)));
  const x0 = 220;
  const bar = (y, n, cls, label, each) => {
    let s = `<text x="24" y="${y + 30}" class="m">${esc(label)}</text>`;
    for (let i = 0; i < n; i++)
      s += `<rect x="${x0 + i * part}" y="${y}" width="${part}" height="44" class="${cls}"/>`;
    return s + `<text x="${x0 + n * part + 10}" y="${y + 30}" class="s">${esc(each)}</text>`;
  };
  const scale = c.k;
  const body =
    bar(80, t.pa, "cellA", c.au, `${t.pa} part${t.pa > 1 ? "s" : ""}`) +
    bar(150, t.pb, "cellB", c.bu, `${t.pb} part${t.pb > 1 ? "s" : ""}`) +
    `<text x="24" y="232" class="q">${esc(`Each part: ${num(t.partA)} ${c.au} and ${num(t.partB)} ${c.bu} for ${c.a} : ${c.b}.`)}</text>` +
    (reveal
      ? `<text x="24" y="258" class="q">${esc(`At ${scale} times: ${c.a * scale} ${c.au} and ${c.b * scale} ${c.bu}.`)}</text>`
      : "");
  const desc = `Tape diagram. ${c.au}: ${t.pa} equal parts. ${c.bu}: ${t.pb} equal parts of the same size.`;
  return { h: reveal ? 280 : 256, body, desc };
}

/** One ratio picture. `reveal` fills in the question's answer (for a key, never for students). */
export function ratioSvg(c, { reveal = false, heading } = {}) {
  const pic =
    c.view === "dnl"
      ? doubleLineSvg(c, reveal)
      : c.view === "tape"
        ? tapeSvg(c, reveal)
        : ratioTableSvg(c, reveal);
  const title = heading || `${c.a} ${c.au} for every ${c.b} ${c.bu}`;
  const q = `If there are ${c.a * c.k} ${c.au}, how many ${c.bu}?`;
  return frame(
    pic.h + 40,
    title,
    `${pic.desc} Question: ${q}`,
    `<text x="24" y="36" class="t">${esc(title)}</text>${pic.body}<text x="24" y="${pic.h + 20}" class="q">${esc(q)}</text>`,
  );
}

// ── vocabulary ────────────────────────────────────────────────────────────
/** A vocabulary card: picture, definition, example, non-example, sentence frame. `lang` is en, es or both. */
export function vocabSvg(entry, { lang = "en", iconSvg = "", cards = true } = {}) {
  const pick = (en, es) => (lang === "es" ? [es] : lang === "both" ? [en, es] : [en]);
  const term = pick(entry.term, entry.termEs).join(" / ");
  const def = pick(entry.definition, entry.definitionEs).flatMap((d) => wrap(d, 52));
  const frameText = pick(entry.frame.en, entry.frame.es).flatMap((d) => wrap(d, 70));
  const icon = iconSvg
    ? iconSvg
        .replace(/^<svg\b([^>]*)>/, (_, attrs) => `<svg${attrs.replace(/\s(?:width|height|x|y)="[^"]*"/g, "")}>`)
        .replace(/^<svg /, '<svg x="24" y="60" width="120" height="120" ')
    : "";
  const ex = wrap(entry.example, 34);
  const non = wrap(entry.nonExample, 34);
  const boxH = cards ? Math.max(ex.length, non.length) * 20 + 50 : -40;
  const defY = 84;
  const cardsY = Math.max(200, defY + def.length * 22 + 20);
  const frameY = cardsY + boxH + 40;
  const h = frameY + frameText.length * 22 + 20;
  const exLabel = pick("Example", "Ejemplo").join(" / ");
  const nonLabel = pick("Non-example", "No es ejemplo").join(" / ");
  const body =
    `<text x="24" y="40" class="t">${esc(term)}</text>${icon}${textLines(def, 170, defY, "s")}` +
    (cards ? `<rect x="24" y="${cardsY}" width="324" height="${boxH}" rx="12" class="yes"/><text x="40" y="${cardsY + 28}" class="m">✓ ${esc(exLabel)}</text>${textLines(ex, 40, cardsY + 54, "s", 20)}` +
    `<rect x="372" y="${cardsY}" width="324" height="${boxH}" rx="12" class="no"/><text x="388" y="${cardsY + 28}" class="m">✗ ${esc(nonLabel)}</text>${textLines(non, 388, cardsY + 54, "s", 20)}` : "") +
    textLines(frameText, 24, frameY, "q");
  return frame(
    h,
    term,
    `${entry.term}: ${entry.definition}${cards ? ` Example: ${entry.example}. Non-example: ${entry.nonExample}.` : ""} Sentence frame: ${entry.frame.en}`,
    body,
  );
}

// ── language scenario ─────────────────────────────────────────────────────
/** A printable mission card (title, objective, support, and where to find it). */
export function scenarioSvg(card, { lang = "en", link = "" } = {}) {
  const pick = (o) => (lang === "es" ? [o.es] : lang === "both" ? [o.en, o.es] : [o.en]);
  const lines = [
    ...pick(card.title).map((t) => ["t", t]),
    [
      "m",
      `${pick(card.band).join(" / ")} · ${card.objective} · ${pick(card.environment).join(" / ")}`,
    ],
    ...pick(card.languageObjective).flatMap((t) => wrap(t, 72).map((l) => ["s", l])),
    ["m", lang === "es" ? `Apoyo (nivel ${card.tier})` : `Support (tier ${card.tier})`],
    ...pick(card.support).flatMap((t) => wrap(t, 72).map((l) => ["q", l])),
    ...(link ? (link.match(/.{1,80}/g) || []).map((part) => ["q", part]) : []),
  ];
  let y = 40;
  const body = lines
    .map(([cls, t]) => {
      const out = `<text x="24" y="${y}" class="${cls}">${esc(t)}</text>`;
      y += cls === "t" ? 34 : 26;
      return out;
    })
    .join("");
  return frame(
    y + 10,
    card.title.en,
    `${card.title.en}. Objective: ${card.objective}. ${card.languageObjective.en}`,
    body,
  );
}

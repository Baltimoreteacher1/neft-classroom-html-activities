// Small as a Giant — what a console says to help. No DOM, so a test can read every line.
//
// A hint is a method and then one concrete step, and the step is never the number to
// type and never a height the student has to find. The mouse's notes are real mix-ups.

import { num, show, stepFor } from "./math.js";

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const near = (a, b) => Math.abs(a - b) < 1e-9;

/** Bo's fraction, decimal or percent as it is written on the tag. */
export const tagText = (tag, lang) => (tag.form === "f" ? `${tag.a}/${tag.b}` : tag.form === "d" ? show(tag.a, lang) : `${tag.a}%`);

/**
 * The two lines for thing `t` of room `r`: g is the gate the size is for, kind what the
 * console asks, last the borrowing before this one. say(key, vars) puts them into words.
 */
export function hintLines({ r, t, g, kind, last, lang, say }) {
  const n = (x) => show(x, lang);
  const T = num(g.hi);
  // 10% of the whole, or 1% when the answer is small, or when 10% is the answer itself.
  const slice = (w, p) => {
    const s = p < 10 || near(p, 10) ? 1 : 10;
    return { w: n(w), s, x: n((w * s) / 100) };
  };
  const mirror = () =>
    !last ? say("h2MirrorNone") : last.kind === "mirror" ? say("h2MirrorTwice") : say("h2Mirror", { p: n(num(last.p)), w: n(num(last.whole)) });
  if (r.gate.type === "mirror") {
    const glass = num(r.gate.pct);
    const s = stepFor(glass);
    return [say("h1Glass"), say("h2Glass", { s, x: n((T * s) / glass) })];
  }
  const the = say(`the_${t.kind}`);
  if (kind === "part") {
    const p = num(t.pct);
    if (!t.cm) return [say("h1PartMirror"), mirror()];
    return [say("h1Part", { thing: cap(the), p: n(p) }), say("h2Thing", slice(num(t.cm), p))];
  }
  if (kind === "mirror") return [say("h1Mirror"), mirror()];
  if (kind === "pot") {
    const p = num(t.pct);
    const s = stepFor(p);
    return [say("h1Pot", { p: n(p) }), s === p ? say("h2PotWhole", { n: n(100 / p), p: n(p) }) : say("h2Pot", { s, x: n((T * s) / p) })];
  }
  if (g.tag) {
    const { form, a, b } = g.tag;
    if (t.kind === g.of)
      return [
        say(`h1Form${form.toUpperCase()}`, { a, b, d: n(a) }),
        form !== "f" ? say("h2FormD") : a === 1 ? say("h2FormUnit", { b }) : say("h2FormF", { b, x: n(100 / b) }),
      ];
    // First Bo's height, from the thing on the tag; one part of it, or half when Bo is one part.
    const whole = num(r.things.find((x) => x.kind === g.of).cm);
    const of = say(`of_${g.of}`);
    // Not even by chance the number to type, such as "10% of the bottle is 12 cm" for 12%.
    const type = (T / num(t.cm)) * (t.dial === "one" ? 1 : 100);
    const steps = form !== "f" ? [["10%", whole / 10], ["1%", whole / 100]] : a === 1 ? [["1/2", whole / 2]] : [[`1/${b}`, whole / b], ["1/2", whole / 2]];
    const [q, x] = steps.find((c) => !near(c[1], type)) || steps[0];
    return [say("h1Other", { of: `${tagText(g.tag, lang)} ${of}` }), say("h2Other", { of, q, x: n(x) })];
  }
  if (g.rung) {
    const { k, m } = g.rung;
    if (t.kind === g.rungOf) return [say("h1Rung", { m }), say("h2Rung", { x: n(100 / m) })];
    return [say("h1RungOther", { k }), say("h2RungOther", { x: n(T / k) })];
  }
  const w = num(t.cm);
  return [say(T > w ? "h1ThingOver" : "h1Thing", { t: n(T), thing: the.replace(/^the /, ""), Thing: cap(the) }), say("h2Thing", slice(w, (T / w) * 100))];
}

/** The mouse's note for this room, about the thing in hand. Always a real mix-up. */
export function mouseNote({ key, t, g, last, lang, say }) {
  if (!key) return "";
  const n = (x) => show(x, lang);
  const w = t.cm ? num(t.cm) : 0;
  const p = t.pct ? num(t.pct) : 0;
  const T = num(g.hi);
  switch (key) {
    case "noteRung":
      return say(key, { k: g.rung.k });
    case "noteFrac":
      return say(key, { a: g.tag.a, b: g.tag.b });
    case "noteDec":
      return say(key, { d: n(g.tag.a), e: n(g.tag.a * (g.tag.a < 0.1 ? 1000 : 10)) });
    case "noteOld":
      return last?.kind === "thing" ? say(key, { of: say(`of_${last.vars.what}`), x: n((T / num(last.whole)) * 100) }) : "";
    case "noteBack": {
      if (last?.kind !== "mirror") return "";
      const d = num(last.p) - 100;
      return say(d < 0 ? key : "noteBackDown", { q: n(Math.abs(d)) });
    }
    case "noteTimes":
      return say(key, { p: n(p), w: n(w), x: n(p * w) });
    case "noteMinus":
      return say(key, { p: n(p), w: n(w), x: n(w - p) });
    case "noteTen":
      return say(key, { p: n(p), x: n((p * w) / 10) });
    default:
      return say(key, { p: n(p), t: n(T), x: n((p * T) / 100) });
  }
}

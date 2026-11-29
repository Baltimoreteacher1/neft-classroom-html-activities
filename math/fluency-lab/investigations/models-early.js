// Kindergarten to Grade 2 investigation models: counters under a cover, a ten-frame, and base-ten blocks.
import { C, action, box, noun, pick, refuse, text } from "./model-kit.js";

// K · hidden parts: the whole stays the same while the cover moves; showing + hiding always make the whole. -------------
export const counters = {
  kind: "counters",
  init: ({ total, shown }) => ({ total, shown, peeked: false }),
  actions: (s) => [
    action("more", "Show 1 more", "Mostrar 1 más"),
    action("fewer", "Show 1 fewer", "Mostrar 1 menos"),
    s.peeked
      ? action("peek", "Cover them again", "Tapar otra vez")
      : action("peek", "Lift the cover", "Levantar la tapa"),
  ],
  act(s, id) {
    if (id === "peek") return { state: { ...s, peeked: !s.peeked } };
    if (id === "more")
      return s.shown >= s.total
        ? refuse(
            `All ${s.total} are already showing. None are left to hide.`,
            `Ya se ven las ${s.total}. No queda ninguna escondida.`,
          )
        : { state: { ...s, shown: s.shown + 1 } };
    if (id === "fewer")
      return s.shown <= 0
        ? refuse(
            `None are showing now, so all ${s.total} are hiding.`,
            `Ahora no se ve ninguna, así que las ${s.total} están escondidas.`,
          )
        : { state: { ...s, shown: s.shown - 1 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, setting }) {
    const hidden = s.total - s.shown;
    const W = 320;
    const slot = W / s.total;
    const r = Math.min(16, slot / 2 - 4);
    const cx = (i) => 10 + slot * (i + 0.5);
    let body = "";
    for (let i = 0; i < s.total; i += 1) {
      if (i < s.shown) body += `<circle cx="${cx(i)}" cy="40" r="${r}" fill="${C.b}"/>`;
      else if (s.peeked)
        body += `<circle cx="${cx(i)}" cy="40" r="${r}" fill="#fff" stroke="${C.a}" stroke-width="3" stroke-dasharray="5 3"/>`;
    }
    if (hidden > 0 && !s.peeked)
      body += `<rect x="${10 + slot * s.shown + 2}" y="12" width="${slot * hidden - 4}" height="56" rx="12" fill="${C.a}"/>${text(10 + slot * s.shown + (slot * hidden) / 2, 48, "?", { size: 26, fill: "#fff" })}`;
    const sw = (s.shown / s.total) * W;
    body += `<rect x="10" y="86" width="${W}" height="32" rx="6" fill="#fff" stroke="${C.ink}" stroke-width="2"/>${text(10 + W / 2, 108, String(s.total), { size: 17 })}`;
    if (sw)
      body += `<rect x="10" y="124" width="${sw}" height="32" rx="6" fill="#eaf0fd" stroke="${C.b}" stroke-width="3"/>${sw > 24 ? text(10 + sw / 2, 146, String(s.shown), { size: 17, fill: C.b }) : ""}`;
    if (W - sw)
      body += `<rect x="${10 + sw}" y="124" width="${W - sw}" height="32" rx="6" fill="#fdf0ea" stroke="${C.a}" stroke-width="3" stroke-dasharray="6 4"/>${W - sw > 24 ? text(10 + sw + (W - sw) / 2, 146, s.peeked ? String(hidden) : "?", { size: 17, fill: C.a }) : ""}`;
    const things = noun(setting, s.total, lang);
    const line = s.peeked
      ? pick(
          lang,
          `${s.total} ${things} in all: ${s.shown} showing and ${hidden} hiding. ${s.shown} + ${hidden} = ${s.total}. The total is still ${s.total}.`,
          `${s.total} ${things} en total: ${s.shown} se ven y ${hidden} están escondidas. ${s.shown} + ${hidden} = ${s.total}. El total sigue siendo ${s.total}.`,
        )
      : pick(
          lang,
          `${s.total} ${things} in all. ${s.shown} showing. The cover hides the rest.`,
          `${s.total} ${things} en total. Se ven ${s.shown}. La tapa esconde las demás.`,
        );
    return {
      svg: box(340, 168, body),
      text: line,
      facts: { total: s.total, shown: s.shown, hidden },
    };
  },
};

// Grade 1 · make 10: the frame has ten spaces, so the open spaces are what is missing from ten. -------------------------
export const tenframe = {
  kind: "tenframe",
  init: ({ start }) => ({ start, filled: start }),
  actions: () => [action("add", "Add 1", "Añadir 1"), action("remove", "Take 1 back", "Quitar 1")],
  act(s, id) {
    if (id === "add")
      return s.filled >= 10
        ? refuse("The ten-frame is full. It holds 10.", "El marco de diez está lleno. Cabe 10.")
        : { state: { ...s, filled: s.filled + 1 } };
    if (id === "remove")
      return s.filled <= s.start
        ? refuse(
            `You started with ${s.start}. Take back only what you added.`,
            `Empezaste con ${s.start}. Quita solo lo que añadiste.`,
          )
        : { state: { ...s, filled: s.filled - 1 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, setting, predicting }) {
    const open = 10 - s.filled;
    const added = s.filled - s.start;
    let body = "";
    for (let i = 0; i < 10; i += 1) {
      const x = 20 + (i % 5) * 58;
      const y = 14 + Math.floor(i / 5) * 58;
      body += `<rect x="${x}" y="${y}" width="54" height="54" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`;
      if (s.cells ? s.cells.includes(i) : i < s.filled)
        body += `<circle cx="${x + 27}" cy="${y + 27}" r="20" fill="${i < s.start ? C.b : C.a}"/>`;
    }
    body += text(170, 146, predicting ? `${s.filled} + ? = 10` : `${s.filled} + ${open} = 10`, { size: 18 });
    const things = noun(setting, s.filled, lang);
    const line = predicting
      ? pick(
          lang,
          `${s.filled} ${things} on the ten-frame. The frame holds 10.`,
          `${s.filled} ${things} en el marco de diez. El marco tiene 10.`,
        )
      : added === 0
        ? pick(
            lang,
            `${s.filled} ${things} on the ten-frame. ${open} spaces are open. ${s.filled} + ${open} = 10.`,
            `${s.filled} ${things} en el marco de diez. Hay ${open} espacios vacíos. ${s.filled} + ${open} = 10.`,
          )
        : pick(
            lang,
            `You added ${added}. ${s.start} and ${added} more make ${s.filled}. ${open === 0 ? "The frame is full: 10." : `${open} ${open === 1 ? "space is" : "spaces are"} still open.`}`,
            `Añadiste ${added}. ${s.start} y ${added} más hacen ${s.filled}. ${open === 0 ? "El marco está lleno: 10." : `${open === 1 ? "Queda 1 espacio vacío" : `Quedan ${open} espacios vacíos`}.`}`,
          );
    return {
      svg: box(340, 160, body),
      text: line,
      facts: { filled: s.filled, open, added, needed: 10 - s.start },
    };
  },
};

// Grade 2 · base-ten blocks: a trade swaps 10 of one unit for 1 of the next, so the value never changes. ----------------
const value = (s) => s.h * 100 + s.t * 10 + s.o;
export const blocks = {
  kind: "blocks",
  init: ({ h, t, o }) => ({ h, t, o }),
  actions: () => [
    action("tens-to-hundred", "Trade 10 tens for 1 hundred", "Cambiar 10 decenas por 1 centena"),
    action("hundred-to-tens", "Trade 1 hundred for 10 tens", "Cambiar 1 centena por 10 decenas"),
    action("ones-to-ten", "Trade 10 ones for 1 ten", "Cambiar 10 unidades por 1 decena"),
    action("ten-to-ones", "Trade 1 ten for 10 ones", "Cambiar 1 decena por 10 unidades"),
  ],
  act(s, id) {
    if (id === "tens-to-hundred")
      return s.t < 10
        ? refuse(
            `A trade needs 10 tens. You have ${s.t}.`,
            `Un cambio necesita 10 decenas. Tienes ${s.t}.`,
          )
        : { state: { ...s, t: s.t - 10, h: s.h + 1 } };
    if (id === "hundred-to-tens")
      return s.h < 1
        ? refuse("There is no hundred to trade.", "No hay ninguna centena para cambiar.")
        : s.t + 10 > 30
          ? refuse(
              "There is no more room for tens on this mat.",
              "Ya no hay espacio para más decenas en este tapete.",
            )
          : { state: { ...s, h: s.h - 1, t: s.t + 10 } };
    if (id === "ones-to-ten")
      return s.o < 10
        ? refuse(
            `A trade needs 10 ones. You have ${s.o}.`,
            `Un cambio necesita 10 unidades. Tienes ${s.o}.`,
          )
        : { state: { ...s, o: s.o - 10, t: s.t + 1 } };
    if (id === "ten-to-ones")
      return s.t < 1
        ? refuse("There is no ten to trade.", "No hay ninguna decena para cambiar.")
        : s.o + 10 > 30
          ? refuse(
              "There is no more room for ones on this mat.",
              "Ya no hay espacio para más unidades en este tapete.",
            )
          : { state: { ...s, t: s.t - 1, o: s.o + 10 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, predicting }) {
    let body = "";
    for (let i = 0; i < s.h; i += 1)
      body += `<rect x="${8 + (i % 3) * 40}" y="${8 + Math.floor(i / 3) * 40}" width="36" height="36" fill="#eaf0fd" stroke="${C.b}" stroke-width="2.5"/>`;
    for (let i = 0; i < s.t; i += 1)
      body += `<rect x="${140 + (i % 10) * 15}" y="${8 + Math.floor(i / 10) * 40}" width="11" height="36" fill="#fdf0ea" stroke="${C.a}" stroke-width="2.5"/>`;
    for (let i = 0; i < s.o; i += 1)
      body += `<rect x="${140 + (i % 10) * 15}" y="${130 + Math.floor(i / 10) * 15}" width="11" height="11" fill="#e6f4f1" stroke="${C.c}" stroke-width="2"/>`;
    body +=
      text(60, 150, `${s.h * 100}`, { size: 15, fill: C.b }) +
      text(300, 62, `${s.t * 10}`, { size: 15, fill: C.a });
    const v = value(s);
    const parts = pick(
      lang,
      `${s.h} ${s.h === 1 ? "hundred" : "hundreds"}, ${s.t} ${s.t === 1 ? "ten" : "tens"} and ${s.o} ${s.o === 1 ? "one" : "ones"}.`,
      `${s.h} ${s.h === 1 ? "centena" : "centenas"}, ${s.t} ${s.t === 1 ? "decena" : "decenas"} y ${s.o} ${s.o === 1 ? "unidad" : "unidades"}.`,
    );
    const line = predicting
      ? parts
      : pick(
      lang,
      `${s.h} ${s.h === 1 ? "hundred" : "hundreds"}, ${s.t} ${s.t === 1 ? "ten" : "tens"} and ${s.o} ${s.o === 1 ? "one" : "ones"}. ${s.h * 100} + ${s.t * 10} + ${s.o} = ${v}. A trade changes the blocks but not the value.`,
      `${s.h} ${s.h === 1 ? "centena" : "centenas"}, ${s.t} ${s.t === 1 ? "decena" : "decenas"} y ${s.o} ${s.o === 1 ? "unidad" : "unidades"}. ${s.h * 100} + ${s.t * 10} + ${s.o} = ${v}. Un cambio modifica los bloques, pero no el valor.`,
    );
    return { svg: box(340, 190, body), text: line, facts: { h: s.h, t: s.t, o: s.o, value: v } };
  },
};


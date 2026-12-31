/** Tonight's Game: the pieces every screen shares (cards, buttons, Cubo, pictures). */
import { bi, bilingualPicture, el, has, langMode, listenButton, pair, pictureBox } from "./kit.mjs";

export { bi, el, has, pair };

/** Copy is written as [English, Spanish]. Student lines use tú, lines for adults use ustedes. */
export const t = ([en, es]) => bi(en, es);
export const ariaText = ([en, es]) => (langMode() === "es" ? es : langMode() === "bilingual" ? `${en} / ${es}` : en);

/** A tapped answer that turns itself off would drop the keyboard's place. Move it to the next thing to press. */
export function keepPlace(b) {
  if (!b.disabled || !b.isConnected || (document.activeElement !== b && document.activeElement !== document.body)) return;
  const screen = b.closest(".fg-screen");
  const next = ["ol, .fg-answers, .fg-words", ".fg-screen"].map((group) => b.closest(group)?.querySelector("button:not(:disabled, .hw-term, .fs-listen)")).find(Boolean);
  (next || screen?.querySelector(".fg-title"))?.focus({ preventScroll: true });
}

/* A quick second tap would land on the next screen's button, which sits in the same place. Keyboard presses
 * (detail 0) always count. */
const SETTLE = 350;
let shownAt = -SETTLE;
export const screenShown = () => {
  shownAt = performance.now();
};
export function onTap(b, run) {
  b.addEventListener("click", (e) => {
    if (e.detail > 0 && performance.now() - shownAt < SETTLE) return;
    run();
    keepPlace(b);
  });
  return b;
}

export function button(label, run, cls = "") {
  const b = el("button", `fg-btn ${cls}`.trim(), Array.isArray(label) ? t(label) : label);
  b.type = "button";
  return plain(onTap(b, run));
}
export const row = (...kids) => {
  const r = el("div", "fg-row");
  r.append(...kids.filter(Boolean));
  return r;
};
/** The page underlines math words it can define. The game's own words are not math ("a straight face"), so they opt out. */
export const plain = (node) => {
  node.setAttribute("data-no-vocab", "");
  return node;
};
export const line = (words, cls = "fg-line") => plain(el("p", cls, t(words)));

/** A quiet live line for what just happened on a screen that stays put. */
export function status() {
  const s = el("div", "fg-status");
  s.setAttribute("role", "status");
  s.say = (html) => {
    s.innerHTML = html;
    s.scrollIntoView({ block: "nearest" });
  };
  return s;
}

const FACES = {
  calm: '<circle cx="42" cy="58" r="5"/><circle cx="74" cy="58" r="5"/><path class="fg-ln" d="M46 76q12 8 24 0"/>',
  sly: '<path class="fg-ln" d="M34 50l16 5M82 50l-16 5"/><circle cx="43" cy="61" r="4.500"/><circle cx="73" cy="61" r="4.500"/><path class="fg-ln" d="M48 78q14 6 24-5"/>',
  wow: '<circle cx="42" cy="56" r="6"/><circle cx="74" cy="56" r="6"/><ellipse cx="58" cy="78" rx="7" ry="8"/>',
  happy: '<path class="fg-ln" d="M35 59q7-9 14 0M67 59q7-9 14 0"/><path d="M42 72h32q-2 15-16 15t-16-15z"/>',
  hide: '<rect class="fg-hand" x="28" y="48" width="25" height="18" rx="9"/><rect class="fg-hand" x="63" y="48" width="25" height="18" rx="9"/><path class="fg-ln" d="M50 79h16"/>',
};
/** Cubo, the cube who plays along. Decoration only: whatever Cubo means is always in words too. */
export function cubo(face = "calm") {
  const box = el(
    "div",
    `fg-cubo fg-cubo--${face}`,
    `<svg viewBox="0 0 128 112" focusable="false"><path class="fg-top" d="M12 30L32 10h84L100 30z"/><path class="fg-side" d="M100 30l16-20v76l-16 20z"/><rect class="fg-front" x="12" y="30" width="88" height="76" rx="8"/><g class="fg-face">${FACES[face]}</g></svg>`,
  );
  box.setAttribute("aria-hidden", "true");
  return box;
}

/** What a voice should read: a blank is a pause, not "underscore underscore underscore". */
const spoken = (s) => String(s || "").replace(/_{2,}/g, "…");
export const listen = (p, extra) =>
  listenButton(spoken(extra ? `${p.en} ${extra.en}` : p.en), spoken(extra ? `${p.es} ${extra.es}` : p.es));

/** The question, big, with Listen beside it. */
export function question(q, extra) {
  const box = el("div", "fg-q", `<p class="fg-q__text">${pair(q)}</p>`);
  box.append(listen(q, extra));
  return box;
}

/**
 * A question with somebody's answer to judge. Every choice is listed, because "Which number is greatest?" means nothing
 * without the numbers. `extra` is read aloud after them.
 */
export function claimQuestion(item, extra) {
  const said = (lang) => `${item.choices.map((c) => c[lang]).join("; ")}.${extra ? ` ${extra[lang]}` : ""}`;
  const box = question(item.q, { en: `Choices: ${said("en")}`, es: `Opciones: ${said("es")}` });
  box.append(
    el("p", "fg-tag fg-options__name", bi("The choices", "Las opciones")),
    el("ul", "fg-options", item.choices.map((c) => `<li>${pair(c)}</li>`).join("")),
  );
  return box;
}

/** A drawing of what the question gives, when the picture engine can read it. */
export function picture(ctx, q, open = false) {
  const pic = ctx.pictureFor ? bilingualPicture(ctx.pictureFor, q.en) : null;
  if (!pic?.svg) return null;
  const box = pictureBox(pic, "fg-pic");
  box.open = open;
  return box;
}

/** Something a player says, in a speech bubble. */
export const bubble = (html) => el("div", "fg-bubble", html);

/** A sentence starter, read aloud on request. */
export function starter(frame, label = ["Start with:", "Empieza así:"]) {
  const box = el("div", "fg-starter", `<p><span class="fg-tag" data-no-vocab>${t(label)}</span> <span>${pair(frame)}</span></p>`);
  box.append(listen(frame));
  return box;
}
export const BECAUSE = { en: "I know because ___.", es: "Lo sé porque ___." };
export const DISAGREE = { en: "I don’t agree because ___.", es: "No estoy de acuerdo porque ___." };

export const stamp = (isTrue) =>
  el(
    "p",
    `fg-stamp ${isTrue ? "is-true" : "is-trick"}`,
    `<span aria-hidden="true">${isTrue ? "✓" : "✗"}</span> ${isTrue ? bi("True", "Verdad") : bi("Trick", "Trampa")}`,
  );

/** Why an answer is right, and why the one on the table was not. */
export function because(item, pick = item.correct) {
  const box = el("div", "fg-why");
  if (pick !== item.correct) {
    if (has(item.feedback[pick])) box.append(el("p", "", pair(item.feedback[pick])));
    box.append(el("p", "fg-why__answer", `${bi("True answer:", "Respuesta verdadera:")} <strong>${pair(item.choices[item.correct])}</strong>`));
  }
  if (has(item.why)) box.append(el("p", "", pair(item.why)));
  return box;
}

/** Answer buttons. `run(index, button)` decides what a tap means. */
export function answers(item, run, { skip = -1, cls = "" } = {}) {
  const box = el("div", `fg-answers ${cls}`.trim());
  item.choices.forEach((c, i) => {
    if (i === skip) return;
    const b = button(pair(c), () => run(i, b), "fg-answer");
    b.dataset.i = i;
    box.append(b);
  });
  return box;
}

/** "Close your eyes": one player gets a secret screen. `who` is "kid" or "adult". */
export function secret(ctx, who, then) {
  const forKid = who === "kid";
  ctx.screen({
    big: true,
    title: forKid ? ["Student, this is just for you", "Estudiante, esto es solo para ti"] : ["Grown-up, this is just for you", "Esto es solo para la persona adulta"],
    body: [
      cubo("hide"),
      line(
        forKid
          ? ["Grown-up, close your eyes. No peeking!", "Adultos: cierren los ojos. ¡Sin mirar!"]
          : ["Student, close your eyes. No peeking!", "Estudiante: cierra los ojos. ¡Sin mirar!"],
        "fg-line fg-big",
      ),
    ],
    actions: [button(["OK, show me the secret", "Listo, quiero ver el secreto"], then, "is-main")],
  });
}

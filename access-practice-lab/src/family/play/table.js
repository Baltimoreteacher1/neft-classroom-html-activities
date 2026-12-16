// "Play together" on the Family Hub: six short games a family plays on one device, right on the page. No grade, no
// sign-in, no reading level and no score. Each game is spoken: one person knows something, the others have to talk to
// find out. Any language is welcome; the English is there to try. After a round the family keeps the picture on
// "our shelf" (prefs.family.shelf, this device only). Nothing is timed and nothing is ever taken away.
import { html, rawText } from "../../util.js";
import { i18nFor } from "../../i18n.js";
import { familyPatch, getFamily } from "../state.js";
import { mountPicture, pictureHTML } from "../picture-talk.js";
import { drawRules } from "./draw.js";
import { big, btn, hear, pickOne, who, word } from "./parts.js";
import { ACTIONS, BOARDS, CHOICES, PICTURES, STORY, STORY_LINES, deckFor } from "./decks.js";

const P = (en, es) => [en, es];

export const GAMES = Object.freeze([
  {
    id: "draw",
    pic: "🎨",
    name: P("Draw and guess", "Dibuja y adivina"),
    line: P("Draw a secret word. Your family guesses.", "Dibuja una palabra secreta. Tu familia adivina."),
  },
  {
    id: "guess",
    pic: "🕵️",
    name: P("Guess my picture", "Adivina mi imagen"),
    line: P("Ask yes or no questions. Find the secret.", "Hagan preguntas de sí o no. Descubran el secreto."),
  },
  {
    id: "act",
    pic: "🎭",
    name: P("Act it out", "Actúalo"),
    line: P("Act with no words. Your family guesses.", "Actúa sin palabras. Tu familia adivina."),
  },
  {
    id: "pick",
    pic: "🤔",
    name: P("Which would you pick?", "¿Cuál elegirías?"),
    line: P("How well do you know each other?", "¿Qué tanto se conocen?"),
  },
  {
    id: "story",
    pic: "🎲",
    name: P("Silly story", "Cuento chistoso"),
    line: P("Spin three pictures. Tell the story.", "Giren tres imágenes. Cuenten la historia."),
  },
  {
    id: "listen",
    pic: "👂",
    name: P("Listen and find it", "Escucha y encuéntralo"),
    line: P("Hear a clue. Tap what it describes.", "Escuchen una pista. Toquen lo que describe."),
  },
]);

/** The section on the page: the game cards, an empty stage, and the pictures collected so far. */
export function playHTML(I, prefs) {
  return html`<section class="fpl" id="fsPlay" data-family-play aria-labelledby="fplTitle">
    <div class="fpl-head">
      <div>
        <h2 id="fplTitle" tabindex="-1">${I.T("Play together", "Jueguen juntos")}</h2>
        <p>${I.T("Five-minute talking games for one phone or computer. Use any language you like.", "Juegos de cinco minutos para conversar, con un solo teléfono o computadora. Usen el idioma que quieran.")}</p>
      </div>
      <button type="button" class="btn fpl-surprise" data-fpl-open="any"><span aria-hidden="true">🎲</span> ${I.T("Pick for us", "Elige por nosotros")}</button>
    </div>
    <ul class="fpl-games">
      ${GAMES.map(
        (g) => html`<li><button type="button" class="fpl-game is-${g.id}" data-fpl-open="${g.id}" aria-pressed="false">
          <span class="fpl-game-pic" aria-hidden="true">${g.pic}</span>
          <span class="fpl-game-text"><strong>${I.T(...g.name)}</strong><span>${I.T(...g.line)}</span></span>
        </button></li>`,
      )}
    </ul>
    <div class="fpl-stage" data-fpl-stage hidden></div>
    <div data-fpl-shelf>${shelfHTML(I, prefs)}</div>
  </section>`;
}

function shelfHTML(I, prefs, fresh = "") {
  const shelf = getFamily(prefs).shelf.filter((p) => PICTURES.has(p));
  if (!shelf.length) return "";
  return html`<div class="fpl-shelf">
    <p><strong>${I.T("Our shelf", "Nuestro estante")}</strong> ${I.T(`Pictures you found together: ${shelf.length}`, `Imágenes que encontraron juntos: ${shelf.length}`)}</p>
    <p class="fpl-shelf-row" aria-hidden="true">${shelf.slice(-24).map((p) => html`<span class="${p === fresh ? "is-new" : ""}">${p}</span>`)}</p>
  </div>`;
}

/* ---------- the games: each has start(state), view(I, state), act(action, state) and, for drawing, mount() ---------- */
const RULES = {
  draw: drawRules,
  guess: {
    start: (s) => ({ board: pickOne(BOARDS, s.board), phase: "hide", secret: -1, out: new Set(), guessing: false, miss: "" }),
    view(I, s) {
      const b = s.board;
      const c = b.cards[s.secret];
      if (s.phase === "pass")
        return html`${who(I, !s.child)}<h3 tabindex="-1">${I.T("The secret is safe", "El secreto está guardado")}</h3>
          <p>${I.T("Pass the device. The other person asks the questions.", "Pase el dispositivo. La otra persona hace las preguntas.")}</p>
          ${btn("ready", I.T("I am ready to ask", "Listo para preguntar"), "btn-primary")}`;
      if (s.phase === "won")
        return html`<h3 tabindex="-1">${I.T("You found it!", "¡Lo encontraron!")}</h3>${big(I, c)}
          <p>${I.T("Which question helped the most?", "¿Qué pregunta ayudó más?")}</p>`;
      const hiding = s.phase === "hide";
      return html`${who(I, hiding ? s.child : !s.child)}
        <h3 tabindex="-1">${hiding ? I.T("Tap one secret picture", "Toca una imagen secreta") : s.guessing ? I.T("Tap your guess", "Toca tu respuesta") : I.T("Ask a question. Tap pictures to cross them out.", "Haz una pregunta. Toca las imágenes para descartarlas.")}</h3>
        <p>${hiding ? I.T("Everyone else, look away.", "Los demás, miren a otro lado.") : I.T("The person with the secret says only yes or no.", "Quien guarda el secreto solo dice sí o no.")}</p>
        ${hiding || s.guessing ? "" : html`<ul class="fpl-ask">${b.ask.map((q) => html`<li><span lang="en">${I.TARGET(...q)}</span>${hear(I, q)}</li>`)}</ul>`}
        <div class="fpl-board" role="group" aria-label="${I.S(...b.name)}">
          ${b.cards.map(
            (k, i) => html`<button type="button" class="fpl-tile${s.out.has(i) ? " is-out" : ""}" data-fpl="tile${i}" ${hiding || s.guessing ? "" : html`aria-pressed="${String(s.out.has(i))}"`}>
              <span aria-hidden="true">${k.pic}</span><span lang="en">${word(I, k)}</span></button>`,
          )}
        </div>
        <p role="status" class="fpl-status">${s.miss ? I.T(...s.miss) : ""}</p>
        <div class="fpl-acts">${hiding ? btn("board", I.T("Different pictures", "Otras imágenes")) : s.guessing ? btn("ask", I.T("Ask more questions", "Hacer más preguntas")) : btn("guess", I.T("I know it!", "¡Ya lo sé!"), "btn-primary")}</div>`;
    },
    act(a, s) {
      if (a === "board") return { ...RULES.guess.start(s) };
      if (a === "ready") return { phase: "ask" };
      if (a === "guess") return { guessing: true, miss: "" };
      if (a === "ask") return { guessing: false };
      if (!a.startsWith("tile")) return null;
      const i = Number(a.slice(4));
      if (s.phase === "hide") return { phase: "pass", secret: i };
      if (!s.guessing) {
        const out = new Set(s.out);
        if (!out.delete(i)) out.add(i);
        return { out, miss: "", focus: `[data-fpl="${a}"]` };
      }
      if (i === s.secret) return { phase: "won", found: s.board.cards[i].pic };
      return { out: new Set(s.out).add(i), guessing: false, miss: P("Not that one. Ask one more question.", "Esa no es. Haz otra pregunta.") };
    },
  },
  act: {
    start: (s) => ({ item: pickOne(ACTIONS[s.deck], s.item), phase: "ready" }),
    view(I, s) {
      const [en, es] = s.item.more;
      if (s.phase === "ready")
        return html`${who(I, s.child)}<h3 tabindex="-1">${I.T("You are the actor", "Tú actúas")}</h3>
          <p>${I.T("Hold the device so nobody else can see. Then look at your card.", "Sostén el dispositivo para que nadie más vea. Luego mira tu tarjeta.")}</p>
          ${btn("see", I.T("Show me my card", "Ver mi tarjeta"), "btn-primary")}`;
      if (s.phase === "see")
        return html`<h3 tabindex="-1">${I.T("Your secret card", "Tu tarjeta secreta")}</h3>${big(I, s.item)}
          ${hear(I, [s.item.en, s.item.es])}
          <div class="fpl-acts">${btn("go", I.T("Hide it. I will act!", "Ocultar. ¡Voy a actuar!"), "btn-primary")}${btn("swap", I.T("Different card", "Otra tarjeta"))}</div>`;
      if (s.phase === "go")
        return html`<h3 tabindex="-1">${I.T("Act it out. No words!", "Actúa. ¡Sin palabras!")}</h3>
          <p>${I.T("Family, guess out loud. You can ask:", "Familia, adivinen en voz alta. Pueden preguntar:")}</p>
          <p class="fpl-frame" lang="en">${I.TARGET("Are you ___?", "¿Estás ___?")}</p>
          <div class="fpl-acts">${btn("got", I.T("They got it!", "¡Adivinaron!"), "btn-primary")}${btn("see", I.T("Show my card again", "Ver mi tarjeta otra vez"))}</div>`;
      return html`<h3 tabindex="-1">${I.T("Great acting!", "¡Qué buena actuación!")}</h3>${big(I, s.item)}
        <p>${I.T("Say it together:", "Díganlo juntos:")}</p><p class="fpl-frame" lang="en">${I.TARGET(en, es)}</p>${hear(I, [en, es])}`;
    },
    act(a, s) {
      if (a === "swap") return { item: pickOne(ACTIONS[s.deck], s.item) };
      if (a === "see" || a === "go") return { phase: a };
      return a === "got" ? { phase: "won", found: s.item.pic } : null;
    },
  },
  pick: {
    start: (s) => ({ two: pickOne(CHOICES[s.deck], s.two), phase: "mine", mine: -1, theirs: -1 }),
    view(I, s) {
      const cards = html`<div class="fpl-two">${s.two.map(
        (c, i) => html`<button type="button" class="fpl-choice${s.phase === "won" && s.mine === i ? " is-mine" : ""}" data-fpl="two${i}" ${s.phase === "won" ? html`disabled` : ""}><span class="fpl-card-pic" aria-hidden="true">${c.pic}</span><strong lang="en">${word(I, c)}</strong></button>`,
      )}</div>`;
      if (s.phase === "pass")
        return html`${who(I, !s.child)}<h3 tabindex="-1">${I.T("The choice is secret", "La elección es secreta")}</h3>
          <p>${I.T("Pass the device. Can the other person guess your pick?", "Pase el dispositivo. ¿La otra persona adivina lo que elegiste?")}</p>
          ${btn("ready", I.T("I am ready to guess", "Listo para adivinar"), "btn-primary")}`;
      if (s.phase === "won")
        return html`<h3 tabindex="-1">${s.mine === s.theirs ? I.T("It is a match! You know each other well.", "¡Coinciden! Se conocen muy bien.") : I.T("Surprise! It was the other one.", "¡Sorpresa! Era la otra opción.")}</h3>${cards}
          <p>${I.T("Now tell each other why. You can say:", "Ahora cuéntense por qué. Pueden decir:")}</p>
          <p class="fpl-frame" lang="en">${I.TARGET("I would pick ___ because ___.", "Yo elegiría ___ porque ___.")}</p>`;
      return html`${who(I, s.phase === "mine" ? s.child : !s.child)}
        <h3 tabindex="-1">${s.phase === "mine" ? I.T("Which would you pick?", "¿Cuál elegirías?") : I.T("Which one did they pick?", "¿Cuál eligió la otra persona?")}</h3>
        <p>${s.phase === "mine" ? I.T("Choose in secret. Do not tell!", "Elige en secreto. ¡No lo digas!") : I.T("Think about what they like. Tap your guess.", "Piensa en lo que le gusta. Toca tu respuesta.")}</p>${cards}`;
    },
    act(a, s) {
      if (a === "ready") return { phase: "theirs" };
      if (!a.startsWith("two") || s.phase === "won") return null;
      const i = Number(a.slice(3));
      return s.phase === "mine" ? { mine: i, phase: "pass" } : { theirs: i, phase: "won", found: s.two[s.mine].pic };
    },
  },
  story: {
    start: (s) => ({ phase: "spin", turn: 0, reels: [pickOne(STORY.who, s.reels?.[0]), pickOne(STORY.where, s.reels?.[1]), pickOne(STORY.what, s.reels?.[2])] }),
    view(I, s) {
      const reels = html`<div class="fpl-reels${s.spun ? " is-spun" : ""}">${s.reels.map((c) => big(I, c))}</div>`;
      if (s.phase === "spin")
        return html`<h3 tabindex="-1">${I.T("Your story has three pictures", "Su cuento tiene tres imágenes")}</h3>${reels}
          <div class="fpl-acts">${btn("tell", I.T("Tell our story", "Contar nuestro cuento"), "btn-primary")}${btn("spin", I.T("Spin again", "Girar otra vez"))}</div>`;
      if (s.phase === "won")
        return html`<h3 tabindex="-1">${I.T("The end! What a story.", "¡Fin! Qué cuento.")}</h3>${reels}
          <p>${I.T("Tell it to someone who was not here.", "Cuéntenselo a alguien que no estuvo aquí.")}</p>`;
      const line = STORY_LINES[s.deck][s.turn];
      return html`${who(I, (s.turn % 2 === 0) === s.child)}
        <h3 tabindex="-1">${I.T(`Part ${s.turn + 1} of 4`, `Parte ${s.turn + 1} de 4`)}</h3>${reels}
        <p>${I.T("Finish this sentence out loud. Be as silly as you like.", "Termina esta oración en voz alta. Puede ser muy chistosa.")}</p>
        <p class="fpl-frame" lang="en">${I.TARGET(...line)}</p>
        <div class="fpl-acts">${btn("next", s.turn === 3 ? I.T("The end!", "¡Fin!") : I.T("Next person", "Siguiente persona"), "btn-primary")}</div>`;
    },
    act(a, s) {
      if (a === "spin") return { ...RULES.story.start(s), spun: true };
      if (a === "tell") return { phase: "tell", spun: false };
      if (a !== "next") return null;
      return s.turn === 3 ? { phase: "won", found: s.reels[0].pic } : { turn: s.turn + 1 };
    },
  },
};

/** Wire the section. Returns { open(id) } so the page's "Play a game now" button can start one. */
export function mountPlay(section, ctx, { grade = "", random = Math.random } = {}) {
  const I = i18nFor(ctx);
  const stage = section.querySelector("[data-fpl-stage]");
  const shelf = section.querySelector("[data-fpl-shelf]");
  let game = "";
  let s = null;

  function keep(pic) {
    const old = getFamily(ctx.prefs).shelf.filter((p) => p !== pic);
    ctx.setPrefs(familyPatch(ctx.prefs, { shelf: [...old, pic] }));
    shelf.innerHTML = rawText(html`${shelfHTML(I, ctx.prefs, pic)}`);
  }
  function draw(focus = "h3") {
    const won = s.phase === "won";
    stage.innerHTML = rawText(html`<div class="fpl-play is-${game}${won ? " is-won" : ""}">
      ${won ? html`<p class="fpl-confetti" aria-hidden="true">${"🎉✨⭐🎊✨".match(/./gu).map((x) => html`<span>${x}</span>`)}</p>` : ""}
      ${RULES[game].view(I, s)}
      ${won ? html`<div class="fpl-acts">${btn("again", I.T("Trade places and play again", "Cambiar de turno y jugar otra vez"), "btn-primary")}${btn("other", I.T("Another game", "Otro juego"))}</div>` : ""}
    </div>`);
    RULES[game].mount?.(stage, s, I);
    stage.querySelector(focus)?.focus({ preventScroll: true });
    // A long board can leave the next screen above the window: bring its start back into view.
    if (focus === "h3" && stage.getBoundingClientRect().top < 0) stage.scrollIntoView?.({ block: "start" });
  }
  async function open(id) {
    const ids = GAMES.map((g) => g.id).filter((g) => g !== game);
    game = id === "any" ? ids.filter((g) => g !== "listen")[Math.floor(random() * (ids.length - (ids.includes("listen") ? 1 : 0)))] : id;
    for (const b of section.querySelectorAll(".fpl-game")) b.setAttribute("aria-pressed", String(b.dataset.fplOpen === game));
    section.classList.add("is-open");
    stage.hidden = false;
    if (game === "listen") {
      s = null;
      const opened = game;
      const markup = await pictureHTML(I, "Listening");
      if (game !== opened || !section.isConnected) return;
      stage.innerHTML = rawText(markup);
      mountPicture(stage.querySelector("[data-picture-talk]"), ctx, { pad: false });
    } else {
      s = { deck: deckFor(grade), child: true };
      Object.assign(s, RULES[game].start(s));
      draw();
    }
    stage.scrollIntoView?.({ block: "start" });
  }

  section.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-fpl-open]");
    if (opener) return void open(opener.dataset.fplOpen);
    const a = e.target.closest("[data-fpl]")?.dataset.fpl;
    if (!a || !s) return;
    if (a === "other") return void open("any");
    if (a === "again") {
      s = { ...s, child: !s.child, found: "", spun: false };
      Object.assign(s, RULES[game].start(s));
      return draw();
    }
    const patch = RULES[game].act(a, s);
    if (!patch) return;
    const { focus, ...next } = patch;
    Object.assign(s, next);
    if (patch.found) keep(patch.found);
    draw(focus);
  });
  return { open };
}

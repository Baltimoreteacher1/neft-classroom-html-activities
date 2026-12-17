// Art Museum play rooms: Word Match, Treasure Hunt, Curate an Exhibit and Curator Chat. Routes /art-museum/{match,hunt,
// exhibit,chat}. Loaded on demand by views/art-museum.js. No timers: nothing here is a race. Progress is device-only.
import { languageHelpHTML } from "./art-museum-help.js";
import { studioArtHTML } from "../lang/studio-art.js";
import { artSVG } from "../art-museum/art.js";
import { exhibitHref, leadFor } from "../art-museum/curator-catalog.js";
import { FUNCTIONS } from "../art-museum/frames.js";
import { bandContent } from "../art-museum/model.js";
import {
  CHAT_STEPS,
  completeQuest,
  curatorReply,
  huntTargets,
  isMatch,
  locationHint,
  matchCards,
  MATCH_ROUNDS,
  reviewExhibit,
  THEMES,
} from "../art-museum/play-model.js";
import { i18nFor } from "../i18n.js";
import { html, raw } from "../util.js";

const BAND_ARTS = (band) => bandContent(band).rooms.flatMap((r) => r.artworks);
const todayISO = () => new Date().toLocaleDateString("en-CA");
let st = {};

const crumbs = (I, band, hrefFor, en, es) => html`<nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
  <a href="${hrefFor(band, "")}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span> <span>${I.T(en, es)}</span></nav>`;
const keepPick = (list, ctx, done, keep) => {
  const asked = Number(ctx.route.tab);
  if (asked >= 1 && asked <= list.length) return list[asked - 1];
  return list.find((x) => x.id === keep) || list.find((x) => !done.includes(x.id)) || list[0];
};
const rounds = (I, band, hrefFor, id, list, cur, done, label) => html`<nav class="am-steps" aria-label="${I.S("Choose one", "Elige uno")}"><ol>
  ${list.map((x, i) => html`<li><a href="${hrefFor(band, id, i + 1)}" ${x.id === cur.id ? raw('aria-current="step"') : ""} class="${done.includes(x.id) ? "is-done" : ""}"><span aria-hidden="true">${done.includes(x.id) ? "✓" : i + 1}</span>${label(x, i)}${done.includes(x.id) ? html`<span class="visually-hidden">${I.S(" (done)", " (hecha)")}</span>` : ""}</a></li>`)}
</ol></nav>`;
const frameLine = (I, en, es) => html`<p class="am-frame-line" lang="en">${I.TARGET(en, es)}</p>`;

// The artwork's own words, first in the help panel.
const artWords = (art) => ({ extra: { title: { en: "Words for this artwork", es: "Palabras de esta obra" }, words: art.vocab } });

// ── Word Match ───────────────────────────────────────────────────────────────────────────────────────────────────
function matchHTML(ctx, I, band, progress, hrefFor) {
  const list = MATCH_ROUNDS.map((id) => ({ id }));
  const cur = keepPick(list, ctx, progress.lab.match.done, st.match?.round);
  if (st.match?.round !== cur.id) st.match = { round: cur.id, cards: matchCards(band, cur.id, progress.lab.match.done.length), open: [], matched: [], moves: 0 };
  const m = st.match;
  const tier = progress.tier;
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Word Match", "Word Match")}
    <h1 tabindex="-1">${I.T("Word Match", "Word Match")}</h1>
    <p>${I.T("Turn over two cards. Match the picture and the word. There is no clock.", "Voltea dos tarjetas. Une la imagen y la palabra. No hay reloj.")}</p>
    ${rounds(I, band, hrefFor, "match", list, cur, progress.lab.match.done, (_x, i) => I.T(`Round ${i + 1}`, `Ronda ${i + 1}`))}
    ${studioArtHTML(`match:${cur.id}`, { I, grades: band })}
    <div class="am-cards" data-gx-grid role="group" aria-label="${I.S("Cards", "Cartas")}">
      ${m.cards.map((c, i) => html`<button type="button" class="am-card-btn" data-gx-card="${i}" aria-label="${I.S(`Card ${i + 1}, face down`, `Carta ${i + 1}, boca abajo`)}"><span aria-hidden="true">?</span></button>`)}
    </div>
    <p class="am-feedback" role="status" aria-live="polite" data-gx-status></p>
    <div class="am-actions"><button type="button" class="ghost small" data-say="" data-gx-hear hidden>🔊 ${I.T("Hear the word", "Escuchar la palabra")}</button></div>
    ${languageHelpHTML(I, band, tier, "match")}
  </div>`;
}
function paintMatch(host, I, tier, bilingual) {
  const m = st.match;
  host.querySelectorAll("[data-gx-card]").forEach((b) => {
    const i = Number(b.dataset.gxCard);
    const c = m.cards[i];
    const up = m.open.includes(i) || m.matched.includes(c.pair);
    b.classList.toggle("is-up", up);
    b.classList.toggle("is-matched", m.matched.includes(c.pair));
    b.disabled = m.matched.includes(c.pair);
    if (!up) { b.innerHTML = "<span aria-hidden=\"true\">?</span>"; b.setAttribute("aria-label", I.S(`Card ${i + 1}, face down`, `Carta ${i + 1}, boca abajo`)); return; }
    const es = tier === 3 || bilingual ? ` <small lang="es">${c.es}</small>` : "";
    if (c.kind === "pic") { b.innerHTML = `<span class="am-card-pic" aria-hidden="true">${c.pic}</span>`; b.setAttribute("aria-label", I.S(`Card ${i + 1}: picture of ${c.en}`, `Carta ${i + 1}: imagen de ${c.en}`)); }
    else { b.innerHTML = `<strong lang="en">${c.en}</strong>${es}`; b.setAttribute("aria-label", I.S(`Card ${i + 1}: the word ${c.en}`, `Carta ${i + 1}: la palabra ${c.en}`)); }
  });
}

// ── Treasure Hunt ────────────────────────────────────────────────────────────────────────────────────────────────
function huntHTML(ctx, I, band, progress, hrefFor) {
  const arts = BAND_ARTS(band);
  const art = keepPick(arts, ctx, progress.lab.hunt.done, st.hunt?.id);
  if (st.hunt?.id !== art.id) st.hunt = { id: art.id, targets: huntTargets(art.id), at: 0, wrong: 0, found: [] };
  const h = st.hunt;
  const t = h.targets[h.at];
  const tier = progress.tier;
  const voc = art.vocab.find((v) => v.en === t?.word);
  const all = h.at >= h.targets.length;
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Treasure Hunt", "Búsqueda del tesoro")}
    <h1 tabindex="-1">${I.T("Treasure Hunt", "Búsqueda del tesoro")}</h1>
    <p>${I.T("Read or listen to the word. Find it in the picture. Tap it.", "Lee o escucha la palabra. Búscala en la imagen. Tócala.")}</p>
    ${rounds(I, band, hrefFor, "hunt", arts, art, progress.lab.hunt.done, (a) => html`${I.TARGET(a.title.en, a.title.es)}`)}
    ${languageHelpHTML(I, band, tier, "hunt", artWords(art))}
    <div class="am-hunt-prompt" role="status" aria-live="polite" data-gh-prompt>
      <strong>${all ? I.T("You found every word!", "¡Encontraste todas las palabras!") : I.T("Find:", "Encuentra:")} <span lang="en" data-gh-word>${all ? "" : t.word}</span></strong>
      <button type="button" class="ghost small" data-say="${all ? "" : t.word}" data-gh-hear aria-label="${I.S("Hear the word", "Escuchar la palabra")}">🔊</button>
      ${tier >= 2 ? html`<span class="am-hunt-pic" aria-hidden="true" data-gh-pic>${voc?.pic || ""}</span>` : ""}
      ${tier === 3 ? html`<span lang="es" data-gh-es>${voc?.es || ""}</span>` : ""}
    </div>
    <div class="am-frame am-hunt-frame">${raw(artSVG(art.id, { label: I.S(art.alt.en, art.alt.es) }))}
      <div class="am-spots">${h.targets.slice().sort((a, b) => a.index - b.index).map((s) => html`<span class="am-spot" style="left:${(s.x / 4).toFixed(1)}%;top:${(s.y / 3).toFixed(1)}%"><button type="button" class="am-spot-btn ${h.found.includes(s.word) ? "is-found" : ""}" data-gh-spot="${s.index}" ${h.found.includes(s.word) ? raw("disabled") : ""} aria-label="${I.S(`Spot ${s.index + 1}`, `Punto ${s.index + 1}`)}">${h.found.includes(s.word) ? "✓" : s.index + 1}</button></span>`)}</div>
    </div>
    <p class="am-feedback" role="status" aria-live="polite" data-gh-status></p>
    <p class="am-fine" data-gh-count>${I.T(`Found ${h.found.length} of ${h.targets.length}.`, `Encontradas ${h.found.length} de ${h.targets.length}.`)}</p>
    <ul class="am-look-words" data-gh-found>${h.found.map((w) => html`<li>${w}</li>`)}</ul>
  </div>`;
}

// ── Curate an Exhibit ────────────────────────────────────────────────────────────────────────────────────────────
function exhibitHTML(ctx, I, band, progress, hrefFor) {
  const arts = BAND_ARTS(band);
  const done = Object.keys(progress.lab.exhibit.done);
  const theme = keepPick(THEMES, ctx, done, st.exhibit?.theme);
  if (st.exhibit?.theme !== theme.id) st.exhibit = { theme: theme.id, picks: progress.lab.exhibit.done[theme.id]?.picks.slice() || [], text: progress.lab.exhibit.done[theme.id]?.text || "" };
  const x = st.exhibit;
  const tier = progress.tier;
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Curate an Exhibit", "Arma una exposición")}
    <h1 tabindex="-1">${I.T("Curate an Exhibit", "Arma una exposición")}</h1>
    <p class="am-holo-link"><a href="${exhibitHref(band, leadFor(band))}">${I.T("Curator challenge: pair two works and write the label", "Reto de curaduría: une dos obras y escribe la etiqueta")} <span aria-hidden="true">→</span></a></p>
    ${rounds(I, band, hrefFor, "exhibit", THEMES, theme, done, (th) => I.T(th.en, th.es))}
    <h2>${I.T(theme.ask[0], theme.ask[1])}</h2>
    <p class="am-fine">${I.T("Tap three pictures. Tap them in the order you want for your show.", "Toca tres imágenes. Tócalas en el orden que quieres para tu exposición.")}</p>
    <div class="am-split">
    <div class="am-split-main">
    ${languageHelpHTML(I, band, tier, "exhibit")}
    <label for="gxText"><strong>${I.T("Why did you choose them?", "¿Por qué las elegiste?")}</strong></label>
    ${tier === 3 ? html`<ul class="am-look-words">${arts.flatMap((a) => a.vocab.slice(0, 2)).map((v) => html`<li><span aria-hidden="true">${v.pic}</span> <strong lang="en">${v.en}</strong> <span lang="es">${v.es}</span></li>`)}</ul>` : ""}
    <textarea id="gxText" data-gx-text rows="3" maxlength="500" lang="en" spellcheck="true">${x.text}</textarea>
    <button type="button" class="btn btn-primary" data-gx-check>${I.T("Open my exhibit", "Abrir mi exposición")}</button>
    <p class="am-feedback" role="status" aria-live="polite" data-gx-status></p>
    </div>
    <div class="am-guesses am-guesses-col" data-gx-picks role="group" aria-label="${I.S("Artworks to choose", "Obras para elegir")}">
      ${arts.map((a) => html`<button type="button" class="am-guess" data-gx-pick="${a.id}" aria-pressed="false"><span class="am-pick-n" data-gx-n aria-hidden="true"></span><span class="am-guess-art">${raw(artSVG(a.id))}</span><strong>${I.TARGET(a.title.en, a.title.es)}</strong></button>`)}
    </div>
    </div>
  </div>`;
}

// ── Curator Chat ─────────────────────────────────────────────────────────────────────────────────────────────────
function chatHTML(ctx, I, band, progress, hrefFor) {
  const arts = BAND_ARTS(band);
  const art = keepPick(arts, ctx, progress.lab.chat.done, st.chat?.id);
  if (st.chat?.id !== art.id) st.chat = { id: art.id, step: 0, log: [] };
  const c = st.chat;
  const tier = progress.tier;
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Chat with the Curator", "Habla con la curadora")}
    <h1 tabindex="-1">${I.T("Chat with the Curator", "Habla con la curadora")}</h1>
    <p>${I.T("Talk about one artwork. The curator asks three questions. Answer in English.", "Habla de una obra. La curadora hace tres preguntas. Responde en inglés.")}</p>
    ${rounds(I, band, hrefFor, "chat", arts, art, progress.lab.chat.done, (a) => html`${I.TARGET(a.title.en, a.title.es)}`)}
    <figure class="am-chat-art">${raw(artSVG(art.id, { label: I.S(art.alt.en, art.alt.es) }))}</figure>
    <div class="am-chat" data-gc-log role="log" tabindex="0" aria-live="polite" aria-label="${I.S("Conversation", "Conversación")}"></div>
    ${languageHelpHTML(I, band, tier, "chat", artWords(art))}
    <label for="gcText"><strong>${I.T("Your answer", "Tu respuesta")}</strong></label>
    ${tier >= 2 ? html`<p class="am-frame-line" lang="en" data-gc-frame></p>` : ""}
    <textarea id="gcText" data-gc-text rows="2" maxlength="400" lang="en" spellcheck="true"></textarea>
    <button type="button" class="btn btn-primary" data-gc-send>${I.T("Send", "Enviar")}</button>
  </div>`;
}

export function renderGame(ctx, I, band, progress, hrefFor) {
  const id = ctx.route.id;
  if (id === "match") return matchHTML(ctx, I, band, progress, hrefFor);
  if (id === "hunt") return huntHTML(ctx, I, band, progress, hrefFor);
  if (id === "exhibit") return exhibitHTML(ctx, I, band, progress, hrefFor);
  return chatHTML(ctx, I, band, progress, hrefFor);
}

// ── events ───────────────────────────────────────────────────────────────────────────────────────────────────────
export function mountGame(host, ctx, band, h) {
  const I = i18nFor(ctx);
  const route = ctx.route.id;
  const finish = (mutate, activity) => {
    const p = mutate(h.load(band));
    h.save(band, completeQuest(p, band, activity, todayISO()));
  };
  const status = (sel, text, ok = false) => {
    const el = host.querySelector(sel);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-ok", ok);
  };
  const tier = h.load(band).tier;

  if (route === "match") {
    const m = st.match;
    const hear = host.querySelector("[data-gx-hear]");
    const paint = () => paintMatch(host, I, tier, I.mode !== "en");
    paint();
    host.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-gx-card]");
      if (!btn) return;
      const i = Number(btn.dataset.gxCard);
      if (m.matched.includes(m.cards[i].pair) || m.open.includes(i)) return;
      if (m.open.length === 2) m.open = [];
      m.open.push(i);
      hear.setAttribute("data-say", m.cards[i].en);
      hear.hidden = false;
      if (m.open.length === 2) {
        m.moves++;
        const [a, b] = m.open.map((k) => m.cards[k]);
        if (isMatch(a, b)) {
          m.matched.push(a.pair);
          m.open = [];
          const all = m.matched.length === m.cards.length / 2;
          status("[data-gx-status]", all ? I.S(`All matched in ${m.moves} tries. Well done!`, `¡Todas unidas en ${m.moves} intentos! ¡Bien hecho!`) : I.S(`Match! ${a.en}.`, `¡Pareja! ${a.en}.`), true);
          if (all) finish((p) => ({ ...p, lab: { ...p.lab, match: { done: p.lab.match.done.includes(m.round) ? p.lab.match.done : [...p.lab.match.done, m.round], moves: Math.min(99999, p.lab.match.moves + m.moves) } } }), "match");
        } else status("[data-gx-status]", I.S("Not a pair. Tap any card to try again.", "No es pareja. Toca una carta para intentar otra vez."));
      } else status("[data-gx-status]", "");
      paint();
      if (m.matched.length === m.cards.length / 2) ctx.rerender();
    });
  }

  if (route === "hunt") {
    const s = st.hunt;
    const found = host.querySelector("[data-gh-found]");
    host.addEventListener("click", (event) => {
      const spot = event.target.closest("[data-gh-spot]");
      if (!spot || s.at >= s.targets.length) return;
      const t = s.targets[s.at];
      const i = Number(spot.dataset.ghSpot);
      if (i === t.index) {
        s.found.push(t.word);
        s.at++;
        s.wrong = 0;
        spot.disabled = true;
        spot.classList.add("is-found");
        spot.textContent = "✓";
        const li = document.createElement("li");
        li.textContent = t.word;
        found.append(li);
        host.querySelector("[data-gh-count]").textContent = I.S(`Found ${s.found.length} of ${s.targets.length}.`, `Encontradas ${s.found.length} de ${s.targets.length}.`);
        const next = s.targets[s.at];
        if (next) {
          host.querySelector("[data-gh-word]").textContent = next.word;
          host.querySelector("[data-gh-hear]").setAttribute("data-say", next.word);
          const art = BAND_ARTS(band).find((a) => a.id === s.id);
          const v = art.vocab.find((x) => x.en === next.word);
          const pic = host.querySelector("[data-gh-pic]");
          if (pic) pic.textContent = v?.pic || "";
          const es = host.querySelector("[data-gh-es]");
          if (es) es.textContent = v?.es || "";
          status("[data-gh-status]", I.S(`Yes! That is the ${t.word}.`, `¡Sí! Eso es ${t.word}.`), true);
        } else {
          status("[data-gh-status]", I.S("You found every word!", "¡Encontraste todas las palabras!"), true);
          finish((p) => ({ ...p, lab: { ...p.lab, hunt: { done: p.lab.hunt.done.includes(s.id) ? p.lab.hunt.done : [...p.lab.hunt.done, s.id] } } }), "hunt");
          ctx.rerender();
        }
      } else {
        s.wrong++;
        const miss = I.S("Not that one. Try another spot.", "Ese no es. Prueba con otro punto.");
        const hint = s.wrong >= 2 ? locationHint(t.x, t.y) : null;
        status("[data-gh-status]", hint ? `${miss} ${I.S(hint.en, hint.es)}` : miss);
      }
    });
  }

  if (route === "exhibit") {
    const x = st.exhibit;
    const paint = () => host.querySelectorAll("[data-gx-pick]").forEach((b) => {
      const n = x.picks.indexOf(b.dataset.gxPick);
      b.setAttribute("aria-pressed", String(n >= 0));
      b.querySelector("[data-gx-n]").textContent = n >= 0 ? String(n + 1) : "";
    });
    paint();
    host.addEventListener("click", (event) => {
      const pick = event.target.closest("[data-gx-pick]");
      if (pick) {
        const id = pick.dataset.gxPick;
        x.picks = x.picks.includes(id) ? x.picks.filter((p) => p !== id) : x.picks.length < 3 ? [...x.picks, id] : x.picks;
        return paint();
      }
      if (!event.target.closest("[data-gx-check]")) return;
      x.text = host.querySelector("[data-gx-text]").value;
      const r = reviewExhibit(band, x.picks, x.text);
      const tip = {
        picks: I.S("Pick exactly three artworks.", "Elige exactamente tres obras."),
        words: I.S("Write a little more.", "Escribe un poco más."),
        reason: I.S("Give a reason with “because”.", "Da una razón con «because»."),
        names: I.S("Name at least two of your artworks.", "Nombra al menos dos de tus obras."),
      };
      status("[data-gx-status]", r.ok ? I.S("Your exhibit is open! Visitors will read your reason.", "¡Tu exposición está abierta! Los visitantes leerán tu razón.") : r.missing.map((k) => tip[k]).join(" "), r.ok);
      if (r.ok) finish((p) => ({ ...p, lab: { ...p.lab, exhibit: { done: { ...p.lab.exhibit.done, [x.theme]: { picks: x.picks.slice(), text: x.text.slice(0, 1200) } } } } }), "exhibit");
    });
  }

  if (route === "chat") {
    const c = st.chat;
    const log = host.querySelector("[data-gc-log]");
    const frame = host.querySelector("[data-gc-frame]");
    const say = (who, text) => {
      const li = document.createElement("div");
      li.className = who === "me" ? "am-bubble am-me" : "am-bubble";
      const b = document.createElement("strong");
      b.textContent = who === "me" ? I.S("You: ", "Tú: ") : I.S("Curator: ", "Curadora: ");
      li.append(b, document.createTextNode(text));
      log.append(li);
    };
    const ask = () => {
      const step = CHAT_STEPS[c.step];
      say("curator", I.S(step.ask[0], step.ask[1]));
      if (frame) frame.textContent = FUNCTIONS[band][step.kind].starter.en;
    };
    c.log.forEach((l) => say(l.who, l.text));
    if (!c.log.length) { ask(); c.log.push({ who: "curator", text: I.S(CHAT_STEPS[0].ask[0], CHAT_STEPS[0].ask[1]) }); }
    else if (frame) frame.textContent = FUNCTIONS[band][CHAT_STEPS[Math.min(c.step, 2)].kind].starter.en;
    host.addEventListener("click", (event) => {
      if (!event.target.closest("[data-gc-send]") || c.step >= CHAT_STEPS.length) return;
      const box = host.querySelector("[data-gc-text]");
      const text = box.value.trim();
      if (!text) return box.focus();
      say("me", text);
      c.log.push({ who: "me", text });
      const r = curatorReply(band, c.step, text, c.step);
      const line = I.S(r.reply.en, r.reply.es);
      say("curator", line);
      c.log.push({ who: "curator", text: line });
      box.value = "";
      if (r.ok) {
        c.step++;
        if (c.step < CHAT_STEPS.length) { ask(); c.log.push({ who: "curator", text: I.S(CHAT_STEPS[c.step].ask[0], CHAT_STEPS[c.step].ask[1]) }); }
        else {
          const done = I.S("That was a great conversation. Chat complete!", "Fue una gran conversación. ¡Chat completo!");
          say("curator", done);
          c.log.push({ who: "curator", text: done });
          finish((p) => ({ ...p, lab: { ...p.lab, chat: { done: p.lab.chat.done.includes(c.id) ? p.lab.chat.done : [...p.lab.chat.done, c.id] } } }), "chat");
        }
      }
      box.focus();
    });
  }
}
export function unmountGame() {
  st = {};
}

// Gallery Lab games: Mystery Artwork, Describe-to-Draw and Remix Studio. Routes /art-museum/{mystery,barrier,remix}.
// Loaded on demand by views/art-museum.js. Progress goes through the same per-band store as the tour; nothing leaves the device.
import { artSVG } from "../art-museum/art.js";
import { GAME_COLORS, BAND_GAME } from "../art-museum/frames.js";
import { checkReason, mysteryClues, mysteryPoints, parseDescription, sceneList, scoreScene } from "../art-museum/games-model.js";
import { completeQuest } from "../art-museum/play-model.js";
import { neutralRemix, REMIX, remixFilterSVG, reviewRemix } from "../art-museum/lab-model.js";
import { bandContent, REMIX_KEYS } from "../art-museum/model.js";
import { html, raw } from "../util.js";

const BAND_ARTS = (band) => bandContent(band).rooms.flatMap((r) => r.artworks);
const es = (t) => html`<span lang="es">${t}</span>`;
const quest = (band, p, id) => completeQuest(p, band, id, new Date().toLocaleDateString("en-CA"));
let state = { mystery: null, barrier: null, remix: null };
let flash = null;

const crumbs = (I, band, hrefFor, titleEn, titleEs) => html`<nav class="am-crumbs" aria-label="${I.S("Breadcrumb", "Ruta")}">
  <a href="${hrefFor(band, "")}">${I.T("Art Museum Tour", "Recorrido por el museo de arte")}</a> <span aria-hidden="true">/</span> <span>${I.T(titleEn, titleEs)}</span></nav>`;
// Stay on the round in view: finishing it must not swap the screen under the learner's feedback.
const pick = (list, ctx, done, keepId) => {
  const asked = Number(ctx.route.tab);
  if (asked >= 1 && asked <= list.length) return list[asked - 1];
  return list.find((x) => x.id === keepId) || list.find((x) => !done.includes(x.id)) || list[0];
};
const stepNav = (I, band, hrefFor, id, list, cur, done) => html`<nav class="am-steps" aria-label="${I.S("Choose one", "Elige uno")}"><ol>
  ${list.map((x, i) => html`<li><a href="${hrefFor(band, id, i + 1)}" ${x.id === cur.id ? raw('aria-current="step"') : ""} class="${done.includes(x.id) ? "is-done" : ""}"><span aria-hidden="true">${done.includes(x.id) ? "✓" : i + 1}</span>${I.T(`Round ${i + 1}`, `Ronda ${i + 1}`)}${done.includes(x.id) ? html`<span class="visually-hidden">${I.S(" (done)", " (hecha)")}</span>` : ""}</a></li>`)}
</ol></nav>`;

// ── Mystery Artwork ───────────────────────────────────────────────────────────────────────────────────────────────
function mysteryHTML(ctx, I, band, progress, hrefFor) {
  const arts = BAND_ARTS(band);
  const solved = progress.lab.mystery.solved;
  const art = pick(arts, ctx, solved, state.mystery?.id);
  if (state.mystery?.id !== art.id) state.mystery = { id: art.id, seen: 1, wrong: [], guess: null };
  const m = state.mystery;
  const clues = mysteryClues(band, art.id);
  const tier = progress.tier;
  const won = m.guess === art.id;
  const shown = won || m.seen >= clues.length ? clues : clues.slice(0, m.seen);
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Mystery Artwork", "Obra misteriosa")}
    <h1 tabindex="-1">${I.T("Mystery Artwork", "Obra misteriosa")}</h1>
    <p>${I.T("Read the clues. Pick the artwork. Fewer clues means more points. Then say why.", "Lee las pistas. Elige la obra. Menos pistas, más puntos. Luego explica por qué.")}</p>
    ${stepNav(I, band, hrefFor, "mystery", arts, art, solved)}
    <ol class="am-clues" aria-label="${I.S("Clues", "Pistas")}">
      ${shown.map((c, i) => html`<li><span lang="en">${I.TARGET(c.en, c.es)}</span>${tier === 3 ? html` <button type="button" class="ghost small" data-say="${c.en}" aria-label="${I.S(`Hear clue ${i + 1}`, `Escuchar pista ${i + 1}`)}">🔊</button>` : ""}</li>`)}
    </ol>
    ${!won && m.seen < clues.length ? html`<button type="button" class="ghost" data-gm-clue>${I.T("Show another clue", "Mostrar otra pista")} (${m.seen} / ${clues.length})</button>` : ""}
    <div class="am-guesses" role="group" aria-label="${I.S("Which artwork is it?", "¿Qué obra es?")}">
      ${arts.map((a) => html`<button type="button" class="am-guess ${m.wrong.includes(a.id) ? "is-wrong" : ""} ${won && a.id === art.id ? "is-right" : ""}" data-gm-guess="${a.id}" ${m.wrong.includes(a.id) || won ? raw("disabled") : ""}>
        <span class="am-guess-art">${raw(artSVG(a.id))}</span><strong>${I.TARGET(a.title.en, a.title.es)}</strong></button>`)}
    </div>
    <p class="am-feedback ${won ? "is-ok" : ""}" role="status" aria-live="polite">${flash?.mystery || ""}</p>
    ${won ? html`<div class="am-reason">
      <label for="gmReason"><strong>${I.T("Why do you think so? Use a word from a clue.", "¿Por qué lo crees? Usa una palabra de una pista.")}</strong></label>
      ${tier >= 2 ? html`<p class="am-frame-line" lang="en">${I.TARGET(`I think it is ${art.title.en} because the clue says ___.`, `Creo que es ${art.title.es} porque la pista dice ___.`)}</p>` : ""}
      <textarea id="gmReason" data-gm-reason rows="3" maxlength="300" lang="en" spellcheck="true"></textarea>
      <button type="button" class="btn btn-primary" data-gm-reason-check>${I.T("Check my reason", "Revisar mi razón")}</button>
    </div>` : ""}
    <p class="am-fine">${I.T(`Points so far: ${progress.lab.mystery.points}.`, `Puntos hasta ahora: ${progress.lab.mystery.points}.`)}</p>
  </div>`;
}

// ── Describe-to-Draw ──────────────────────────────────────────────────────────────────────────────────────────────
const SHAPE_PATH = {
  circle: (s) => `<circle cx="0" cy="0" r="${s * 0.42}"/>`,
  square: (s) => `<rect x="${-s * 0.4}" y="${-s * 0.4}" width="${s * 0.8}" height="${s * 0.8}"/>`,
  triangle: (s) => `<polygon points="0,${-s * 0.45} ${s * 0.43},${s * 0.38} ${-s * 0.43},${s * 0.38}"/>`,
  star: (s) => `<polygon points="${[...Array(10)].map((_, i) => { const r = (i % 2 ? 0.2 : 0.46) * s; const a = (Math.PI / 5) * i - Math.PI / 2; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(" ")}"/>`,
};
/** One scene as an SVG grid. `placed` objects with a null cell are listed under the grid instead (the learner never said where). */
function sceneSVG(g, objects, label) {
  const cell = 90;
  const w = g.cols * cell;
  const h = g.rows * cell;
  const shapes = objects.filter((o) => o.r !== null && o.c !== null && GAME_COLORS[o.color] && SHAPE_PATH[o.shape]).map((o) => {
    const s = (o.size === "small" ? 0.55 : 1) * cell * 0.86;
    return `<g transform="translate(${o.c * cell + cell / 2},${o.r * cell + cell / 2})" fill="${GAME_COLORS[o.color]}" stroke="#212121" stroke-width="2">${SHAPE_PATH[o.shape](s)}</g>`;
  });
  const lines = [...Array(g.cols + 1)].map((_, i) => `<line x1="${i * cell}" y1="0" x2="${i * cell}" y2="${h}"/>`).concat([...Array(g.rows + 1)].map((_, i) => `<line x1="0" y1="${i * cell}" x2="${w}" y2="${i * cell}"/>`));
  return raw(`<svg class="am-scene" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label.replace(/"/g, "&quot;")}"><rect width="${w}" height="${h}" fill="#fcfdff"/><g stroke="#d8cdbb" stroke-width="1.5">${lines.join("")}</g>${shapes.join("")}</svg>`);
}
const readBack = (I, o) => `${o.size || "big"} ${o.color || "?"} ${o.shape || "?"}`;

function barrierHTML(ctx, I, band, progress, hrefFor) {
  const scenes = sceneList(band);
  const g = BAND_GAME[band];
  const done = progress.lab.barrier.done;
  const scene = pick(scenes, ctx, done, state.barrier?.id);
  if (state.barrier?.id !== scene.id) state.barrier = { id: scene.id, text: "", result: null, parsed: [] };
  const b = state.barrier;
  const tier = progress.tier;
  const words = [...Object.keys(GAME_COLORS), "circle", "square", "triangle", "star"];
  const posWords = g.attrs.includes("position") ? ["top", "bottom", "left", "right", "middle"] : g.cols > 1 ? ["left", "right"] : [];
  const sizeWords = g.attrs.includes("size") ? ["big", "small"] : [];
  const sceneLabel = I.S(`Target picture with ${scene.objects.length} shapes`, `Imagen objetivo con ${scene.objects.length} formas`);
  const r = b.result;
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Describe-to-Draw", "Describe y dibuja")}
    <h1 tabindex="-1">${I.T("Describe-to-Draw", "Describe y dibuja")}</h1>
    <p>${I.T("A robot artist cannot see the picture on the left. Describe it in English. The robot draws what it understands on the right. Fix your words until the pictures match.", "Un robot artista no puede ver la imagen de la izquierda. Descríbela en inglés. El robot dibuja a la derecha lo que entiende. Mejora tus palabras hasta que las imágenes coincidan.")}</p>
    ${stepNav(I, band, hrefFor, "barrier", scenes, scene, done)}
    <div class="am-barrier">
      <figure><figcaption>${I.T("The picture to describe", "La imagen para describir")}</figcaption>${sceneSVG(g, scene.objects, sceneLabel)}</figure>
      <figure><figcaption>${I.T("What the robot drew", "Lo que dibujó el robot")}</figcaption>${sceneSVG(g, b.parsed, I.S(`Robot drawing with ${b.parsed.filter((o) => o.r !== null && o.c !== null).length} shapes`, `Dibujo del robot con ${b.parsed.filter((o) => o.r !== null && o.c !== null).length} formas`))}</figure>
    </div>
    <label for="gbText"><strong>${I.T("Your description", "Tu descripción")}</strong></label>
    ${tier >= 2 ? html`<p class="am-frame-line" lang="en">${I.TARGET(g.attrs.includes("position") ? "The ___ ___ is at the ___. There is also a ___." : "On the left there is a ___ ___. On the right there is a ___ ___.", g.attrs.includes("position") ? "El ___ ___ está en la ___. También hay un ___." : "A la izquierda hay un ___ ___. A la derecha hay un ___ ___.")}</p>` : ""}
    <textarea id="gbText" data-gb-text rows="3" maxlength="300" lang="en" spellcheck="true">${b.text}</textarea>
    <div class="am-chips" role="group" aria-label="${I.S("Word bank", "Banco de palabras")}">
      ${[...words, ...sizeWords, ...posWords].map((w) => html`<button type="button" class="am-chip" data-gb-insert="${w}">${w}</button>`)}
    </div>
    ${tier === 3 ? html`<p class="am-fine" lang="es">${es("Colores: red = rojo, blue = azul, yellow = amarillo, green = verde, orange = naranja, black = negro. Formas: circle = círculo, square = cuadrado, triangle = triángulo, star = estrella.")}</p>` : ""}
    <button type="button" class="btn btn-primary" data-gb-draw>${I.T("Robot, draw it", "Robot, dibújalo")}</button>
    <div class="am-feedback ${r?.perfect ? "is-ok" : ""}" role="status" aria-live="polite">
      ${r ? html`<p>${r.perfect ? I.T("Perfect match! The robot drew your picture exactly.", "¡Coincide! El robot dibujó tu imagen exactamente.") : I.T(`The robot found ${r.found} of ${r.total} shapes.`, `El robot encontró ${r.found} de ${r.total} formas.`)}</p>
        <p class="am-fine">${I.T("The robot heard:", "El robot entendió:")} ${b.parsed.length ? b.parsed.map((o) => readBack(I, o)).join("; ") : I.T("nothing yet. Name a color and a shape.", "nada todavía. Nombra un color y una forma.")}</p>
        <ul>${r.results.filter((x) => !x.found || x.hints.length).map((x, i) => html`<li>${x.found ? I.T(`Check the ${x.hints.join(" and ")} of one shape.`, `Revisa ${x.hints.map((h) => (h === "size" ? "el tamaño" : "la posición")).join(" y ")} de una forma.`) : I.T(`A shape is missing. Look again at shape ${i + 1}.`, `Falta una forma. Mira otra vez la forma ${i + 1}.`)}</li>`)}</ul>` : ""}
    </div>
  </div>`;
}

// ── Remix Studio ─────────────────────────────────────────────────────────────────────────────────────────────────
function remixHTML(ctx, I, band, progress, hrefFor) {
  const arts = BAND_ARTS(band);
  const done = Object.entries(progress.lab.remix).filter(([, r]) => r.wrote).map(([id]) => id);
  const art = pick(arts, ctx, done, state.remix?.id);
  const saved = progress.lab.remix[art.id];
  if (state.remix?.id !== art.id) state.remix = { id: art.id, sliders: saved ? Object.fromEntries(REMIX_KEYS.map((k) => [k, saved[k]])) : neutralRemix(), text: saved?.text || "", wipe: 50 };
  const m = state.remix;
  const label = I.S(art.alt.en, art.alt.es);
  const tier = progress.tier;
  return html`<div class="am am-game">
    ${crumbs(I, band, hrefFor, "Remix Studio", "Estudio de remix")}
    <h1 tabindex="-1">${I.T("Remix Studio", "Estudio de remix")}</h1>
    <p>${I.T("Change the artwork with the sliders. Slide the wipe to compare before and after. Then explain what changed and why.", "Cambia la obra con los controles. Desliza la cortina para comparar antes y después. Luego explica qué cambió y por qué.")}</p>
    ${stepNav(I, band, hrefFor, "remix", arts, art, done)}
    <div class="am-remix-stage" data-gr-stage>
      <div class="am-remix-base">${raw(artSVG(art.id, { label }))}</div>
      <div class="am-remix-after" data-gr-after style="clip-path:inset(0 ${100 - m.wipe}% 0 0);filter:url(#amRemixF)">${raw(artSVG(art.id))}</div>
      <span class="am-remix-tag am-tag-after">${I.T("After", "Después")}</span><span class="am-remix-tag am-tag-before">${I.T("Before", "Antes")}</span>
    </div>
    <div data-gr-defs>${raw(remixFilterSVG("amRemixF", m.sliders))}</div>
    <div class="am-sliders">
      <label class="am-slider">${I.T("Before ↔ After wipe", "Cortina antes ↔ después")}<input type="range" min="0" max="100" value="${m.wipe}" data-gr-wipe /></label>
      ${REMIX_KEYS.map((k) => html`<label class="am-slider">${I.T(`${REMIX[k].en[0]} ↔ ${REMIX[k].en[1]}`, `${REMIX[k].es[0]} ↔ ${REMIX[k].es[1]}`)}<input type="range" min="-100" max="100" step="5" value="${m.sliders[k]}" data-gr-slider="${k}" /></label>`)}
      <button type="button" class="ghost small" data-gr-reset>${I.T("Reset sliders", "Reiniciar controles")}</button>
    </div>
    <label for="grText"><strong>${I.T("What changed, and why does it matter?", "¿Qué cambió y por qué importa?")}</strong></label>
    ${tier >= 2 ? html`<p class="am-frame-line" lang="en">${I.TARGET("It looks ___er because I moved the ___ slider.", "Se ve más ___ porque moví el control de ___.")}</p>` : ""}
    ${tier === 3 ? html`<p class="am-fine">${I.T("Words: warmer / cooler, brighter / darker, softer / sharper, more colorful / grayer.", "Palabras: warmer / cooler (más cálida / más fría), brighter / darker (más brillante / más oscura), softer / sharper (más suave / más nítida), more colorful / grayer (más colorida / más gris).")}</p>` : ""}
    <textarea id="grText" data-gr-text rows="3" maxlength="400" lang="en" spellcheck="true">${m.text}</textarea>
    <button type="button" class="btn btn-primary" data-gr-check>${I.T("Check my note", "Revisar mi nota")}</button>
    <p class="am-feedback ${flash?.remixOk ? "is-ok" : ""}" role="status" aria-live="polite">${flash?.remix || ""}</p>
  </div>`;
}

export function renderGame(ctx, I, band, progress, hrefFor) {
  if (ctx.route.id === "mystery") return mysteryHTML(ctx, I, band, progress, hrefFor);
  if (ctx.route.id === "barrier") return barrierHTML(ctx, I, band, progress, hrefFor);
  return remixHTML(ctx, I, band, progress, hrefFor);
}

// ── events ───────────────────────────────────────────────────────────────────────────────────────────────────────
export function mountGame(host, ctx, band, h) {
  const I = { T: (en, esText) => (ctx.prefs?.lang === "es" ? esText : en) };
  const route = ctx.route.id;
  const keep = (key, text) => { flash = { ...(flash || {}), [key]: text }; };
  host.addEventListener("click", (event) => {
    const t = event.target;
    const edit = (patch) => { const p = h.load(band); h.save(band, patch(p)); };
    if (route === "mystery") {
      const m = state.mystery;
      const clues = mysteryClues(band, m.id);
      if (t.closest("[data-gm-clue]")) { m.seen = Math.min(clues.length, m.seen + 1); flash = null; return ctx.rerender(); }
      const guess = t.closest("[data-gm-guess]");
      if (guess) {
        const id = guess.dataset.gmGuess;
        const p = h.load(band);
        if (id === m.id) { m.guess = id; keep("mystery", I.T(`Yes! You used ${m.seen} of ${clues.length} clues. Now say why.`, `¡Sí! Usaste ${m.seen} de ${clues.length} pistas. Ahora explica por qué.`)); }
        else { m.wrong.push(id); keep("mystery", I.T("Not this one. Read the clues again or ask for another.", "Esta no es. Vuelve a leer las pistas o pide otra.")); }
        h.save(band, { ...p, lab: { ...p.lab, mystery: { ...p.lab.mystery, tries: p.lab.mystery.tries + 1 } } });
        return ctx.rerender();
      }
      if (t.closest("[data-gm-reason-check]")) {
        const text = host.querySelector("[data-gm-reason]").value;
        const r = checkReason(band, m.id, m.seen, text);
        if (!r.ok) { keep("mystery", I.T("Use a word from a clue in your reason, like “" + (mysteryClues(band, m.id)[0].en.split(" ").slice(-1)[0].replace(/\W/g, "") || "color") + "”.", "Usa una palabra de una pista en tu razón.")); return ctx.rerender(); }
        const p = h.load(band);
        const gain = mysteryPoints(m.seen, clues.length);
        if (!p.lab.mystery.solved.includes(m.id)) h.save(band, quest(band, { ...p, lab: { ...p.lab, mystery: { ...p.lab.mystery, solved: [...p.lab.mystery.solved, m.id], points: Math.min(999, p.lab.mystery.points + gain) } } }, "mystery"));
        keep("mystery", I.T(`Saved. You earned ${gain} points.`, `Guardado. Ganaste ${gain} puntos.`));
        return ctx.rerender();
      }
    }
    if (route === "barrier") {
      const b = state.barrier;
      const chip = t.closest("[data-gb-insert]");
      if (chip) {
        const box = host.querySelector("[data-gb-text]");
        box.value = `${box.value}${box.value && !/[\s,]$/.test(box.value) ? " " : ""}${chip.dataset.gbInsert} `.slice(0, 300);
        b.text = box.value;
        return box.focus();
      }
      if (t.closest("[data-gb-draw]")) {
        b.text = host.querySelector("[data-gb-text]").value;
        b.parsed = parseDescription(band, b.text);
        const scene = sceneList(band).find((s) => s.id === b.id);
        b.result = scoreScene(band, scene, b.parsed);
        const p = h.load(band);
        const next = { ...p, lab: { ...p.lab, barrier: { done: b.result.perfect && !p.lab.barrier.done.includes(b.id) ? [...p.lab.barrier.done, b.id] : p.lab.barrier.done, tries: p.lab.barrier.tries + 1 } } };
        h.save(band, b.result.perfect ? quest(band, next, "barrier") : next);
        return ctx.rerender();
      }
    }
    if (route === "remix") {
      const m = state.remix;
      if (t.closest("[data-gr-reset]")) { m.sliders = neutralRemix(); return ctx.rerender(); }
      if (t.closest("[data-gr-check]")) {
        m.text = host.querySelector("[data-gr-text]").value;
        const r = reviewRemix(band, m.sliders, m.text);
        const tip = { change: I.T("Move a slider first.", "Primero mueve un control."), name: I.T("Name what changed, like “warmer” or “softer”.", "Nombra lo que cambió, como «warmer» o «softer»."), reason: I.T("Add a reason with “because”.", "Agrega una razón con «because»."), words: I.T(`Write a little more (${r.words} words so far).`, `Escribe un poco más (${r.words} palabras por ahora).`) };
        flash = { remixOk: r.ok, remix: r.ok ? I.T("Saved. Your note says what changed and why.", "Guardado. Tu nota dice qué cambió y por qué.") : r.missing.map((x) => tip[x]).join(" ") };
        edit((p) => {
          const next = { ...p, lab: { ...p.lab, remix: { ...p.lab.remix, [m.id]: { ...m.sliders, text: m.text.slice(0, 1200), wrote: r.ok || Boolean(p.lab.remix[m.id]?.wrote) } } } };
          return r.ok ? quest(band, next, "remix") : next;
        });
        return ctx.rerender();
      }
    }
  });
  if (route === "remix") {
    host.addEventListener("input", (event) => {
      const m = state.remix;
      const slider = event.target.closest("[data-gr-slider]");
      if (slider) {
        m.sliders[slider.dataset.grSlider] = Number(slider.value);
        host.querySelector("[data-gr-defs]").innerHTML = remixFilterSVG("amRemixF", m.sliders);
      }
      if (event.target.closest("[data-gr-wipe]")) {
        m.wipe = Number(event.target.value);
        host.querySelector("[data-gr-after]").style.clipPath = `inset(0 ${100 - m.wipe}% 0 0)`;
      }
      if (event.target.closest("[data-gr-text]")) m.text = event.target.value;
    });
  }
  if (route === "barrier") host.addEventListener("input", (event) => { if (event.target.closest("[data-gb-text]")) state.barrier.text = event.target.value; });
}
export function unmountGame() {
  state = { mystery: null, barrier: null, remix: null };
  flash = null;
}

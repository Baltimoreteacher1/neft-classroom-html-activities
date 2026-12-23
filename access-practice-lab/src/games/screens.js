// The shell every game shares: frame (header, support switch, rules), start screen, transfer task and the
// completion screen. One obvious next action on each.
import { bandLabel, bandLabelEs, isEarlyBand } from "../bands.js";
import { BASE, html, icon } from "../util.js";
import { SUP } from "./engine.js";
import { guideHTML, missionMapHTML } from "./mission-guide.js";
import { mascot, scene } from "./art.js";
import { ACHIEVEMENTS, GAME, SKILLS } from "./registry.js";
import { summarizeRounds } from "./state.js";
import { FSM_STATES, toFSMState } from "../game-core/GameFSM.js";
import { SoundEngine } from "../game-core/SoundEngine.js";
import { getWeakSpots, loadProgression, sessionAccuracy } from "../game-core/ProgressionStore.js";
import { hudHTML } from "../lab/hud.js";

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
const canRecord = () => typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder === "function";

/** Content text is a string (English practice text) or { en, es } (chrome that follows the language mode). */
export const tx = (I, x) => (x && typeof x === "object" && "en" in x ? I.T(x.en, x.es) : x ?? "");
export const txS = (I, x) => (x && typeof x === "object" && "en" in x ? I.S(x.en, x.es) : x ?? "");
const pair = (I, p) => I.T(p[0], p[1]);
const bandName = (I, b) => I.T(bandLabel(b), bandLabelEs(b));
export const KLU_ES = { Narrate: "Narrar", Inform: "Informar", Explain: "Explicar", Argue: "Argumentar" };
export const SKILL_ES = { Listening: "Escuchar", Reading: "Leer", Speaking: "Hablar", Writing: "Escribir", Integrated: "Destrezas combinadas" };

export const chips = (g, I, band) => html`<ul class="gs-chips" aria-label="${I.S("About this game", "Sobre este juego")}">
  <li class="gs-chip is-skill">${icon(g.skill === "Integrated" ? "growth" : g.skill.toLowerCase())}${I.T(g.skill === "Integrated" ? "All four skills" : g.skill, g.skill === "Integrated" ? "Las cuatro destrezas" : SKILL_ES[g.skill])}</li>
  <li class="gs-chip">${I.T("Key Language Use:", "Uso clave del lenguaje:")} ${g.klu.map((k) => I.T(k, KLU_ES[k])).reduce((a, b) => [a, ", ", b])}</li>
  <li class="gs-chip">${bandName(I, band)}</li>
  <li class="gs-chip">${icon("clock")}${I.T(`about ${g.minutes} min`, `unos ${g.minutes} min`)}</li>
</ul>`;

// A game may name its three support levels itself (registry `levels`, e.g. Starter / Core / Stretch); the keys A, B, C
// and what each one turns on stay the same.
export const supName = (g, k) => g?.levels?.[k]?.name || (SUP[k] || SUP.A).name;
export const supBlurb = (g, k) => g?.levels?.[k]?.blurb || (SUP[k] || SUP.A).blurb;

export function supportSwitch(I, current, { name = "support", inline = false, g = null } = {}) {
  return html`<div class="gs-support${inline ? " is-inline" : ""}" role="group" aria-label="${g?.levels ? I.S("Help level", "Nivel de ayuda") : I.S("Support mode", "Modo de apoyo")}">
    ${["A", "B", "C"].map((k) => html`<button type="button" class="gs-sup-btn" data-g-${name}="${k}" aria-pressed="${k === current}" title="${I.S(supBlurb(g, k)[0], supBlurb(g, k)[1])}"><strong>${pair(I, supName(g, k))}</strong>${inline ? "" : html`<span>${pair(I, supBlurb(g, k))}</span>`}</button>`)}
  </div>`;
}

export function rulesHTML(content, band, I) {
  const rules = content.rules?.[band] || [];
  if (!rules.length) return "";
  return html`<details class="gs-rules"><summary>${icon("help")}${I.T("How to play", "Cómo se juega")}</summary><ol>${rules.map((r) => html`<li>${tx(I, r)}</li>`)}</ol></details>`;
}

/** Minimal Enterprise HUD: Score/XP, Streak (with Streak Shield indicator), Accuracy %, Round Progress, Audio Mute, Zen/Pause, and Theme toggle. */
export function enterpriseHudHTML({ g, I, band, session, progress, fsmState, paused = false }) {
  const prog = loadProgression();
  const muted = SoundEngine.isMuted();
  const acc = sessionAccuracy(session?.rounds || [], prog);
  const weakCount = getWeakSpots(g.id, band).length;
  const themeLabel =
    prog.theme === "projector" ? I.T("Projector", "Proyector") : I.T("Light", "Claro");
  return html`<div class="gs-hud" role="region" aria-label="${I.S("Game Practice HUD", "Panel de práctica del juego")}">
    <div class="gs-hud-metrics">
      <span class="gs-hud-pill" title="${I.S("Practice XP (not a score)", "XP de práctica (no es calificación)")}">
        ${icon("sparkle")}<strong>${prog.totalXp} XP</strong>
      </span>
      <span class="gs-hud-pill ${prog.streak >= 3 ? "is-combo" : ""}" title="${I.S("First-try streak", "Racha al primer intento")}">
        ${icon("star")}<strong>${I.T("Streak", "Racha")}: ${prog.streak}</strong>
        <span class="gs-shield ${prog.streakShield ? "is-active" : "is-used"}" aria-label="${prog.streakShield ? I.S("Streak Shield active", "Escudo de racha activo") : I.S("Streak Shield recharging", "Escudo recargando")}">
          🛡️ ${prog.streakShield ? I.T("Shield Ready", "Escudo listo") : I.T("Recharging", "Recargando")}
        </span>
      </span>
      <span class="gs-hud-pill" title="${I.S("First-try accuracy in this session", "Precisión al primer intento en esta sesión")}">
        ${icon("check")}<strong>${I.T("Accuracy", "Precisión")}: ${acc}%</strong>
      </span>
      <span class="gs-hud-pill" title="${I.S("Round progress", "Progreso de la ronda")}">
        <strong>${I.T("Progress", "Progreso")}: ${progress.done}/${progress.total}</strong>
      </span>
      ${fsmState === FSM_STATES.REPLAY_WEAK_SPOTS ? html`<span class="gs-hud-pill is-replay">${icon("replay")}<strong>${I.T("Weak-Spot Focus", "Enfoque en puntos débiles")} (${weakCount})</strong></span>` : ""}
    </div>
    <div class="gs-hud-controls" role="group" aria-label="${I.S("Game controls", "Controles del juego")}">
      <button type="button" class="gs-hud-btn" data-g-mute aria-pressed="${String(muted)}" aria-label="${muted ? I.S("Muted: unmute game audio", "Silenciado: activar sonidos del juego") : I.S("Sound: mute game audio", "Sonido: silenciar sonidos del juego")}">
        ${icon(muted ? "mute" : "volume")}<span>${muted ? I.T("Muted", "Silenciado") : I.T("Sound", "Sonido")}</span>
      </button>
      <button type="button" class="gs-hud-btn" data-g-zen aria-pressed="${String(prog.zenMode)}" title="${I.S("Zen Mode: calm, untimed focus", "Modo Zen: enfoque tranquilo sin presión")}">
        <span>🧘 ${prog.zenMode ? I.T("Zen On", "Zen activo") : I.T("Zen Off", "Zen inactivo")}</span>
      </button>
      <button type="button" class="gs-hud-btn" data-g-pause aria-pressed="${String(paused)}">
        <span>${paused ? I.T("▶ Resume", "▶ Continuar") : I.T("⏸ Pause", "⏸ Pausa")}</span>
      </button>
      <button type="button" class="gs-hud-btn" data-g-theme title="${I.S("Switch Light / Dark / Teacher Projector Mode", "Cambiar modo Claro / Oscuro / Proyector docente")}">
        <span>🎨 ${themeLabel}</span>
      </button>
    </div>
  </div>`;
}

/** The frame around a playing game. */
export function frameHTML({ g, I, band, session, content, stage, progress, fsmState, paused = false, back = null }) {
  const ob = g.obj[band];
  const canonicalState = fsmState || toFSMState(session.phase, { isWeakSpotReplay: Boolean(session.weakSpotReplay) });
  return html`<div class="gs gs-${g.id} gs-band-${band}" data-game="${g.id}" data-support="${session.support}" data-phase="${session.phase}" data-fsm-state="${canonicalState}">
    <header class="gs-top">
      <nav class="crumbs" aria-label="${I.S("Breadcrumb", "Ruta de navegación")}"><ol><li><a href="${BASE}/?grades=${band}">${I.S("Home", "Inicio")}</a></li>${back ? html`<li><a href="${back.href}">${back.label}</a></li>` : html`<li><a href="${BASE}/games?grades=${band}">${I.T("Language Game Studio", "Estudio de juegos de lenguaje")}</a></li>`}<li><span aria-current="page">${pair(I, g.title)}</span></li></ol></nav>
      <div class="gs-top-right">
        <span class="gs-progress-t" aria-hidden="true">${progress.done}/${progress.total}</span>
        <span class="gs-progress-label">${I.T(`${progress.done} of ${progress.total} challenges complete`, `${progress.done} de ${progress.total} retos completados`)}</span>
      </div>
    </header>
    ${enterpriseHudHTML({ g, I, band, session, progress, fsmState: canonicalState, paused })}
    ${hudHTML({ I, g, band, session, canSpeak: canSpeak(), canRecord: canRecord() })}
    ${missionMapHTML(I, progress, g)}
    <section class="gs-brief" aria-label="${I.S("Language goal", "Meta de lenguaje")}">
      <div class="mission-portrait" aria-hidden="true">${scene(g.art, band)}</div>
      <p class="gs-goal"><strong>${I.T("Language goal:", "Meta de lenguaje:")}</strong> ${pair(I, ob)}</p>
      ${rulesHTML(content, band, I)}
      ${!paused ? guideHTML(I, { skill: g.skill, game: g.id, open: session.strategyAt === progress.done, choice: session.strategyChoice?.at === progress.done ? session.strategyChoice.index : null }) : ""}
    </section>
    ${
      paused
        ? html`<section class="gs-stage gs-paused-stage" aria-label="${I.S("Game paused", "Juego en pausa")}">
            <div class="gs-pause-card panel">
              <h2>${I.T("Paused · Take a Breath", "En pausa · Toma un respiro")}</h2>
              <p>${I.T("Your progress is safely saved on this device. Press Resume whenever you are ready.", "Tu progreso está guardado en este dispositivo. Presiona Continuar cuando estés listo.")}</p>
              <button type="button" class="btn btn-primary btn-big" data-g-pause>${icon("play")}${I.T("Resume game", "Continuar el juego")}</button>
            </div>
          </section>`
        : html`<section class="gs-stage" aria-label="${I.S(g.title[0], g.title[1])}">${stage}</section>`
    }
    <p class="gs-note fine">${I.T("Support modes are a classroom choice, not a WIDA level. Game results show practice, not an ACCESS score.", "Los modos de apoyo son una opción del aula, no un nivel de WIDA. Los resultados del juego muestran práctica, no una puntuación ACCESS.")}</p>
  </div>`;
}

export function startHTML({ g, I, band, content, session, saved, len }) {
  const resumeable = saved && ["play", "transfer"].includes(saved.phase);
  const weakSpots = getWeakSpots(g.id, band);
  const activeSup = SUP[session.support] || SUP.A;
  return html`<div class="gs gs-${g.id} gs-band-${band} gs-start-wrap" data-game="${g.id}" data-phase="start" data-fsm-state="${FSM_STATES.BRIEFING}">
    <nav class="crumbs" aria-label="${I.S("Breadcrumb", "Ruta de navegación")}"><ol><li><a href="${BASE}/?grades=${band}">${I.S("Home", "Inicio")}</a></li><li><a href="${BASE}/games?grades=${band}">${I.T("Language Game Studio", "Estudio de juegos de lenguaje")}</a></li><li><span aria-current="page">${pair(I, g.title)}</span></li></ol></nav>
    <section class="gs-start">
      <div class="gs-start-art">${scene(g.art, band)}<div class="gs-start-guide">${mascot(band === "6-8" ? "juno" : "pip", band, "hi", 96)}</div></div>
      <div class="gs-start-copy">
        <h1 tabindex="-1">${pair(I, g.title)}</h1>
        <p class="gs-goal"><strong>${I.T("Language goal:", "Meta de lenguaje:")}</strong> ${pair(I, g.obj[band])}</p>
        <div class="gs-start-opts">
          <fieldset class="gs-choose gs-choose-compact"><legend>${I.T("Support", "Apoyo")}</legend>${supportSwitch(I, session.support, { name: "pick", inline: true, g })}<p class="gs-sup-hint fine">${pair(I, supBlurb(g, activeSup.key))}</p></fieldset>
          <fieldset class="gs-choose gs-choose-compact gs-len"><legend>${I.T("Length", "Duración")}</legend>
            <div class="gs-len-row is-inline" role="group">
              <button type="button" class="gs-len-btn" data-g-len="quick" aria-pressed="${len === "quick"}"><strong>${I.T("Quick", "Rápido")}</strong><span>${I.T("5 min", "5 min")}</span></button>
              <button type="button" class="gs-len-btn" data-g-len="full" aria-pressed="${len === "full"}"><strong>${I.T("Full", "Completo")}</strong><span>${I.T(`${g.minutes} min`, `${g.minutes} min`)}</span></button>
            </div>
          </fieldset>
        </div>
        <div class="gs-actions gs-actions-start">
          <button type="button" class="btn btn-primary btn-big" data-g-start>${icon("play")}${I.T("Start the game", "Empezar el juego")}</button>
          ${resumeable ? html`<button type="button" class="btn btn-big" data-g-resume>${icon("replay")}${I.T("Continue where I left off", "Continuar donde lo dejé")}</button>` : ""}
          ${weakSpots.length ? html`<button type="button" class="btn btn-big gs-weak-btn" data-g-weak-replay>${icon("sparkle")}${I.T(`Replay Weak Spots (${weakSpots.length})`, `Repasar puntos débiles (${weakSpots.length})`)}</button>` : ""}
        </div>
        <p class="fine gs-start-reassure">${I.T("There is no timer. Your progress saves on this device.", "No hay temporizador. Tu progreso se guarda en este dispositivo.")}</p>
        ${isEarlyBand(band) ? "" : html`<p class="lead gs-start-tag">${pair(I, g.tag)}</p>`}
        ${chips(g, I, band)}
        ${rulesHTML({ rules: content.rules }, band, I)}
      </div>
    </section>
  </div>`;
}

export function transferHTML({ g, I, band, session, spec }) {
  const t = session.transfer;
  const words = t.text.trim().split(/\s+/).filter(Boolean).length;
  const independent = session.support === "C";
  return html`<div class="gs gs-${g.id} gs-band-${band}" data-game="${g.id}" data-phase="transfer" data-fsm-state="${FSM_STATES.ROUND_SUMMARY}">
    <section class="gs-transfer panel">
      <p class="gm-kicker">${icon(spec.mode === "speak" ? "speaking" : "writing")}${I.T("Now use it on your own", "Ahora úsalo por tu cuenta")}</p>
      <h1 tabindex="-1">${spec.mode === "speak" ? I.T("Say it without the game", "Dilo sin el juego") : I.T("Write it without the game", "Escríbelo sin el juego")}</h1>
      <p class="lead">${tx(I, spec.prompt)}</p>
      ${!independent && spec.frame ? html`<p class="gs-frame"><span class="gs-frame-l">${I.T("Sentence frame", "Estructura de oración")}</span> ${spec.frame}</p>` : ""}
      <label class="gs-label" for="gs-transfer-text">${spec.mode === "speak" ? I.T("Notes for what I will say (optional)", "Notas de lo que voy a decir (opcional)") : I.T("My writing", "Mi escritura")}</label>
      <textarea id="gs-transfer-text" class="gs-textarea" rows="5" data-g-transfer-text spellcheck="true" placeholder="${I.S("Type here…", "Escribe aquí…")}">${t.text}</textarea>
      <p class="fine" aria-live="polite">${I.T(`${words} words`, `${words} palabras`)}</p>
      ${spec.mode === "speak" ? html`<p><a class="btn" href="${BASE}/speak?grades=${band}">${icon("speaking")}${I.T("Record in the Speaking Studio", "Grabar en el Estudio de expresión oral")}</a></p>` : ""}
      <fieldset class="gs-checks"><legend>${I.T("Check your own work", "Revisa tu propio trabajo")}</legend>
        ${spec.checks.map((c, i) => html`<label class="gs-check"><input type="checkbox" data-g-check="${i}" ${t.checks.includes(i) ? "checked" : ""} /> <span>${c}</span></label>`)}
      </fieldset>
      <p class="fine">${I.T("This is your own practice. The game does not grade it. A teacher or family member can read it with you.", "Esta es tu propia práctica. El juego no la califica. Un docente o un familiar puede leerla contigo.")}</p>
      <div class="gs-actions">
        <button type="button" class="btn btn-primary btn-big" data-g-transfer-save ${words < (spec.minWords || 1) && spec.mode === "write" ? "disabled" : ""}>${icon("check")}${I.T("Save and finish", "Guardar y terminar")}</button>
        <button type="button" class="btn" data-g-transfer-skip>${I.T("Do this later", "Hacerlo después")}</button>
      </div>
    </section>
  </div>`;
}

export function doneHTML({ g, I, band, session, awards, next, suggestion, pathNext, recommended }) {
  const s = summarizeRounds(session.rounds);
  const prog = loadProgression();
  const weakSpots = getWeakSpots(g.id, band);
  const row = (a, b) => html`<div class="gs-stat"><dt>${a}</dt><dd>${b}</dd></div>`;
  const nextBtn = pathNext
    ? html`<a class="btn btn-primary btn-big" href="${BASE}/games/${pathNext}?grades=${band}${next.pathQuery}">${icon("arrow-right")}${I.T("Next game in this path: ", "Siguiente juego del recorrido: ")}${pair(I, GAME[pathNext].title)}</a>`
    : next.pathQuery
      ? html`<a class="btn btn-primary btn-big" href="${BASE}/games?grades=${band}">${icon("check")}${I.T("Finish path and return to games", "Terminar recorrido y volver a los juegos")}</a>`
      : recommended
        ? html`<a class="btn btn-primary btn-big" href="${BASE}/games/${recommended}?grades=${band}">${icon("arrow-right")}${I.T("Try next: ", "Prueba después: ")}${pair(I, GAME[recommended].title)}</a>`
        : html`<a class="btn btn-primary btn-big" href="${BASE}/games?grades=${band}">${I.T("Choose another game", "Elegir otro juego")}</a>`;
  return html`<div class="gs gs-${g.id} gs-band-${band}" data-game="${g.id}" data-phase="done" data-fsm-state="${FSM_STATES.ROUND_SUMMARY}">
    <section class="gs-done">
      <div class="gs-done-art">${scene(g.art, band)}<div class="gs-start-guide">${mascot(band === "6-8" ? "juno" : "pip", band, "cheer", 104)}</div></div>
      <div class="gs-done-copy">
        <p class="gm-kicker">${icon("medal")}${I.T("Game finished", "Juego terminado")}</p>
        <h1 tabindex="-1">${I.T("You finished ", "Terminaste ")}${pair(I, g.title)}</h1>
        <dl class="gs-stats">
          ${row(I.T("Rounds finished", "Rondas terminadas"), s.total)}
          ${row(I.T("Right on the first try", "Bien al primer intento"), `${s.firstTry} / ${s.total}`)}
          ${row(I.T("Hints opened", "Pistas abiertas"), s.hints)}
          ${row(I.T("Fixed after feedback", "Corregidas después de los comentarios"), s.revised)}
          ${row(I.T("Support mode", "Modo de apoyo"), pair(I, supName(g, session.support)))}
          ${row(I.T("Total Practice XP", "XP de práctica total"), `${prog.totalXp} XP`)}
        </dl>
        <p class="gs-goal"><strong>${I.T("You practiced:", "Practicaste:")}</strong> ${pair(I, g.obj[band])}</p>
        ${session.rounds.some((r) => r.final !== false) ? html`<details class="gs-route-review">
          <summary>${I.T("Review your practice steps", "Revisar tus pasos de práctica")}</summary>
          <p>${I.T("Use this recap to choose what to practice next.", "Usa este resumen para elegir qué practicar después.")}</p>
          <ol>${session.rounds.filter((r) => r.final !== false).map((r, i) => html`<li>
            <span>${I.T(`Step ${i + 1}`, `Paso ${i + 1}`)}</span>
            <strong>${r.ok === false ? I.T("Reviewed the model", "Revisaste el modelo") : r.revised ? I.T("Revised your answer", "Revisaste tu respuesta") : r.hints ? I.T("Used a hint", "Usaste una pista") : I.T("Completed", "Completado")}</strong>
          </li>`)}</ol>
          <p>${session.rounds.some((r) => r.ok === false || r.revised) ? I.T("For another try, read the prompt again and name the clue that supports your choice.", "Para otro intento, lee la pregunta otra vez y nombra la pista que apoya tu elección.") : I.T("Try explaining one of your choices aloud using “because.”", "Prueba explicar una de tus elecciones en voz alta usando «porque».")}</p>
        </details>` : ""}
        ${awards.length ? html`<div class="gs-awards"><h2>${I.T("New achievements", "Nuevos logros")}</h2><ul>${awards.map((id) => { const a = ACHIEVEMENTS.find((x) => x.id === id); return html`<li>${icon(a.icon)}<span><strong>${pair(I, a.name)}</strong> ${pair(I, a.means)}</span></li>`; })}</ul></div>` : ""}
        ${session.transfer.saved ? html`<p class="fine">${icon("check")}${I.T("Your own writing was saved with this game.", "Tu escritura se guardó con este juego.")}</p>` : session.phase === "done" ? html`<p class="fine">${I.T("You can do the on-your-own task later from the Passport.", "Puedes hacer la tarea por tu cuenta después desde el Pasaporte.")}</p>` : ""}
        ${suggestion?.kind === "up" ? html`<p class="gs-suggest">${I.T("You did this with little help. When you are ready for more independence, try ", "Lo hiciste con poca ayuda. Cuando quieras más independencia, prueba el modo ")}<strong>${pair(I, supName(g, suggestion.to))}</strong>.</p>` : suggestion?.kind === "down" ? html`<p class="gs-suggest">${I.T("This was a stretch. More support is fine: try ", "Este fue un reto. Más apoyo está bien: prueba el modo ")}<strong>${pair(I, supName(g, suggestion.to))}</strong>.</p>` : ""}
        ${weakSpots.length ? html`<div class="gs-weak-callout panel"><p><strong>${icon("sparkle")}${I.T(`You have ${weakSpots.length} item${weakSpots.length === 1 ? "" : "s"} in your Weak-Spot queue.`, `Tienes ${weakSpots.length} elemento${weakSpots.length === 1 ? "" : "s"} en tu cola de puntos débiles.`)}</strong> ${I.T("Replay just the tricky ones to lock in your revision.", "Repite solo los más difíciles para afianzar tu revisión.")}</p><button type="button" class="btn btn-primary" data-g-weak-replay>${icon("replay")}${I.T("Launch Weak-Spot Replay", "Iniciar repaso de puntos débiles")}</button></div>` : ""}
        <div class="gs-actions">${nextBtn}
          ${suggestion?.kind === "up" ? html`<button type="button" class="btn" data-g-again="${suggestion.to}">${icon("sparkle")}${I.T("Try more independence", "Probar con más independencia")}</button>` : ""}
          <button type="button" class="btn" data-g-again="${session.support}">${icon("replay")}${I.T("Replay with new rounds", "Repetir con rondas nuevas")}</button>
          <a class="btn" href="${BASE}/games?grades=${band}">${I.T("All games", "Todos los juegos")}</a>
          <a class="btn" href="${BASE}/passport?grades=${band}">${icon("passport")}${I.T("My Passport", "Mi Pasaporte")}</a>
        </div>
        <p class="fine">${I.T("Game results show what you practiced and how much help you used. They are not a WIDA level or an ACCESS score.", "Los resultados del juego muestran lo que practicaste y cuánta ayuda usaste. No son un nivel de WIDA ni una puntuación ACCESS.")}</p>
      </div>
    </section>
  </div>`;
}

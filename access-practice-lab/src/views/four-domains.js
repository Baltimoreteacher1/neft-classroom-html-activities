// Four-Domain Quest (/four-domains[/<questId>[/<stage>]]): one school situation played in four connected studios,
// Listen → Speak → Read → Write. The words a student catches fill a word satchel that travels with them; the scripted
// partner reacts to the words and frames they use; pinned evidence opens the Write studio; the paragraph is published
// as a poster. Rules live in src/four-domains/model.js; this view only draws and stores (src/four-domains/store.js).
// Key Language Uses: each quest names one (Narrate, Inform, Explain, Argue). Nothing here scores a student.
// Markup lives in src/four-domains/{shared,art,studio-talk,studio-page}.js.
import { directionsCardHTML, wireHintLadders } from "../activity-kit.js";
import { crumbsHTML } from "../components.js";
import * as M from "../four-domains/model.js";
import { findQuest, questBand, questState, questsFor, resetQuest, saveQuestState } from "../four-domains/store.js";
import { speakAsCharacter, startPartnerRive } from "../future-language/partner-rive.js";
import { i18nFor } from "../i18n.js";
import { disposeMyTools, mountMyTools, toolsSlot } from "../my-tools.js";
import { canSpeak, speak } from "../speech.js";
import { characterMotionAllowed } from "../ui/character-state.js";
import { BASE, announce, ensureStylesheet, html, icon, toHtml } from "../util.js";
import { KLU_ES, STAGE_NAMES, fdHref, pathNavHTML, seedLevel, stageHeadHTML, studioName , STAGE_JOB } from "../four-domains/shared.js";
import { motif, supportBarHTML, worldHTML } from "../four-domains/art.js";
import { listenHTML, speakHTML } from "../four-domains/studio-talk.js";
import { checklistHTML, readHTML, writeHTML } from "../four-domains/studio-page.js";

// ── pages ───────────────────────────────────────────────────────────────────────
const crumbs = (I, quest, stage) =>
  crumbsHTML(
    [
      [I.S("Home", "Inicio"), `${BASE}/`],
      [I.S("Listen, Speak, Read, Write Quest", "Misión: escuchar, hablar, leer y escribir"), quest ? fdHref() : null],
      ...(quest ? [[I.S(quest.title, quest.titleEs), stage ? fdHref(quest.id) : null]] : []),
      ...(stage ? [[I.S(STAGE_NAMES[stage][2], STAGE_NAMES[stage][3]), null]] : []),
    ],
    { i18n: I },
  );

function statusLine(I, state) {
  if (state.write.published) return I.T("✓ Published", "✓ Publicado");
  if (!M.questStarted(state)) return I.T("New", "Nueva");
  const s = M.currentStage(state);
  return I.T(`Continue: ${STAGE_NAMES[s][2]}`, `Continuar: ${STAGE_NAMES[s][3]}`);
}

function hubHTML(ctx, I, band) {
  return html`${crumbs(I)}
    <header class="fd-hero" data-fd-parallax>
      <div class="fd-hero-copy">
        <p class="eyebrow">
          ${I.T(`Grades ${band.replace("-", "–")}`, `Grados ${band.replace("-", "–")}`)}
        </p>
        <h1 tabindex="-1">${I.T("Listen, Speak, Read, Write Quest", "Misión: escuchar, hablar, leer y escribir")}</h1>
        <p class="lead">
          ${I.T("One school story, four steps. Use what you hear when you speak. Use what you read when you write.", "Una historia de la escuela, cuatro pasos. Usa lo que oyes cuando hablas. Usa lo que lees cuando escribes.")}
        </p>
        <p class="fine">
          ${I.T("Your work saves on this device. Change grades with the grade switch at the top of the page.", "Tu trabajo se guarda en este dispositivo. Cambia de grado con el selector de grado arriba en la página.")}
        </p>
      </div>
      ${worldHTML(I, null)}
    </header>
    <h2 class="fd-hub-h">${I.T("Choose a quest", "Elige una misión")}</h2>
    <ul class="fd-quests">
      ${questsFor(band).map((q) => {
        const st = questState(band, q.id, seedLevel(ctx));
        return html`<li>
          <a
            class="fd-quest"
            href="${M.questStarted(st) ? fdHref(q.id, M.currentStage(st)) : fdHref(q.id)}"
          >
            <span class="fd-quest-tags"
              ><span>${I.T(q.area, q.areaEs)}</span
              ><span>${I.T(`Key use: ${q.klu}`, `Uso clave: ${KLU_ES[q.klu]}`)}</span></span
            >
            <strong class="fd-quest-title">${I.T(q.title, q.titleEs)}</strong>
            <span>${I.T(q.situation, q.situationEs)}</span>
            <span class="fd-mini" aria-hidden="true"
              >${M.STAGES.map((s) => html`<i class="fd-s-${s} ${M.stageDone(st, s) ? "is-done" : ""}">${motif(s, "small")}</i>`)}</span
            >
            <span class="fd-quest-status">${statusLine(I, st)} ${icon("arrow-right")}</span>
          </a>
        </li>`;
      })}
    </ul>`;
}

function overviewHTML(I, band, quest, state) {
  const cur = M.currentStage(state);
  return html`${crumbs(I, quest)}
    <header class="fd-hero" data-fd-parallax>
      <div class="fd-hero-copy">
        <p class="eyebrow">
          ${I.T(quest.area, quest.areaEs)} ·
          ${I.T(`Key use: ${quest.klu}`, `Uso clave: ${KLU_ES[quest.klu]}`)}
        </p>
        <h1 tabindex="-1">${I.T(quest.title, quest.titleEs)}</h1>
        <p class="lead">${I.T(quest.situation, quest.situationEs)}</p>
        <p><strong>${I.T("Goal:", "Meta:")}</strong> ${I.T(quest.goal, quest.goalEs)}</p>
        <p>
          <a class="btn btn-primary fd-go" href="${fdHref(quest.id, cur)}"
            >${M.questStarted(state) ? I.T(`Continue: ${STAGE_NAMES[cur][2]}`, `Continuar: ${STAGE_NAMES[cur][3]}`) : I.T("Start the quest", "Empezar la misión")}
            ${icon("arrow-right")}</a
          >
        </p>
      </div>
      ${worldHTML(I, state, { current: cur })}
    </header>
    <ol class="fd-studios">
      ${M.STAGES.map((s, i) => {
        const open = M.stageUnlocked(state, s);
        const done = M.stageDone(state, s);
        const inner = html`${motif(s)}<strong>${i + 1}. ${studioName(I, s)}</strong
          ><span>${I.T(...STAGE_JOB[s])}</span
          ><span class="fd-quest-status"
            >${done ? I.T("✓ Done", "✓ Hecho") : open ? I.T("Open", "Abierto") : I.T("Locked: finish the studio before", "Bloqueado: termina el estudio anterior")}</span
          >`;
        return html`<li class="fd-s-${s} ${done ? "is-done" : ""}">
          ${open ? html`<a class="fd-studio-card" href="${fdHref(quest.id, s)}">${inner}</a>` : html`<div class="fd-studio-card is-locked">${inner}</div>`}
        </li>`;
      })}
    </ol>
    ${
      M.questStarted(state)
        ? html`<details class="fd-reset">
            <summary>${I.T("Start this quest over", "Empezar esta misión de nuevo")}</summary>
            <p>
              ${I.T("This deletes your words, your pins and your paragraph for this quest on this device.", "Esto borra tus palabras, tus marcas y tu párrafo de esta misión en este dispositivo.")}
            </p>
            <button type="button" class="btn btn-secondary" data-fd-reset>
              ${I.T("Yes, start over", "Sí, empezar de nuevo")}
            </button>
          </details>`
        : ""
    }`;
}

function stationHTML(ctx, I, band, quest, state, stage) {
  if (!M.stageUnlocked(state, stage)) {
    const cur = M.currentStage(state);
    return html`${crumbs(I, quest, stage)}${stageHeadHTML(I, quest, stage)}${pathNavHTML(I, quest, state, stage)}
      <section class="fd-panel">
        <p>
          ${I.T(`Finish the ${STAGE_NAMES[cur][2]} first. Then this one opens. You will use your words and evidence here.`, `Primero termina el ${STAGE_NAMES[cur][3]}. Luego se abre este. Aquí usarás tus palabras y tu evidencia.`)}
        </p>
        <p>
          <a class="btn btn-primary" href="${fdHref(quest.id, cur)}"
            >${I.T(`Go to the ${STAGE_NAMES[cur][2]}`, `Ir al ${STAGE_NAMES[cur][3]}`)}</a
          >
        </p>
      </section>`;
  }
  const body = { listen: listenHTML, speak: speakHTML, read: readHTML, write: writeHTML }[stage];
  return html`${crumbs(I, quest, stage)}
    <article class="fd-station fd-s-${stage}" data-fd-quest="${quest.id}" data-fd-stage="${stage}">
      ${stageHeadHTML(I, quest, stage)}${pathNavHTML(I, quest, state, stage)}
      ${state.write.published && stage === "write" ? "" : directionsCardHTML(I, { learning: I.S(quest.goal, quest.goalEs), doThis: I.S(...STAGE_JOB[stage]), id: `fd-dir-${stage}` })}
      ${supportBarHTML(I, state)}
      ${stage === "listen" || stage === "read" ? toolsSlot() : ""}
      ${stage === "listen" ? body(ctx, I, quest, state) : body(I, quest, state)}
    </article>`;
}

export async function render(ctx) {
  await ensureStylesheet("four-domains.css");
  const I = i18nFor(ctx);
  const band = questBand(ctx.band);
  if (!band)
    return {
      title: I.S("Listen, Speak, Read, Write Quest", "Misión: escuchar, hablar, leer y escribir"),
      html: html`<section class="panel fd-panel">
        <h1 tabindex="-1">
          ${I.T("This quest is for grades 3–8", "Esta misión es para los grados 3–8")}
        </h1>
        <p>
          ${I.T("This quest is for older students. Your grade has its own games and stories.", "Esta misión es para estudiantes mayores. Tu grado tiene sus propios juegos y cuentos.")}
        </p>
        <p>
          <a class="btn btn-primary" href="${BASE}/"
            >${I.T("Go to my home page", "Ir a mi página de inicio")}</a
          >
        </p>
      </section>`,
    };
  const quest = ctx.route.id ? findQuest(band, ctx.route.id) : null;
  if (ctx.route.id && !quest)
    return {
      title: I.S("Quest not found", "Misión no encontrada"),
      html: html`<section class="panel fd-panel">
        <h1 tabindex="-1">
          ${I.T("That quest is not in this grade band.", "Esa misión no está en este grupo de grados.")}
        </h1>
        <p>
          <a class="btn btn-primary" href="${fdHref()}"
            >${I.T("See the quests", "Ver las misiones")}</a
          >
        </p>
      </section>`,
    };
  if (!quest)
    return {
      title: I.S("Listen, Speak, Read, Write Quest", "Misión: escuchar, hablar, leer y escribir"),
      html: hubHTML(ctx, I, band),
    };
  const state = questState(band, quest.id, seedLevel(ctx));
  const stage = M.STAGES.includes(ctx.route.stage) ? ctx.route.stage : "";
  if (!stage)
    return { title: I.S(quest.title, quest.titleEs), html: overviewHTML(I, band, quest, state) };
  return {
    title: I.S(
      `${STAGE_NAMES[stage][2]}: ${quest.title}`,
      `${STAGE_NAMES[stage][3]}: ${quest.titleEs}`,
    ),
    html: stationHTML(ctx, I, band, quest, state, stage),
  };
}

// ── events (the view stores; model.js decides) ───────────────────────────────────
function current(ctx) {
  const band = questBand(ctx.band);
  const quest = band && ctx.route.id ? findQuest(band, ctx.route.id) : null;
  if (!quest) return null;
  return { band, quest, stage: ctx.route.stage, state: questState(band, quest.id, seedLevel(ctx)) };
}
async function redraw(ctx, sel) {
  await ctx.rerender();
  if (sel) document.querySelector(sel)?.focus({ preventScroll: false });
}
function supportNote(I, before, after) {
  if (before === after.support.level) return;
  const tier = M.TIER_LABELS[M.tierOf(after.support)];
  announce(
    after.support.level < before
      ? I.S(
          `Supports stepped back: ${tier[0]}. Bring them back any time.`,
          `Los apoyos se retiraron: ${tier[1]}. Puedes recuperarlos cuando quieras.`,
        )
      : I.S(`Supports are back: ${tier[0]}.`, `Los apoyos volvieron: ${tier[1]}.`),
    { toast: false },
  );
}

let lastCtx = null;
export function onListen(key) {
  if (!key.startsWith("fd-") || !lastCtx) return;
  document.querySelector("[data-fd-scene]")?.classList.add("is-playing");
  const cur = current(lastCtx);
  if (!cur) return;
  cur.state.listen.played += 1;
  saveQuestState(cur.band, cur.quest.id, cur.state);
}
export function onRecorded(key, ctx) {
  const cur = current(ctx);
  const n = Number(String(key).split("-t").pop());
  if (!cur || !Number.isInteger(n)) return;
  cur.state.speak.turns[n] = { ...(cur.state.speak.turns[n] || {}), recorded: true };
  saveQuestState(cur.band, cur.quest.id, cur.state);
}

function turnBox() {
  return document.querySelector("[data-fd-turn-text]");
}
async function setTurnText(ctx, cur, n, value) {
  const t = cur.state.speak.turns[n] || {};
  cur.state.speak.turns[n] = { ...t, text: value };
  saveQuestState(cur.band, cur.quest.id, cur.state);
  await redraw(ctx, "[data-fd-turn-text]");
  const box = turnBox();
  const at = value.indexOf("___");
  if (box) box.setSelectionRange(at >= 0 ? at : value.length, at >= 0 ? at + 3 : value.length);
}

export async function onClick(e, ctx) {
  lastCtx = ctx;
  const t = e.target;
  const cur = current(ctx);
  if (!cur) return false;
  const { band, quest } = cur;
  let { state } = cur;
  const I = i18nFor(ctx);
  const before = state.support.level;
  const save = (s) => {
    supportNote(I, before, s);
    saveQuestState(band, quest.id, s);
  };
  const hit = (sel) => t.closest(sel);
  let el;
  if ((el = hit("[data-fd-support]"))) {
    state =
      el.dataset.fdSupport === "restore"
        ? M.restoreQuestSupport(state)
        : M.lowerQuestSupport(state);
    save(state);
    await redraw(ctx, `[data-fd-support="${el.dataset.fdSupport}"], [data-fd-support="restore"]`);
    return true;
  }
  if (hit("[data-fd-transcript]")) {
    state.listen.transcript = !state.listen.transcript;
    save(state);
    await redraw(ctx, "[data-fd-transcript]");
    return true;
  }
  if ((el = hit("[data-fd-pick]"))) {
    const r = M.answerListen(quest, state, el.dataset.fdPick);
    save(r.state);
    announce(
      r.ok
        ? I.S("Right. Now catch the key words.", "Correcto. Ahora atrapa las palabras clave.")
        : I.S(...(r.option?.feedback || ["Not yet.", "Todavía no."])),
      { toast: false },
    );
    await redraw(ctx, r.ok ? "#fd-c-h" : "[data-fd-feedback]");
    return true;
  }
  if ((el = hit("[data-fd-catch]"))) {
    const w = el.dataset.fdCatch;
    const r = state.listen.caught.includes(w)
      ? { state: M.dropWord(quest, state, w), said: true, dropped: true }
      : M.catchWord(quest, state, w);
    save(r.state);
    const n = r.state.listen.caught.length;
    announce(
      r.dropped
        ? I.S(`${w} is out of your satchel.`, `${w} salió de tu bolsa.`)
        : r.said
          ? I.S(`Caught: ${w}. ${n} in your satchel.`, `Atrapada: ${w}. ${n} en tu bolsa.`)
          : I.S(`${w} was not said in the message.`, `${w} no se dijo en el mensaje.`),
      { toast: false },
    );
    await redraw(ctx, `[data-fd-catch="${CSS.escape(w)}"]`);
    return true;
  }
  if ((el = hit("[data-fd-frame]"))) {
    const n = Math.min(state.speak.turn, quest.speak.turns.length - 1);
    await setTurnText(
      ctx,
      cur,
      n,
      M.insertFrame(
        turnBox()?.value ?? "",
        quest.speak.turns[n].frames[Number(el.dataset.fdFrame)].text,
      ),
    );
    return true;
  }
  if ((el = hit("[data-fd-word]"))) {
    const n = Math.min(state.speak.turn, quest.speak.turns.length - 1);
    await setTurnText(ctx, cur, n, M.insertWord(turnBox()?.value ?? "", el.dataset.fdWord));
    return true;
  }
  if (hit("[data-fd-hear-mine]")) {
    const v = turnBox()?.value.replaceAll("___", "blank").trim();
    if (v) speak(v, { rate: ctx.prefs.rate || 0.9 });
    else
      announce(I.S("Write or build your sentence first.", "Primero escribe o arma tu oración."), {
        toast: false,
      });
    return true;
  }
  if ((el = hit("[data-fd-partner-say]"))) {
    const turn = quest.speak.turns[Number(el.dataset.fdPartnerSay)];
    if (canSpeak())
      speakAsCharacter(
        document.querySelector("[data-fd-partner]"),
        speak(turn.ask[0], { rate: ctx.prefs.rate || 0.9 }),
      );
    return true;
  }
  if ((el = hit("[data-fd-aloud]"))) {
    const n = Number(el.dataset.fdAloud);
    state.speak.turns[n] = { ...(state.speak.turns[n] || {}), aloud: !state.speak.turns[n]?.aloud };
    save(state);
    await redraw(ctx, "[data-fd-aloud]");
    return true;
  }
  if ((el = hit("[data-fd-send]"))) {
    const n = Number(el.dataset.fdSend);
    const value = turnBox()?.value ?? "";
    const r = M.sendTurn(quest, state, n, value);
    save(r.state);
    announce(
      `${quest.speak.partner.name}: ${I.S(...M.partnerReply(quest.speak.turns[n], r.analysis))}`,
      { toast: false },
    );
    await redraw(ctx, "[data-fd-feedback]");
    return true;
  }
  if ((el = hit("[data-fd-next-turn]"))) {
    state = M.nextTurn(quest, state, Number(el.dataset.fdNextTurn));
    save(state);
    await redraw(ctx, state.speak.done ? "[data-fd-next]" : "[data-fd-turn-text]");
    return true;
  }
  if ((el = hit("[data-fd-pin]"))) {
    const r = M.pinSentence(quest, state, el.dataset.fdPin);
    save(r.state);
    const found = r.state.read.pins.length;
    announce(
      r.ok
        ? r.state.read.done
          ? I.S(
              "Pinned. Your evidence board is complete. The Writing Studio is open.",
              "Fijada. Tu tablero está completo. El Estudio de escribir está abierto.",
            )
          : I.S(
              `Pinned. ${found} of ${quest.read.need.length} found.`,
              `Fijada. ${found} de ${quest.read.need.length} encontradas.`,
            )
        : I.S(
            `Not evidence yet. ${r.sentence?.feedback?.[0] || ""}`,
            `Todavía no es evidencia. ${r.sentence?.feedback?.[1] || ""}`,
          ),
      { toast: false },
    );
    await redraw(
      ctx,
      r.ok
        ? r.state.read.done
          ? "[data-fd-next]"
          : `[data-fd-unpin="${el.dataset.fdPin}"]`
        : "[data-fd-feedback]",
    );
    return true;
  }
  if ((el = hit("[data-fd-unpin]"))) {
    save(M.unpinSentence(quest, state, el.dataset.fdUnpin));
    await redraw(ctx, `[data-fd-pin="${el.dataset.fdUnpin}"]`);
    return true;
  }
  if (hit("[data-fd-publish]")) {
    if (!M.canPublish(quest, state)) return true;
    state.write.published = true;
    save(state);
    announce(I.S("Published! Your poster is ready.", "¡Publicado! Tu póster está listo."), {
      toast: false,
    });
    await redraw(ctx, "#fd-pub-h");
    return true;
  }
  if (hit("[data-fd-unpublish]")) {
    state.write.published = false;
    save(state);
    await redraw(ctx, "[data-fd-para]");
    return true;
  }
  if (hit("[data-fd-copy]")) {
    const done = () => announce(I.S("Your paragraph is copied.", "Tu párrafo está copiado."));
    const fail = () =>
      announce(
        I.S(
          "We could not copy it. Mark the poster words and copy them yourself.",
          "No pudimos copiarlo. Marca las palabras del cartel y cópialas tú.",
        ),
      );
    navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(state.write.para).then(done, fail)
      : fail();
    return true;
  }
  if (hit("[data-fd-reset]")) {
    resetQuest(band, quest.id);
    announce(I.S("This quest starts fresh.", "Esta misión empieza de nuevo."), { toast: false });
    await redraw(ctx, "h1");
    return true;
  }
  return false;
}

export function onInput(e, ctx) {
  const el = e.target;
  const cur = current(ctx);
  if (!cur || !el.matches) return;
  const { band, quest, state } = cur;
  const I = i18nFor(ctx);
  if (el.matches("[data-fd-turn-text]")) {
    const n = Number(el.dataset.fdTurnText);
    state.speak.turns[n] = { ...(state.speak.turns[n] || {}), text: el.value };
  } else if (el.matches("[data-fd-move]")) {
    state.write.move[el.dataset.fdMove] = el.value;
    const box = document.querySelector("[data-fd-movecheck]");
    if (box) box.innerHTML = toHtml(checklistHTML(I, M.moveChecks(quest, state)));
  } else if (el.matches("[data-fd-para]")) {
    state.write.para = el.value;
    const box = document.querySelector("[data-fd-checklist]");
    if (box) box.innerHTML = toHtml(checklistHTML(I, M.paragraphChecks(quest, state)));
    const count = document.querySelector("[data-fd-wordcount]");
    if (count)
      count.textContent = I.S(
        `${M.countWords(el.value)} words · publishing opens at ${M.minWords(quest)} words and ${quest.write.minSentences || 3} sentences`,
        `${M.countWords(el.value)} palabras · puedes publicar con ${M.minWords(quest)} palabras y ${quest.write.minSentences || 3} oraciones`,
      );
    const pub = document.querySelector("[data-fd-publish]");
    if (pub) pub.disabled = !M.canPublish(quest, state);
  } else return;
  saveQuestState(band, quest.id, state);
}

export function onChange(e, ctx) {
  // A <details> model opened in the Speaking Studio counts as help that was asked for (support-fade helpUsed).
  const d = e.target?.closest?.("[data-fd-model]");
  if (!d) return;
  const cur = current(ctx);
  if (!cur) return;
  const n = Math.min(cur.state.speak.turn, cur.quest.speak.turns.length - 1);
  cur.state.speak.turns[n] = { ...(cur.state.speak.turns[n] || {}), modelOpened: true };
  saveQuestState(cur.band, cur.quest.id, cur.state);
}

let pointer = null;
export function mount(root, ctx) {
  lastCtx = ctx;
  const active = current(ctx);
  if (active && ["listen", "read"].includes(active.stage) && M.stageUnlocked(active.state, active.stage)) {
    // Do not preview the hidden word-catch answer set as vocabulary.
    mountMyTools(root, i18nFor(ctx), { id: `fd-${active.band}-${active.quest.id}-${active.stage}`, domain: active.stage === "listen" ? "Listening" : "Reading", words: [] });
  } else disposeMyTools();
  wireHintLadders(root, i18nFor(ctx));
  if (root.querySelector("[data-fl-char]")) startPartnerRive(root);
  const model = root.querySelector("[data-fd-model]");
  model?.addEventListener("toggle", () => model.open && onChange({ target: model }, ctx), {
    once: true,
  });
  if (pointer) root.removeEventListener("pointermove", pointer);
  pointer = null;
  if (!characterMotionAllowed()) return;
  pointer = (ev) => {
    for (const el of root.querySelectorAll("[data-fd-parallax]")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      el.style.setProperty("--px", ((ev.clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty("--py", ((ev.clientY - r.top) / r.height - 0.5).toFixed(3));
    }
  };
  root.addEventListener("pointermove", pointer, { passive: true });
}

export function unmount() {
  disposeMyTools();
  const root = document.getElementById("app");
  if (pointer && root) root.removeEventListener("pointermove", pointer);
  pointer = null;
}

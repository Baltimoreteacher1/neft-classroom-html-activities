// Context Lab (/domain-lab[/<Domain>[/<taskId>]]): context activities for the four ACCESS domains, Grades 3-5
// and 6-8, inside the Practice Lab's routing, band choice, language modes and Save/Resume prefix.
//   Listening  animated SVG context scenes played with the lab's read-aloud; the outcome shows only after a right answer
//   Speaking   a conversation partner (the Future Language partner, Rive over SVG), turn-taking, fading frames,
//              the lab's local recorder, and a self-check (nothing is scored or uploaded)
//   Reading    text first, then an informational graphic the learner builds from the text
//   Writing    The Writing Revolution planning moves; the learner writes every word
import { directionsCardHTML, wireHintLadders } from "../activity-kit.js";
import { crumbsHTML } from "../components.js";
import {
  checkListening,
  checkReading,
  moveItem,
  startOrder,
  writingComplete,
  DL_DOMAINS,
} from "../domain-lab/model.js";
import {
  checklistHTML,
  listeningHTML,
  readingHTML,
  speakingHTML,
  writingHTML,
  writingText,
} from "../domain-lab/panels.js";
import {
  findTask,
  labBand,
  resetTask,
  saveTaskState,
  taskState,
  tasksFor,
} from "../domain-lab/store.js";
import { speakAsCharacter, startPartnerRive } from "../future-language/partner-rive.js";
import { i18nFor } from "../i18n.js";
import { speak } from "../speech.js";
import { BASE, announce, ensureStylesheet, html, icon, toHtml } from "../util.js";

const DOMAIN_ES = {
  Listening: "Escuchar",
  Speaking: "Hablar",
  Reading: "Leer",
  Writing: "Escribir",
};
const DOMAIN_ICON = {
  Listening: "listening",
  Speaking: "speaking",
  Reading: "reading",
  Writing: "writing",
};
const DOMAIN_LEAD = {
  Listening: [
    "Watch a scene, listen to the message, then answer. The picture never gives the answer away.",
    "Mira una escena, escucha el mensaje y responde. La imagen nunca da la respuesta.",
  ],
  Speaking: [
    "Talk with a partner, one turn at a time. Frames help at first, then fade.",
    "Habla con un compañero, un turno a la vez. Los marcos ayudan al principio y luego desaparecen.",
  ],
  Reading: [
    "Read the text first, then build a graphic from it.",
    "Lee primero el texto y luego construye un gráfico con él.",
  ],
  Writing: [
    "Plan with a writing move, then write your own sentences.",
    "Planea con una estrategia de escritura y luego escribe tus propias oraciones.",
  ],
};
const KIND_HOW = {
  scene: [
    "Press Play the message. Watch the scene while you listen.",
    "Choose your answer, or move the steps into order.",
    "Press Check.",
  ],
  partner: [
    "Hear your partner.",
    "Rehearse with a frame if you want.",
    "Record your answer or say it aloud, then do the self-check.",
  ],
  reading: [
    "Read the whole text.",
    "Choose what goes in each part of the graphic.",
    "Press Check. Change any part marked ✗.",
  ],
  writing: [
    "Plan with notes in each box.",
    "Write your sentence or paragraph.",
    "Watch the checklist, then press Check my writing.",
  ],
};

export const dlHref = (domain, id) =>
  `${BASE}/domain-lab${domain ? `/${encodeURIComponent(domain)}` : ""}${id ? `/${encodeURIComponent(id)}` : ""}`;
const domainOf = (route) => (DL_DOMAINS.includes(route.labDomain) ? route.labDomain : "");
const howKey = (task) =>
  task.domain === "Listening"
    ? "scene"
    : task.domain === "Speaking"
      ? "partner"
      : task.domain === "Reading"
        ? "reading"
        : "writing";

function statusOf(band, task) {
  const s = taskState(band, task.id);
  if (s.done) return "done";
  return s.tries || s.read || s.played || s.turn || Object.keys(s.text).length ? "started" : "new";
}

function hubHTML(ctx, I, band, only) {
  const tasks = tasksFor(band);
  const domains = only ? [only] : DL_DOMAINS;
  return html`${crumbsHTML(
      [
        [I.S("Home", "Inicio"), `${BASE}/`],
        [I.S("Context Lab", "Laboratorio en contexto"), only ? dlHref() : null],
        ...(only ? [[I.S(only, DOMAIN_ES[only]), null]] : []),
      ],
      { i18n: I },
    )}
    <header class="dl-hero">
      <p class="eyebrow">
        ${I.T(`Grades ${band.replace("-", "–")}`, `Grados ${band.replace("-", "–")}`)}
      </p>
      <h1 tabindex="-1">
        ${only ? I.T(`${only} in context`, `${DOMAIN_ES[only]} en contexto`) : I.T("Context Lab", "Laboratorio en contexto")}
      </h1>
      <p class="lead">
        ${I.T("Practice each language domain inside a real school situation. Your work saves on this device.", "Practica cada dominio del lenguaje en una situación real de la escuela. Tu trabajo se guarda en este dispositivo.")}
      </p>
      <p class="fine">
        ${I.T("Change grades with the grade switch at the top of the page.", "Cambia de grado con el selector de grado arriba en la página.")}
      </p>
    </header>
    ${domains.map((d) => {
      const list = tasks.filter((t) => t.domain === d);
      const done = list.filter((t) => statusOf(band, t) === "done").length;
      return html`<section class="dl-domain d-${d.toLowerCase()}" aria-labelledby="dl-h-${d}">
        <h2 id="dl-h-${d}">
          ${icon(DOMAIN_ICON[d])} ${I.T(d, DOMAIN_ES[d])}
          <span class="dl-count"
            >${I.T(`${done} of ${list.length} done`, `${done} de ${list.length} hechas`)}</span
          >
        </h2>
        <p>${I.T(...DOMAIN_LEAD[d])}</p>
        <ul class="dl-cards">
          ${list.map((t) => {
            const st = statusOf(band, t);
            return html`<li>
              <a class="dl-card" href="${dlHref(d, t.id)}"
                ><span class="dl-card-kicker">${t.context || t.kind}</span
                ><strong>${I.T(t.title, t.titleEs)}</strong><span>${I.T(t.goal, t.goalEs)}</span
                ><span class="dl-status is-${st}"
                  >${st === "done" ? I.T("✓ Done", "✓ Hecha") : st === "started" ? I.T("Started", "Empezada") : I.T("New", "Nueva")}</span
                ></a
              >
            </li>`;
          })}
        </ul>
      </section>`;
    })}`;
}

function taskHTML(ctx, I, band, task) {
  const state = taskState(band, task.id);
  if ((task.answerType === "order" || task.kind === "sequence") && !state.order) {
    const ids = (task.steps || task.events).map((x) => x.id);
    state.order = startOrder(ids, task.id.length * 31 + ids.length);
    saveTaskState(band, task.id, state);
  }
  const body =
    task.domain === "Listening"
      ? listeningHTML(I, task, state, { rate: ctx.prefs.rate || 0.9 })
      : task.domain === "Reading"
        ? readingHTML(I, task, state)
        : task.domain === "Speaking"
          ? speakingHTML(I, task, state)
          : writingHTML(I, task, state);
  const list = tasksFor(band).filter((t) => t.domain === task.domain);
  const i = list.indexOf(task);
  const next = list[i + 1];
  return html`${crumbsHTML(
      [
        [I.S("Home", "Inicio"), `${BASE}/`],
        [I.S("Context Lab", "Laboratorio en contexto"), dlHref()],
        [I.S(task.domain, DOMAIN_ES[task.domain]), dlHref(task.domain)],
        [task.title, null],
      ],
      { i18n: I },
    )}
    <article class="dl-task d-${task.domain.toLowerCase()}" data-dl-task="${task.id}">
      <p class="eyebrow">
        ${I.T(`${task.domain} · ${task.context || task.setting || ""}`, `${DOMAIN_ES[task.domain]} · ${task.context || task.setting || ""}`)}
        · ${I.T(`Activity ${i + 1} of ${list.length}`, `Actividad ${i + 1} de ${list.length}`)}
      </p>
      <h1 tabindex="-1">${I.T(task.title, task.titleEs)}</h1>
      <div class="dl-coach-slot" data-dl-coach data-domain="${task.domain.toLowerCase()}" data-mood="${state.done || state.solved ? "celebrate" : state.checked && !state.solved ? "retry" : state.hints > 0 ? "hint" : state.played > 0 || state.read ? "thinking" : "ready"}" data-progress="${Math.round(((i + (state.done ? 1 : 0.25)) / Math.max(1, list.length)) * 100)}" data-msg="${state.done || state.solved ? I.S("Great language work! You completed this activity.", "¡Excelente trabajo! Completaste esta actividad.") : state.checked && !state.solved ? I.S("Good try — check the feedback and revise your answer.", "Buen intento: revisa los comentarios y ajusta tu respuesta.") : I.S("Read the directions, listen or explore, and try your best.", "Lee las instrucciones, escucha o explora e inténtalo con calma.")}"></div>
      ${directionsCardHTML(I, { learning: I.S(task.goal, task.goalEs), doThis: I.S(task.goal, task.goalEs), how: KIND_HOW[howKey(task)], id: `dl-dir-${task.id}` })}
      ${body}
      <nav class="dl-nav" aria-label="${I.S("Activity navigation", "Navegación de actividades")}">
        <a class="btn btn-secondary" href="${dlHref(task.domain)}"
          >${icon("arrow-left")}
          ${I.T(`All ${task.domain} activities`, `Todas las actividades de ${DOMAIN_ES[task.domain]}`)}</a
        >
        ${next ? html`<a class="btn" href="${dlHref(task.domain, next.id)}">${I.T("Next activity", "Siguiente actividad")} ${icon("arrow-right")}</a>` : ""}
      </nav>
    </article>`;
}

export async function render(ctx) {
  await ensureStylesheet("domain-lab.css");
  const I = i18nFor(ctx);
  const band = labBand(ctx.band);
  const domain = domainOf(ctx.route);
  const task = ctx.route.labId ? findTask(band, ctx.route.labId) : null;
  if (ctx.route.labId && !task)
    return {
      title: I.S("Activity not found", "Actividad no encontrada"),
      html: html`<section class="panel">
        <h1 tabindex="-1">
          ${I.T("That activity is not in this grade band.", "Esa actividad no está en este grupo de grados.")}
        </h1>
        <p>
          <a class="btn" href="${dlHref(domain)}"
            >${I.T("See the activities", "Ver las actividades")}</a
          >
        </p>
      </section>`,
    };
  if (task) return { title: I.S(task.title, task.titleEs), html: taskHTML(ctx, I, band, task) };
  return {
    title: I.S("Context Lab", "Laboratorio en contexto"),
    html: hubHTML(ctx, I, band, domain),
  };
}

// ── events ───────────────────────────────────────────────────────────────────
function current(ctx) {
  const band = labBand(ctx.band);
  const task = ctx.route.labId ? findTask(band, ctx.route.labId) : null;
  return task ? { band, task, state: taskState(band, task.id) } : null;
}
async function rerenderTo(ctx, selector) {
  await ctx.rerender();
  if (selector) document.querySelector(selector)?.focus({ preventScroll: false });
}

export function onListen(key) {
  // Called by the shell when a listen button plays; mark the scene as playing and count the play.
  const article = document.querySelector("[data-dl-task]");
  if (!article || !key.startsWith("dl-")) return;
  document.querySelector(".dl-scene-wrap")?.classList.add("is-playing");
  dlCoach?.setMood("listening");
  dlCoach?.setTalking(true);
  lastCtx && bump(lastCtx);
}
let lastCtx = null;
function bump(ctx) {
  const cur = current(ctx);
  if (!cur || cur.task.domain !== "Listening") return;
  cur.state.played += 1;
  saveTaskState(cur.band, cur.task.id, cur.state);
}

export function onRecorded(key, ctx) {
  const cur = current(ctx);
  if (!cur || cur.task.domain !== "Speaking") return;
  const n = Number(key.split("-t").pop());
  if (!Number.isInteger(n)) return;
  cur.state.turns[n] = { ...(cur.state.turns[n] || {}), recorded: true };
  saveTaskState(cur.band, cur.task.id, cur.state);
}

function judge(cur) {
  const { task, state } = cur;
  state.checked = true;
  state.tries += 1;
  if (task.domain === "Listening") state.solved = checkListening(task, state).ok;
  else if (task.domain === "Reading") state.solved = checkReading(task, state).ok;
  else if (task.domain === "Writing")
    state.solved = writingComplete(task, writingText(task, state));
  if (state.solved) state.done = true;
  return state.solved;
}

export async function onClick(e, ctx) {
  lastCtx = ctx;
  const t = e.target;
  const cur = current(ctx);
  if (!cur) return false;
  const { band, task, state } = cur;
  const I = i18nFor(ctx);
  const save = () => saveTaskState(band, task.id, state);
  const pick = t.closest("[data-dl-pick]");
  if (pick) {
    state.pick = pick.dataset.dlPick;
    state.checked = false;
    save();
    await rerenderTo(ctx, `[data-dl-pick="${CSS.escape(state.pick)}"]`);
    return true;
  }
  const move = t.closest("[data-dl-move]");
  if (move) {
    const [id, dir] = move.dataset.dlMove.split(":");
    state.order = moveItem(state.order || [], id, Number(dir));
    state.checked = false;
    save();
    const pos = state.order.indexOf(id) + 1;
    announce(I.S(`Moved to position ${pos}.`, `Movido a la posición ${pos}.`), { toast: false });
    await ctx.rerender();
    const target =
      document.querySelector(
        `[data-dl-move="${CSS.escape(move.dataset.dlMove)}"]:not([disabled])`,
      ) || document.querySelector(`[data-dl-move="${CSS.escape(`${id}:${-Number(dir)}`)}"]`);
    target?.focus();
    if (task.domain === "Writing") refreshChecklist(I, task, state);
    return true;
  }
  if (t.closest("[data-dl-read]")) {
    state.read = true;
    save();
    await rerenderTo(ctx, "[data-dl-slot], [data-dl-move]");
    return true;
  }
  if (t.closest("[data-dl-check]")) {
    const ok = judge(cur);
    save();
    announce(
      ok
        ? I.S("Right. Well done.", "Correcto. Bien hecho.")
        : I.S("Not yet. Read the feedback.", "Todavía no. Lee la retroalimentación."),
      { toast: false },
    );
    await rerenderTo(ctx, "[data-dl-feedback]");
    return true;
  }
  if (t.closest("[data-dl-reset]")) {
    resetTask(band, task.id);
    await rerenderTo(ctx, "h1");
    return true;
  }
  const aloud = t.closest("[data-dl-aloud]");
  if (aloud) {
    const n = Number(aloud.dataset.dlAloud);
    state.turns[n] = { ...(state.turns[n] || {}), aloud: !(state.turns[n]?.aloud === true) };
    save();
    await rerenderTo(ctx, "[data-dl-aloud]");
    return true;
  }
  const nextTurn = t.closest("[data-dl-next-turn]");
  if (nextTurn) {
    const n = Number(nextTurn.dataset.dlNextTurn);
    if (n >= task.turns.length - 1) state.done = true;
    else state.turn = n + 1;
    save();
    await rerenderTo(ctx, state.done ? "[data-dl-feedback], h1" : "[data-dl-partner-say]");
    return true;
  }
  const say = t.closest("[data-dl-partner-say]");
  if (say) {
    const line = task.turns[Number(say.dataset.dlPartnerSay)]?.partner || "";
    speakAsCharacter(
      document.querySelector("[data-dl-partner]"),
      speak(line, { rate: ctx.prefs.rate || 0.9 }),
    );
    return true;
  }
  return false;
}

function refreshChecklist(I, task, state) {
  const box = document.querySelector("[data-dl-checklist]");
  if (box) box.innerHTML = toHtml(checklistHTML(I, task, writingText(task, state)));
}

export function onInput(e, ctx) {
  const el = e.target;
  if (!el.matches?.("[data-dl-text]")) return;
  const cur = current(ctx);
  if (!cur) return;
  cur.state.text[el.dataset.dlText] = el.value;
  if (cur.task.domain === "Writing") cur.state.checked = false;
  saveTaskState(cur.band, cur.task.id, cur.state);
  if (cur.task.domain === "Writing") refreshChecklist(i18nFor(ctx), cur.task, cur.state);
}

export async function onChange(e, ctx) {
  const el = e.target;
  const cur = current(ctx);
  if (!cur) return;
  if (el.matches?.("[data-dl-slot]")) {
    cur.state.picks[el.dataset.dlSlot] = el.value;
    cur.state.checked = false;
    saveTaskState(cur.band, cur.task.id, cur.state);
    await rerenderTo(ctx, `[data-dl-slot="${CSS.escape(el.dataset.dlSlot)}"]`);
  } else if (el.matches?.("[data-dl-selfcheck]")) {
    const n = Math.min(cur.state.turn, cur.task.turns.length - 1);
    const ts = cur.state.turns[n] || {};
    ts.checks = { ...(ts.checks || {}), [el.dataset.dlSelfcheck]: el.checked };
    cur.state.turns[n] = ts;
    saveTaskState(cur.band, cur.task.id, cur.state);
    await rerenderTo(ctx, `[data-dl-selfcheck="${CSS.escape(el.dataset.dlSelfcheck)}"]`);
  }
}

let dlCoach = null;
export function mount(root, ctx) {
  lastCtx = ctx;
  wireHintLadders(root, i18nFor(ctx));
  if (!root.dataset.dlHintWatch) {
    root.dataset.dlHintWatch = "1";
    root.addEventListener("ak:hint-used", (ev) => {
      const cur = lastCtx && current(lastCtx);
      if (!cur) return;
      cur.state.hints = Math.max(cur.state.hints, ev.detail?.used || 0);
      saveTaskState(cur.band, cur.task.id, cur.state);
      dlCoach?.setMood("hint");
    });
  }
  if (root.querySelector("[data-fl-char]")) startPartnerRive(root);
  dlCoach?.dispose();
  dlCoach = null;
  const coachHost = root.querySelector("[data-dl-coach]");
  if (coachHost) {
    import("/lp/assets/coach-stage.js")
      .then(({ mountCoach }) => {
        if (!coachHost.isConnected) return;
        dlCoach = mountCoach(coachHost, {
          domain: coachHost.dataset.domain || "reading",
          mood: coachHost.dataset.mood || "ready",
          progress: Number(coachHost.dataset.progress) || 20,
        });
        dlCoach.setMessage(coachHost.dataset.msg || "");
      })
      .catch(() => {});
  }
}

export function unmount() {
  dlCoach?.dispose();
  dlCoach = null;
}


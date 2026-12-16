// Controller for the Robot Repair Lab (fs35-robot-lab) and the garden mission (wk-sunny-garden, w1-school-garden): reads
// the saved play, paints the mission and writes every move back to the same on-device store these missions have always
// used (activeDrafts[mission.id] in state.js). New fields only:
//   loop    the learner's play (loop-engine.js)     before   what the old version of the mission had saved, kept and shown

import { levelHelpHTML, tierFromMyLevel } from "./level-supports.js";
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { announce, ensureStylesheet, html, raw, toHtml } from "../util.js";
import { act, listen, messageText, newPlay, roundOf, readPlay, reactionTo } from "./loop-engine.js";
import { GARDEN } from "./loop-garden.js";
import { gardenMissionHTML } from "./loop-garden-view.js";
import {
  calmMotion,
  commonClick,
  moveFor,
  paint,
  runMove,
  toggleRecording,
} from "./loop-events.js";
import { ROBOT_LAB } from "./loop-robot.js";
import { robotMissionHTML, robotOpenStages } from "./loop-robot-view.js";
import { kindOf, SEQ_PAGES, seqLinks, seqPageHTML } from "./loop-seq-pages.js";
import { loadFutureState, recordEvidence, saveDraft, saveFutureState } from "./state.js";

const KINDS = {
  robot: { spec: ROBOT_LAB, view: robotMissionHTML, open: robotOpenStages },
  garden: {
    spec: GARDEN,
    view: gardenMissionHTML,
    open: () => ["hear", "message", "heard", "update", "brief"],
  },
};
const IDS = new Set(["fs35-robot-lab", "wk-sunny-garden", "w1-school-garden"]);
export const isSeqMission = (mission) => IDS.has(mission?.id);
const kind = (mission) => KINDS[kindOf(mission)];

const ui = { animate: false, denied: false };
const recKey = (mission) => `fl-${mission.id}`;

function read(mission) {
  const draft = loadFutureState().activeDrafts[mission.id] || {};
  return { draft, play: readPlay(kind(mission).spec, draft.loop) };
}

const said = (spec, msg, round) =>
  [messageText(spec, msg, "en", round), msg.words].filter(Boolean).join(" ");

/** Save the play. The first save also sets aside anything the earlier version of this mission stored. */
function write(mission, play) {
  const { spec } = kind(mission);
  const state = loadFutureState();
  const old = state.activeDrafts[mission.id] || {};
  const before =
    old.before ||
    (!old.loop && old.draft
      ? {
          draft: old.draft,
          initialDraft: old.initialDraft,
          revisedDraft: old.revisedDraft,
          transferDraft: old.transferDraft,
        }
      : undefined);
  const first = play.first ? said(spec, play.first, 1) : "";
  const second = play.second ? said(spec, play.second, 2) : "";
  let next = saveDraft(state, mission.id, {
    loop: play,
    ...(before ? { before } : {}),
    draft: second || first || said(spec, play.now, 1) || old.draft || "",
    ...(first ? { initialDraft: first } : {}),
    ...(second ? { revisedDraft: second } : {}),
  });
  if (play.second)
    next = recordEvidence(next, {
      missionId: mission.id,
      titleEn: mission.title.en,
      titleEs: mission.title.es,
      system: mission.system,
      band: mission.gradeBand,
      klu: mission.keyLanguageUse,
      modality: play.supports.includes("rehearsal") ? "spoken" : "written",
      supportTier: 2,
      contentScore: null,
      languageScore: null,
      revised: play.second.decision === "revise",
      finished: true,
      transferred: false,
      initialDraft: first,
      revisedDraft: second,
      transferResponse: "",
    });
  if (!saveFutureState(next))
    announce("This browser is not saving. Use Save a copy before you leave.", { tone: "warn" });
}

function viewHTML(I, mission) {
  const { draft, play } = read(mission);
  const animate = ui.animate && !calmMotion();
  ui.animate = false;
  const k = kind(mission);
  return k.view(I, play, {
    mission,
    animate,
    band: mission.gradeBand,
    legacy: draft.before?.draft || (!draft.loop && draft.draft) || "",
    pageLinks: (J) => seqLinks(J, mission),
    rehearsal: {
      can: rec.canRecord(),
      recording: rec.isRecording(recKey(mission)),
      takes: rec.takesFor(recKey(mission)),
      denied: ui.denied,
      open:
        rec.isRecording(recKey(mission)) || rec.takesFor(recKey(mission)).length > 0 || ui.denied,
    },
  });
}

/** The mission page, or its teacher, projector or family page (?tab=). */
export async function seqHTML(I, mission, route = {}) {
  await ensureStylesheet("fl-loop.css");
  await ensureStylesheet("fl-loop-seq.css");
  const page = SEQ_PAGES.includes(route.tab) ? route.tab : "";
  return page
    ? html`<div class="lp-page" data-lp-page="${page}">${seqPageHTML(I, mission, page)}</div>`
    : html`<div class="lp-page" data-lp-root data-lp-mission="${mission.id}" data-lp-seq>
        ${raw(toHtml(viewHTML(I, mission)))}
      </div>${levelHelpHTML(I, mission, tierFromMyLevel(), { canInsert: false, pickLevel: false })}`;
}

function exportText(I, mission) {
  const { spec } = kind(mission);
  const { play } = read(mission);
  const lang = I.mode === "es" ? "es" : "en";
  const line = (en, es) => (lang === "es" ? es : en);
  const reply = reactionTo(spec, play);
  const used = [
    line("Sentence choices", "Oraciones para elegir"),
    ...(play.supports.includes("rehearsal")
      ? [line("Practiced out loud", "Practicó en voz alta")]
      : []),
    ...(play.supports.includes("audio") ? [line("Read-aloud", "Lectura en voz alta")] : []),
  ];
  return [
    mission.title[lang],
    line(
      "The characters and figures in this mission are made up for learning.",
      "Los personajes y las cifras de esta misión son inventados para aprender.",
    ),
    "",
    line("FIRST MESSAGE", "PRIMER MENSAJE"),
    said(spec, play.first, 1),
    "",
    line("AFTER THE NEW EVIDENCE", "CON EL DATO NUEVO"),
    said(spec, play.second, 2),
    "",
    line("WHAT THE LISTENER UNDERSTOOD", "LO QUE ENTENDIÓ QUIEN ESCUCHÓ"),
    [reply.point?.[lang], reply.heard[lang], reply.ask[lang]].filter(Boolean).join(" "),
    "",
    spec.reflect[lang],
    play.reflection || "...",
    "",
    `${line("Supports I used", "Apoyos que usé")}: ${used.join(", ")}`,
    "",
    line("Practice only. No score.", "Solo práctica. Sin puntaje."),
  ].join("\n");
}

function download(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const rootFor = (e) => e.target.closest?.("[data-lp-root][data-lp-seq]");

/** The engine move for a steps control, or null. */
function stepMove(el) {
  const d = el.dataset;
  if (d.lpSwap !== undefined)
    return el.value ? { type: "step", op: "swap", at: Number(d.at), id: el.value } : null;
  if (!d.lpStep || el.getAttribute("aria-disabled") === "true") return null;
  const at = Number(d.at);
  if (d.lpStep === "add") return { type: "step", op: "add", id: d.id };
  if (d.lpStep === "remove") return { type: "step", op: "remove", at };
  return { type: "step", op: "move", at, by: d.lpStep === "up" ? -1 : 1 };
}

/** Clicks and changes on the mission. Returns true when the event belonged to it. */
export async function onSeqEvent(e, ctx, mission) {
  if (e.target.closest?.("[data-lp-page]")) {
    if (e.target.closest("[data-lp-print]")) window.print();
    return (
      Boolean(e.target.closest("[data-lp-print]")) || (e.type === "click" && commonClick(e, ctx))
    );
  }
  const root = rootFor(e);
  if (!root) return false;
  const I = i18nFor(ctx);
  const { spec, open } = kind(mission);
  const { play } = read(mission);
  const repaint = (focus = "") => paint(root, viewHTML(I, mission), focus);
  const commit = (p, focus = "") => (write(mission, p), repaint(focus), true);
  const el = e.target.closest("button, input, select");
  if (!el) return false;
  const isField = el.matches("input, select");
  if (isField !== (e.type === "change")) return false;

  if (e.type === "click") {
    if (el.matches("[data-lp-say]") && !play.supports.includes("audio"))
      write(mission, act(spec, play, { type: "support", id: "audio" }));
    if (commonClick(e, ctx)) return true;
    if (el.matches("[data-lp-record]")) {
      ui.denied = await toggleRecording(recKey(mission), I, () => repaint());
      return commit(ui.denied ? play : act(spec, play, { type: "support", id: "rehearsal" }));
    }
    if (el.matches("[data-lp-print]")) return (window.print(), true);
    if (el.matches("[data-lp-export]"))
      return (download(exportText(I, mission), `${mission.id}-brief.txt`), true);
    if (el.matches("[data-lp-restart]")) {
      const sure = window.confirm(
        I.S(
          "Start over? This clears your work in this mission on this device.",
          "¿Empezar de nuevo? Esto borra tu trabajo de esta misión en este dispositivo.",
        ),
      );
      return sure ? commit(newPlay(spec), "lpTitle") : true;
    }
  }

  let now = play;
  let move = stepMove(el) || moveFor(el, now);
  if (el.dataset.lpAgain) {
    now = act(spec, now, { type: "update" });
    move = { type: "pick", part: "decision", id: el.dataset.lpAgain };
  }
  if (!move) return false;
  if (move.type === "go" && !open(play).includes(move.stage)) return true;
  // Picture missions name the missing parts in their own words ("the spot", not "what to pay for").
  if (move.type === "send" && kindOf(mission) === "garden" && listen(spec, now.now, { round: roundOf(now), first: now.first }).status === "incomplete") {
    announce(I.S("Before you tell: pick a picture clue, the spot, the way in, and why if you are changing it.", "Antes de decir: elige un dibujo pista, el lugar, el camino y por qué, si lo cambias."), { tone: "warn" });
    return true;
  }
  const ran = runMove(I, spec, now, move, { stageId: "lpStage", replyId: "lpReply" });
  if (ran.say) {
    announce(ran.say, { tone: "warn" });
    return true;
  }
  ui.animate = Boolean(ran.animate) || move.type === "send";
  if (I.mode !== "en" && !play.supports.includes("spanish"))
    ran.play = act(spec, ran.play, { type: "support", id: "spanish" });
  return commit(
    ran.play,
    el.dataset.lpAgain ? "" : ran.focus || (move.type === "step" ? (move.op === "add" ? "lpStepsHead" : el.id) : ""),
  );
}

/** Typing saves as it happens and never repaints, so the cursor stays put. */
export function onSeqInput(e, mission) {
  if (!rootFor(e) || !e.target.matches("textarea")) return false;
  const { play } = read(mission);
  const type = e.target.matches("[data-lp-reflect]") ? "reflect" : "words";
  write(mission, act(kind(mission).spec, play, { type, text: e.target.value }));
  return true;
}

/** An opened help panel is a support the brief will name. */
export function bindSeqSupports(mission) {
  const root = document.querySelector("[data-lp-root][data-lp-seq]");
  root?.addEventListener(
    "toggle",
    (e) => {
      const id = e.target.dataset?.lpSupport;
      if (!id || !e.target.open || id === "rehearsal") return;
      const { play } = read(mission);
      if (!play.supports.includes(id))
        write(mission, act(kind(mission).spec, play, { type: "support", id }));
    },
    true,
  );
}

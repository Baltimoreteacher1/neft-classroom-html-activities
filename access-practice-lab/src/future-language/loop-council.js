// The council mission's controller: reads the saved play, paints the mission and writes every move back to the same
// on-device store the mission has always used (activeDrafts[mission.id] in state.js). New fields only:
//   loop      the learner's play (loop-engine.js)     transferLoop  the optional transfer task
//   before    what the old version of this mission had saved, kept word for word and shown on the page

import { levelHelpHTML, tierFromMyLevel } from "./level-supports.js";
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { announce, ensureStylesheet, html, raw, toHtml } from "../util.js";
import { act, messageText, newPlay, readPlay, reactionTo } from "./loop-engine.js";
import { councilMissionHTML, openStages, supportsUsed } from "./loop-council-view.js";
import { calmMotion, commonClick, moveFor, paint, runMove, toggleRecording } from "./loop-events.js";
import { HEAT_COUNCIL } from "./loop-heat-council.js";
import { councilPageHTML, PAGES } from "./loop-pages.js";
import { LIBRARY_HOURS } from "./loop-quick.js";
import { loadFutureState, recordEvidence, saveDraft, saveFutureState } from "./state.js";

const SPEC = HEAT_COUNCIL;
export const isLoopMission = (mission) => mission?.id === SPEC.missionId;

const ui = { later: false, animate: false, denied: false, tier: 0 };
const recKey = `fl-${SPEC.missionId}`;

function read() {
  const draft = loadFutureState().activeDrafts[SPEC.missionId] || {};
  return {
    draft,
    play: readPlay(SPEC, draft.loop),
    transfer: draft.transferLoop ? readPlay(LIBRARY_HOURS, draft.transferLoop) : null,
  };
}

const said = (spec, msg, round) =>
  [messageText(spec, msg, "en", round), msg.words].filter(Boolean).join(" ");

/** Save the play. The first save also sets aside anything the earlier version of this mission stored. */
function write(mission, play, transfer) {
  const state = loadFutureState();
  const old = state.activeDrafts[mission.id] || {};
  const before =
    old.before || (!old.loop && old.draft ? { draft: old.draft, initialDraft: old.initialDraft, revisedDraft: old.revisedDraft } : undefined);
  const first = play.first ? said(SPEC, play.first, 1) : "";
  const second = play.second ? said(SPEC, play.second, 2) : "";
  const sentTransfer = transfer?.second || transfer?.first;
  let next = saveDraft(state, mission.id, {
    loop: play,
    ...(transfer ? { transferLoop: transfer } : {}),
    ...(before ? { before } : {}),
    draft: second || first || said(SPEC, play.now, 1) || old.draft || "",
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
      supportTier: ui.tier || 2,
      contentScore: null,
      languageScore: null,
      revised: play.second.decision === "revise",
      finished: true,
      transferred: Boolean(sentTransfer),
      initialDraft: first,
      revisedDraft: second,
      transferResponse: sentTransfer ? said(LIBRARY_HOURS, sentTransfer, transfer.second ? 2 : 1) : "",
    });
  if (!saveFutureState(next))
    announce("This browser is not saving. Use Save a copy before you leave.", { tone: "warn" });
}

function viewHTML(I, mission) {
  const { draft, play, transfer } = read();
  const animate = ui.animate && !calmMotion();
  ui.animate = false;
  return councilMissionHTML(I, play, {
    mission,
    transfer,
    animate,
    later: ui.later,
    tier: ui.tier,
    legacy: draft.before?.draft || (!draft.loop && draft.draft) || "",
    rehearsal: {
      can: rec.canRecord(),
      recording: rec.isRecording(recKey),
      takes: rec.takesFor(recKey),
      denied: ui.denied,
      open: rec.isRecording(recKey) || rec.takesFor(recKey).length > 0 || ui.denied,
    },
  });
}

/** The mission page, or its teacher, projector or family page (?tab=). */
export async function councilHTML(I, mission, route = {}) {
  await ensureStylesheet("fl-loop.css");
  const tier = Number(route.tier);
  if ([1, 2, 3].includes(tier)) ui.tier = tier;
  const page = PAGES.includes(route.tab) ? route.tab : "";
  return page
    ? html`<div class="lp-page" data-lp-page="${page}">${councilPageHTML(I, mission, page)}</div>`
    : html`<div class="lp-page" data-lp-root data-lp-mission="${mission.id}">${raw(toHtml(viewHTML(I, mission)))}</div>${levelHelpHTML(I, mission, tierFromMyLevel(), { canInsert: false, pickLevel: false })}`;
}

function exportText(I, mission) {
  const { play, transfer } = read();
  const lang = I.mode === "es" ? "es" : "en";
  const reply = reactionTo(SPEC, play);
  const line = (en, es) => (lang === "es" ? es : en);
  return [
    mission.title[lang],
    line("Port Linden and its figures are fictional teaching data.", "Port Linden y sus cifras son datos ficticios para aprender."),
    "",
    line("FIRST BRIEF", "PRIMER INFORME"),
    said(SPEC, play.first, 1),
    "",
    line("AFTER THE NEW MAP", "DESPUÉS DEL MAPA NUEVO"),
    said(SPEC, play.second, 2),
    "",
    line("WHAT THE LISTENER UNDERSTOOD", "LO QUE ENTENDIÓ QUIEN ESCUCHÓ"),
    [reply.point?.[lang], reply.heard[lang], reply.ask[lang]].filter(Boolean).join(" "),
    "",
    SPEC.reflect[lang],
    play.reflection || "...",
    "",
    `${line("Supports I used", "Apoyos que usé")}: ${supportsUsed(I, play).join(", ")}`,
    ...(transfer?.first
      ? ["", line("A NEW SITUATION", "UNA SITUACIÓN NUEVA"), said(LIBRARY_HOURS, transfer.second || transfer.first, transfer.second ? 2 : 1)]
      : []),
    "",
    line("Practice only. No score.", "Solo práctica. Sin puntaje."),
  ].join("\n");
}

function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "council-brief.txt";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const rootFor = (e) => e.target.closest?.("[data-lp-root][data-lp-mission]");

/** Clicks and changes on the mission. Returns true when the event belonged to it. */
export async function onCouncilEvent(e, ctx, mission) {
  if (e.target.closest?.("[data-lp-page]")) {
    if (e.target.closest("[data-lp-print]")) window.print();
    return Boolean(e.target.closest("[data-lp-print]")) || (e.type === "click" && commonClick(e, ctx));
  }
  const root = rootFor(e);
  if (!root) return false;
  const I = i18nFor(ctx);
  const { play, transfer } = read();
  const repaint = (focus = "") => paint(root, viewHTML(I, mission), focus);
  const commit = (p, t = transfer, focus = "") => {
    write(mission, p, t);
    repaint(focus);
    return true;
  };
  const el = e.target.closest("button, input");
  if (!el) return false;
  const isField = el.matches("input");
  if (isField !== (e.type === "change")) return false;

  if (e.type === "click") {
    if (el.matches("[data-lp-say]") && !play.supports.includes("audio")) write(mission, act(SPEC, play, { type: "support", id: "audio" }), transfer);
    if (commonClick(e, ctx)) return true;
    if (el.matches("[data-lp-record]")) {
      ui.denied = await toggleRecording(recKey, I, () => repaint());
      return commit(ui.denied ? play : act(SPEC, play, { type: "support", id: "rehearsal" }));
    }
    if (el.matches("[data-lp-later]")) {
      ui.later = el.dataset.lpLater === "1";
      repaint();
      root.querySelector(`[data-lp-later="${ui.later ? 1 : 0}"]`)?.focus({ preventScroll: true });
      return true;
    }
    if (el.matches("[data-lp-print]")) return window.print(), true;
    if (el.matches("[data-lp-export]")) return download(exportText(I, mission)), true;
    if (el.matches("[data-lp-restart]")) {
      const sure = window.confirm(I.S("Start over? This clears your work in this mission on this device.", "¿Empezar de nuevo? Esto borra tu trabajo de esta misión en este dispositivo."));
      if (!sure) return true;
      ui.later = false;
      return commit(newPlay(SPEC), transfer, "lpStage");
    }
    if (el.matches("[data-lp-preset]")) {
      const { plan } = SPEC.budget.presets.find((p) => p.id === el.dataset.lpPreset);
      ui.animate = true;
      return commit(act(SPEC, act(SPEC, play, { type: "support", id: "preset" }), { type: "plan", plan }), transfer, "");
    }
    if (el.matches("[data-lp-transfer]")) return commit(play, newPlay(LIBRARY_HOURS), "lpTransfer");
  }

  // The optional transfer task has its own play and the same moves.
  const inTransfer = transfer && el.closest(".lp-transfer");
  const spec = inTransfer ? LIBRARY_HOURS : SPEC;
  let now = inTransfer ? transfer : play;
  let move = moveFor(el, now);
  if (el.dataset.lpAgain) {
    now = act(spec, now, { type: "update" });
    move = { type: "pick", part: "decision", id: el.dataset.lpAgain };
  }
  if (!move) return false;
  if (move.type === "go" && !openStages(play).includes(move.stage)) return true;
  const ran = runMove(I, spec, now, move, { stageId: "lpStage", replyId: inTransfer ? "lpShortReply" : "lpReply" });
  if (ran.say) {
    announce(ran.say, { tone: "warn" });
    return true;
  }
  ui.animate = Boolean(ran.animate);
  if (I.mode !== "en" && !play.supports.includes("spanish") && !inTransfer)
    ran.play = act(spec, ran.play, { type: "support", id: "spanish" });
  return inTransfer
    ? commit(play, ran.play, el.dataset.lpAgain ? "lpAgain" : ran.focus)
    : commit(ran.play, transfer, ran.focus);
}

/** Typing saves as it happens and never repaints, so the cursor stays put. */
export function onCouncilInput(e, mission) {
  if (!rootFor(e) || !e.target.matches("textarea")) return false;
  const { play, transfer } = read();
  const type = e.target.matches("[data-lp-reflect]") ? "reflect" : "words";
  write(mission, act(SPEC, play, { type, text: e.target.value }), transfer);
  return true;
}

/** An opened help panel is a support the brief will name. `toggle` does not bubble, so the view listens on the way down. */
export function bindCouncilSupports(mission) {
  const root = document.querySelector("[data-lp-root][data-lp-mission]");
  root?.addEventListener(
    "toggle",
    (e) => {
      const id = e.target.dataset?.lpSupport;
      if (!id || !e.target.open || id === "rehearsal" || id === "preset") return;
      const { play, transfer } = read();
      if (!play.supports.includes(id)) write(mission, act(SPEC, play, { type: "support", id }), transfer);
    },
    true,
  );
}

// Feature 8: PARTNER TALK LIVE — Structured Academic Talk (Think-Pair-Share, Interview, Jigsaw).
// Supports 1 shared device OR 2 devices via room code + turn-state-only sync.
// PRIVACY INVARIANT: Audio is NEVER transmitted — only turn state, role, checklist ticks, and time-on-task.

export const TALK_PROTOCOLS = Object.freeze([
  {
    id: "think-pair-share",
    titleEn: "Think-Pair-Share",
    titleEs: "Pensar-Conversar-Compartir",
    totalMinutes: 6,
    rounds: [
      { id: "r1", labelEn: "Partner A speaks · Partner B listens", speaker: "A", durationSec: 90 },
      { id: "r2", labelEn: "Partner B retells & adds on", speaker: "B", durationSec: 90 },
      { id: "r3", labelEn: "Partner B speaks · Partner A listens", speaker: "B", durationSec: 90 },
      { id: "r4", labelEn: "Swap & Retell together", speaker: "A", durationSec: 90 },
    ],
  },
  {
    id: "interview",
    titleEn: "Academic Interview",
    titleEs: "Entrevista Académica",
    totalMinutes: 6,
    rounds: [
      { id: "r1", labelEn: "Interviewer A asks · B explains", speaker: "B", durationSec: 120 },
      {
        id: "r2",
        labelEn: "Swap: Interviewer B asks · A explains",
        speaker: "A",
        durationSec: 120,
      },
      { id: "r3", labelEn: "Compare notes & summarize", speaker: "A", durationSec: 120 },
    ],
  },
  {
    id: "jigsaw",
    titleEn: "Jigsaw Expert Share",
    titleEs: "Rompecabezas de Expertos",
    totalMinutes: 6,
    rounds: [
      { id: "r1", labelEn: "Expert A teaches key idea", speaker: "A", durationSec: 120 },
      { id: "r2", labelEn: "Expert B teaches key idea", speaker: "B", durationSec: 120 },
      { id: "r3", labelEn: "Connect both ideas together", speaker: "A", durationSec: 120 },
    ],
  },
]);

export const LISTENER_CHECKLIST = Object.freeze([
  {
    id: "reason",
    en: "I heard a reason (because / so)",
    es: "Escuché una razón (porque / así que)",
  },
  {
    id: "example",
    en: "I heard a clear example or detail",
    es: "Escuché un ejemplo o detalle claro",
  },
  {
    id: "academic",
    en: "I heard a school vocabulary word",
    es: "Escuché una palabra de vocabulario escolar",
  },
  { id: "followup", en: "I asked a follow-up question", es: "Hice una pregunta de seguimiento" },
]);

export function createPartnerRoomState({
  roomCode = "",
  protocolId = "think-pair-share",
  prompt = "",
} = {}) {
  const protocol = TALK_PROTOCOLS.find((p) => p.id === protocolId) || TALK_PROTOCOLS[0];
  const code = (roomCode || Math.random().toString(36).slice(2, 6)).toUpperCase();
  return {
    roomCode: code,
    protocolId: protocol.id,
    prompt:
      prompt || "Explain how your observation supports your claim using 'because' and one example.",
    roundIndex: 0,
    turnCounts: { A: 0, B: 0 },
    secondsOnTask: { A: 0, B: 0 },
    checklistHits: [],
    audioTransmitted: false, // Hard invariant: always false
    completed: false,
    updatedAt: Date.now(),
  };
}

export function advancePartnerTurn(state, { elapsedSec = 90, checklistIds = [] } = {}) {
  const protocol = TALK_PROTOCOLS.find((p) => p.id === state.protocolId) || TALK_PROTOCOLS[0];
  const round = protocol.rounds[state.roundIndex];
  if (!round) return { ...state, completed: true, audioTransmitted: false };

  const speaker = round.speaker;
  const nextTurnCounts = { ...state.turnCounts, [speaker]: (state.turnCounts[speaker] || 0) + 1 };
  const nextSeconds = {
    ...state.secondsOnTask,
    [speaker]: (state.secondsOnTask[speaker] || 0) + Math.max(0, Number(elapsedSec) || 0),
  };
  const nextIndex = state.roundIndex + 1;
  const nextChecklist = [...new Set([...(state.checklistHits || []), ...checklistIds])];

  return {
    ...state,
    roundIndex: nextIndex,
    turnCounts: nextTurnCounts,
    secondsOnTask: nextSeconds,
    checklistHits: nextChecklist,
    audioTransmitted: false,
    completed: nextIndex >= protocol.rounds.length,
    updatedAt: Date.now(),
  };
}

/**
 * Lightweight turn-state-only room channel (BroadcastChannel for multi-tab/local testing,
 * optional WebSocket relay URL when deployed, never sending audio bytes).
 */
export function createTurnSyncChannel(roomCode, onState) {
  const channelName = `thelanguagepage:partner:${String(roomCode || "").toUpperCase()}`;
  const bc =
    typeof globalThis.BroadcastChannel === "function"
      ? new globalThis.BroadcastChannel(channelName)
      : null;
  if (bc && typeof onState === "function") {
    bc.onmessage = (ev) => {
      if (ev?.data && ev.data.audioTransmitted === false) onState(ev.data);
    };
  }
  return {
    broadcast(state) {
      // Strip any accidental audio fields before broadcasting
      const safe = {
        roomCode: state.roomCode,
        protocolId: state.protocolId,
        prompt: state.prompt,
        roundIndex: state.roundIndex,
        turnCounts: state.turnCounts,
        secondsOnTask: state.secondsOnTask,
        checklistHits: state.checklistHits,
        audioTransmitted: false,
        completed: Boolean(state.completed),
        updatedAt: Date.now(),
      };
      try {
        bc?.postMessage(safe);
      } catch {}
      return safe;
    },
    close() {
      try {
        bc?.close();
      } catch {}
    },
  };
}

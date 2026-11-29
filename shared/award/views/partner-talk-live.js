// Feature 8 View: PARTNER TALK LIVE
// Route: /access-practice-lab/partner-talk
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt } from "../event-log.js";
import {
  advancePartnerTurn,
  createPartnerRoomState,
  createTurnSyncChannel,
  LISTENER_CHECKLIST,
  TALK_PROTOCOLS,
} from "../partner-talk-engine.js";
import { ensureAwardStyles } from "../theme.js";

let activeRoom = createPartnerRoomState({ roomCode: "TALK" });

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const protocol = TALK_PROTOCOLS.find((p) => p.id === activeRoom.protocolId) || TALK_PROTOCOLS[0];
  const currentRound = protocol.rounds[activeRoom.roundIndex] || null;
  const viewMode = ctx.route?.tab || "student";

  const protocolBtns = TALK_PROTOCOLS.map(
    (p) =>
      `<button type="button" class="aw-btn ${p.id === protocol.id ? "aw-btn-primary" : ""}" data-protocol="${esc(p.id)}">${esc(p.titleEn)}</button>`,
  ).join("");

  const checksHtml = LISTENER_CHECKLIST.map(
    (c) => `<label style="display:flex;gap:0.5rem;align-items:center;margin:0.35rem 0">
      <input type="checkbox" data-check-id="${esc(c.id)}" ${activeRoom.checklistHits.includes(c.id) ? "checked" : ""}/>
      <span>${esc(c.en)} <span lang="es" style="color:var(--aw-ink-muted)">(${esc(c.es)})</span></span>
    </label>`,
  ).join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Partner Talk Live", "Charla en Pareja en Vivo") },
      ])}
      <h1>${T("Partner Talk Live", "Charla en Pareja en Vivo")}</h1>
      <p class="aw-notice">
        ${T(
          "Only turn state and checklist ticks sync across devices (Room Code: " +
            activeRoom.roomCode +
            "). Student audio stays on-device and is never transmitted.",
          "Solo se sincronizan los turnos y la lista de escucha. El audio de los estudiantes nunca se envía.",
        )}
      </p>

      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem">
        <a class="aw-btn ${viewMode === "student" ? "aw-btn-primary" : ""}" href="${BASE}/partner-talk?tab=student">Student Pair View</a>
        <a class="aw-btn ${viewMode === "teacher" ? "aw-btn-primary" : ""}" href="${BASE}/partner-talk?tab=teacher">Teacher Live Board</a>
        <span class="aw-pill">Room: ${esc(activeRoom.roomCode)}</span>
      </div>

      ${
        viewMode === "teacher"
          ? html`<section class="aw-card">
              <h2>Teacher Projection & Live Participation (No Audio)</h2>
              <p><strong>Prompt:</strong> ${esc(activeRoom.prompt)}</p>
              <div class="aw-grid">
                <div class="aw-card"><strong>Partner A</strong><p>Turns: ${activeRoom.turnCounts.A} · Time on task: ${activeRoom.secondsOnTask.A}s</p></div>
                <div class="aw-card"><strong>Partner B</strong><p>Turns: ${activeRoom.turnCounts.B} · Time on task: ${activeRoom.secondsOnTask.B}s</p></div>
                <div class="aw-card"><strong>Listener Moves Spotted</strong><p>${activeRoom.checklistHits.length} / ${LISTENER_CHECKLIST.length}</p></div>
              </div>
            </section>`
          : html`<section class="aw-card">
              <div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-bottom:0.75rem">${raw(protocolBtns)}</div>
              <p><strong>Discussion Prompt:</strong> ${esc(activeRoom.prompt)}</p>
              ${
                currentRound
                  ? html`<div class="aw-card" style="background:var(--aw-brand-soft)">
                      <span class="aw-pill">Round ${activeRoom.roundIndex + 1} of ${protocol.rounds.length} · ${currentRound.durationSec}s</span>
                      <h2 style="margin:0.4rem 0">${esc(currentRound.labelEn)}</h2>
                      <p><strong>Speaker Card:</strong> Partner ${esc(currentRound.speaker)} · <strong>Listener Card:</strong> Partner ${currentRound.speaker === "A" ? "B" : "A"}</p>
                    </div>
                    <h3>Listener Checklist</h3>
                    ${raw(checksHtml)}
                    <button type="button" class="aw-btn aw-btn-primary" id="pt-next-turn" style="margin-top:0.75rem">Complete Turn & Swap</button>`
                  : html`<div class="aw-card" style="background:var(--aw-good-soft)">
                      <h2>6-Minute Structured Talk Complete!</h2>
                      <p>Partner A: ${activeRoom.turnCounts.A} turns · Partner B: ${activeRoom.turnCounts.B} turns</p>
                      <button type="button" class="aw-btn" id="pt-restart">Start New Round</button>
                    </div>`
              }
            </section>`
      }
    </div>
  `;
}

export function mount(root, ctx) {
  const sync = createTurnSyncChannel(activeRoom.roomCode, (incoming) => {
    activeRoom = incoming;
    ctx.rerender();
  });

  root.querySelectorAll("[data-protocol]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeRoom = createPartnerRoomState({
        roomCode: activeRoom.roomCode,
        protocolId: btn.getAttribute("data-protocol"),
      });
      sync.broadcast(activeRoom);
      ctx.rerender();
    });
  });

  root.querySelector("#pt-next-turn")?.addEventListener("click", () => {
    const checked = [...root.querySelectorAll("[data-check-id]:checked")].map((el) =>
      el.getAttribute("data-check-id"),
    );
    activeRoom = advancePartnerTurn(activeRoom, { elapsedSec: 90, checklistIds: checked });
    sync.broadcast(activeRoom);
    logAttempt({
      itemId: `partner:${activeRoom.protocolId}:r${activeRoom.roundIndex}`,
      skills: ["ELD-SI.ARG.S.T3"],
      correct: true,
      scaffoldLevel: 3,
      durationMs: 90_000,
      source: "partner-talk",
    });
    ctx.rerender();
  });

  root.querySelector("#pt-restart")?.addEventListener("click", () => {
    activeRoom = createPartnerRoomState({
      roomCode: activeRoom.roomCode,
      protocolId: activeRoom.protocolId,
    });
    sync.broadcast(activeRoom);
    ctx.rerender();
  });
}

// Future Language Lab — the talk. A mission is a short written conversation: someone asks, the student answers in their
// own words, the listener says what reached them and asks for the one thing they still need, and the student tries again.
//
//   · The words that carried each idea are lit in the student's own message (wordsThatDidIt: the matcher that scores).
//   · The reply comes from lines written in advance (listeners.js). It never says more than the match can prove.
//   · Earlier messages stay on the page, so a student sees how the message grew.
//
// Key language uses: the listener's question sets the purpose (Narrate, Inform, Explain, Argue); nothing here grades.
// replyTo() is pure and tested in tools/future-language-talk.test.mjs.

import { html, icon, raw } from "../util.js";
import { parseLanguageActions, wordsThatDidIt } from "./action-engine.js";
import { renderArchetypePortraitSVG } from "./character-archetypes.js";
import { listenerFor } from "./listeners.js";

export const MAX_TURNS = 6;

/** Adds a tested message to the saved thread (no repeat of the same words twice in a row, newest last). */
export function addTurn(turns, text) {
  const t = String(text || "").trim();
  const list = Array.isArray(turns) ? turns.filter((x) => typeof x === "string") : [];
  if (!t || list[list.length - 1]?.trim() === t) return list;
  return [...list, t].slice(-MAX_TURNS);
}

/**
 * What the listener says back to a tested message: an ordered list of { kind, en, es }.
 *   got   an idea reached them            ask   the one thing they still need
 *   stop  the words say something that cannot work (the mission's own counter-evidence)
 *   done  they have everything            more  the ideas are there; the message is still very short
 * `before` is the list of concept ids they had already heard, so a revision gets an answer about what is new.
 */
export function replyTo(mission, evalRes, before = []) {
  const who = listenerFor(mission);
  if (!evalRes || evalRes.status === "empty") return [{ kind: "ask", ...who.open }];
  const mis = evalRes.actions?.misconceptions?.[0];
  if (mis)
    return [
      { kind: "stop", ...mis.modelCounterEvidence },
      { kind: "ask", ...mis.repairPrompt },
    ];
  const hits = (evalRes.actions?.triggeredActions || []).map((a) => a.id);
  const fresh = hits.filter((id) => !before.includes(id));
  const out = [];
  const heard = fresh.length ? fresh : hits.slice(-1);
  for (const id of heard.slice(-2)) if (who.concepts[id]) out.push({ kind: "got", ...who.concepts[id].got });
  if (evalRes.worldState === "resolved") {
    // One reaction and the last word: a finished talk should feel finished.
    return [...out.slice(-1), { kind: "done", ...who.done }];
  }
  const miss = evalRes.actions?.missingActions?.[0];
  if (miss && who.concepts[miss.id]) {
    if (!out.length)
      out.push({ kind: "none", en: "Thank you. I still do not have what I need.", es: "Gracias. Todavía no tengo lo que necesito." });
    out.push({ kind: "ask", ...who.concepts[miss.id].ask });
    return out;
  }
  const pending = evalRes.simulation?.pending;
  if (pending) out.push({ kind: "ask", en: pending.en, es: pending.es });
  else out.push({ kind: "more", en: "I think I see. Can you tell me a little more?", es: "Creo que entiendo. ¿Me cuentas un poco más?" });
  return out;
}

/** The student's message with the words that carried an idea lit. Text only: every part is escaped by html``. */
export function litMessage(text, mission) {
  const src = String(text || "");
  const spans = wordsThatDidIt(src, mission.rubric?.contentConcepts || []);
  const out = [];
  let at = 0;
  for (const [a, b] of spans) {
    if (a > at) out.push(src.slice(at, a));
    out.push(html`<mark class="fl-lit">${src.slice(a, b)}</mark>`);
    at = b;
  }
  out.push(src.slice(at));
  return out;
}

/** The whole reply as one plain string (for the announcement and Listen). */
export function replyText(lines, pick) {
  return lines.map((l) => pick(l.en, l.es)).join(" ");
}

const idsIn = (text, mission) => (text ? parseLanguageActions(text, mission).triggeredActions.map((a) => a.id) : []);

/**
 * The talk for a mission.
 * @param {{ I: object, evalRes: object|null, turns: string[], ownPortrait?: boolean }} o
 *   ownPortrait: false when the stage already shows this listener full size (encounters), so the head is a small still.
 */
export function talkHTML(mission, { I, evalRes = null, turns = [], ownPortrait = true }) {
  const who = listenerFor(mission);
  const mood = evalRes?.characterMood || "curious";
  const last = evalRes ? turns[turns.length - 1] || "" : "";
  const older = evalRes ? turns.slice(0, -1) : [];
  const before = older.length ? idsIn(older[older.length - 1], mission) : [];
  const reply = evalRes ? replyTo(mission, evalRes, before) : [];
  const spoken = reply.map((l) => l.en).join(" ");
  const heard = new Set((evalRes?.actions?.triggeredActions || []).map((a) => a.id));
  const known = (mission.rubric?.contentConcepts || []).filter((c) => heard.has(c.id));
  const total = mission.rubric?.contentConcepts?.length || 0;
  const mine = (text) => html`<li class="fl-turn is-me">
    <span class="fl-turn-who">${I.T("You", "Tú")}</span>
    <p dir="auto">${litMessage(text, mission)}</p>
  </li>`;
  return html`<section class="fl-talk" aria-labelledby="flTalkTitle" data-fl-talk data-state="${evalRes?.worldState || "open"}">
    <div class="fl-talk-head fl-char-strip">
      ${renderArchetypePortraitSVG(who, mood, 72, { host: ownPortrait })}
      <div class="fl-char-bubble">
        <h2 id="flTalkTitle">${who.name}</h2>
        <p>${I.T(who.roleEn, who.roleEs)}</p>
      </div>
    </div>
    <ol class="fl-turns">
      <li class="fl-turn is-them fl-turn--open">
        <p>${I.T(who.open.en, who.open.es)}</p>
        <button type="button" class="fl-turn-hear" data-fl-speak="${who.open.en}">
          ${icon("volume")}<span class="visually-hidden">${I.S(`Listen to ${who.name}`, `Escucha a ${who.name}`)}</span>
        </button>
      </li>
      ${
        older.length
          ? html`<li class="fl-turn-older">
              <details>
                <summary>${older.length === 1 ? I.T("See your earlier message", "Ver tu mensaje anterior") : I.T(`See your ${older.length} earlier messages`, `Ver tus ${older.length} mensajes anteriores`)}</summary>
                <ol class="fl-turns">${older.map(mine)}</ol>
              </details>
            </li>`
          : ""
      }
      ${last ? mine(last) : ""}
      ${
        reply.length
          ? html`<li class="fl-turn is-them fl-turn--reply" data-fl-reply>
              <div class="fl-live-say" aria-live="polite">
                <p>${reply.map((l, i) => html`${i ? " " : ""}<span class="fl-say fl-say--${l.kind}">${I.T(l.en, l.es)}</span>`)}</p>
              </div>
              <button type="button" class="fl-turn-hear" data-fl-speak="${spoken}">
                ${icon("volume")}<span class="visually-hidden">${I.S("Listen to the answer", "Escuchar la respuesta")}</span>
              </button>
            </li>`
          : ""
      }
    </ol>
    ${
      evalRes && total
        ? html`<div class="fl-known">
            <p>${I.T(`${who.name} has ${known.length} of ${total} ideas`, `${who.name} tiene ${known.length} de ${total} ideas`)}</p>
            <ul>${known.map((c) => html`<li>✓ ${I.T(c.label.en, c.label.es)}</li>`)}${raw('<li class="is-missing" aria-hidden="true">?</li>'.repeat(total - known.length))}</ul>
          </div>`
        : ""
    }
    <p class="fl-talk-note">${I.T(
      `${who.name} is a made-up character. The answers were written before you came.`,
      `${who.name} es un personaje inventado. Las respuestas se escribieron antes de que llegaras.`,
    )}</p>
  </section>`;
}

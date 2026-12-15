// "Narrate your text" on the preview account page. Shown only when the server has narration on (config.narration)
// and GET me lists the narration capability. The server decides everything: voice, allowance, what text it accepts.
// The browser's own voice is always offered as the free alternative: it never calls the server and counts nothing.
import { esc, t } from "../ui.js";
import { send } from "./acct-api.js";

/** The server's cap (functions/_lib/workspace/narration.js MAX_CHARS); the server enforces it. */
export const MAX_CHARS = 400;
/** What the teacher typed and the last recording, kept here because the page redraws after every action. */
export const narr = { text: "", locale: "en", hash: "" };

export const narrationVisible = (config, me) =>
  Boolean(config?.narration && me?.signedIn && me.capabilities?.includes("narration"));

/** The card, or "". */
export function narration(me, ui) {
  if (!narrationVisible(ui.config, me)) return "";
  const langs = ["en", "es"]
    .map(
      (code) =>
        `<option value="${code}"${code === narr.locale ? " selected" : ""}>${esc(t(`ss.acct.bun.lang.${code}`))}</option>`,
    )
    .join("");
  const player = narr.hash
    ? `<p><audio controls preload="none" src="/api/workspace/narrate/${esc(narr.hash)}" aria-label="${esc(t("ss.acct.nar.audio"))}"></audio></p><p class="muted">${esc(t("ss.acct.nar.private"))}</p>`
    : "";
  return `<section class="card acct-card" aria-labelledby="acct-nar-h"><h2 id="acct-nar-h" tabindex="-1">${esc(t("ss.acct.nar.title"))}</h2>
<p>${esc(t("ss.acct.nar.body"))}</p>
<div class="field"><label for="acct-nar-text">${esc(t("ss.acct.nar.label"))}</label><textarea id="acct-nar-text" data-narr="text" rows="6" maxlength="${MAX_CHARS}" aria-describedby="acct-nar-hint">${esc(narr.text)}</textarea><span class="hint" id="acct-nar-hint">${esc(t("ss.acct.nar.hint", { n: MAX_CHARS.toLocaleString() }))}</span></div>
<div class="field"><label for="acct-nar-lang">${esc(t("ss.acct.nar.lang"))}</label><select id="acct-nar-lang" data-narr="locale">${langs}</select></div>
<div class="btn-row"><button type="button" class="btn" data-act="narrate" data-focus="narrate">${esc(t("ss.acct.nar.make"))}</button></div>
<p><button type="button" class="btn ghost small" data-act="speak" data-focus="speak">${esc(t("ss.acct.nar.browser"))}</button></p>
${player}</section>`;
}

/** A field in the card changed. */
export function typed(target) {
  const key = target.dataset.narr;
  if (key === "text") narr.text = target.value.slice(0, MAX_CHARS);
  if (key === "locale" && ["en", "es"].includes(target.value)) narr.locale = target.value;
}

/** Ask the server for a recording. Resolves {ok, said} or {ok: false, error}. */
export async function makeAudio() {
  const text = narr.text.trim();
  if (!text) return { ok: false, error: "narration-empty" };
  const answer = await send("narrate", { text, locale: narr.locale });
  if (!answer.ok) return answer;
  narr.hash = answer.hash;
  return { ok: true, said: "ss.acct.nar.ready" };
}

/** The browser's own voice: no server call, no allowance. */
export function speakHere() {
  const text = narr.text.trim();
  if (!text) return { ok: false, error: "narration-empty" };
  if (!("speechSynthesis" in globalThis)) return { ok: false, error: "no-browser-voice" };
  speechSynthesis.cancel();
  const say = new SpeechSynthesisUtterance(text);
  say.lang = narr.locale === "es" ? "es-US" : "en-US";
  speechSynthesis.speak(say);
  return { ok: true, said: "ss.acct.nar.speaking" };
}

// Narration: one recording per week and language, holding its five episodes; `b` is the byte range of this episode and
// `m` the time of every line in it. When a recording is missing or cannot
// play (offline), the device voice reads the same words. Nothing plays until the learner asks for sound.
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE } from "../util.js";

let audio = null;
let turn = 0;
let timer = 0;
let loaded = { key: "", url: "" };

/** Only this episode's part of the week file. A server that ignores Range sends the whole file, and it is cut here. */
async function recording(rec) {
  const key = `${rec.f}:${rec.b[0]}`;
  if (loaded.key === key) return loaded.url;
  const [from, to] = rec.b;
  const r = await fetch(`${BASE}/content/city/audio/${rec.f}`, { headers: { Range: `bytes=${from}-${to - 1}` } });
  if (!r.ok) throw new Error(`narration ${r.status}`);
  const data = await r.arrayBuffer();
  const part = r.status === 206 ? data : data.slice(from, to);
  if (part.byteLength !== to - from) throw new Error("narration is incomplete");
  if (loaded.url) URL.revokeObjectURL(loaded.url);
  loaded = { key, url: URL.createObjectURL(new Blob([part], { type: "audio/mpeg" })) };
  return loaded.url;
}

export function hush() {
  turn++;
  clearInterval(timer);
  audio?.pause();
  stopSpeech();
  document.documentElement.removeAttribute("data-bc-talking");
}
/** Frees the recording when the learner leaves the Path. */
export function dropVoice() {
  hush();
  if (audio) {
    audio.removeAttribute("src");
    audio.load();
    audio = null;
  }
  if (loaded.url) URL.revokeObjectURL(loaded.url);
  loaded = { key: "", url: "" };
}
const talking = (on) => document.documentElement.toggleAttribute("data-bc-talking", on);

async function playLine(ep, lang, key, mine) {
  const rec = ep.audio?.[lang];
  const mark = rec?.m?.[key];
  if (!mark) return false;
  try {
    const src = await recording(rec);
    if (mine !== turn) return true;
    audio ||= new Audio();
    if (audio.src !== src) {
      audio.src = src;
      audio.preload = "auto";
    }
    if (audio.readyState < 1)
      await new Promise((ok, no) => {
        audio.addEventListener("loadedmetadata", ok, { once: true });
        audio.addEventListener("error", no, { once: true });
      });
    if (mine !== turn) return true;
    audio.currentTime = mark[0];
    await audio.play();
  } catch {
    return mine !== turn; // a newer line took over, or the recording failed and the device voice reads it
  }
  return new Promise((done) => {
    clearInterval(timer);
    timer = setInterval(() => {
      if (mine === turn && audio && audio.currentTime < mark[1] && !audio.ended && !audio.paused) return;
      clearInterval(timer);
      if (mine === turn) audio?.pause();
      done(true);
    }, 40);
  });
}

/**
 * Reads lines one after another. `lines` = [{ key, text: [en, es] }]; `lang` = "en" | "es". `onLine(key)` marks the line
 * being read. Resolves true when all of it was heard, false when something else started or the learner stopped it.
 */
export async function say(ep, lines, lang = "en", onLine) {
  hush();
  const mine = turn;
  talking(true);
  for (const line of lines) {
    if (mine !== turn) return false;
    onLine?.(line.key);
    const played = await playLine(ep, lang, line.key, mine);
    if (mine !== turn) return false;
    if (!played) await speak([line.text[lang === "es" ? 1 : 0].replace(/_{2,}/g, "…")], { lang: lang === "es" ? "es-US" : "en-US" });
  }
  if (mine !== turn) return false;
  onLine?.("");
  talking(false);
  return true;
}

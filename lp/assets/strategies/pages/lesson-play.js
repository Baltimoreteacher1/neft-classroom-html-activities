// A student's lesson page. The lesson comes from the page itself (a ready-made lesson), or from the part of the link
// after #l=, which browsers never send to a server. Work stays on this device.
import { $, decodeShare, readJson, store, uiLang } from "../../lib.js";
import { play } from "../lesson/player.js";
import { cleanStudent, LESSON_VERSION } from "../lesson/schema.js";
import { speaker } from "../lesson/strings.js";

const root = $("[data-lesson]");
const lang = () => (uiLang() === "es" ? "es" : "en");
const storage = {
  get: (k) => store.get(k),
  set(k, v) {
    store.set(k, v);
    return store.get(k) !== null && !(k in store._memory);
  },
  remove: (k) => store.remove(k),
};
let player = null;

function message(key) {
  player?.stop();
  player = null;
  const p = document.createElement("p");
  p.className = "note amber";
  p.setAttribute("role", "alert");
  p.textContent = speaker(lang())(key);
  root.replaceChildren(p);
}
async function open() {
  const code = /^#l=(.+)$/.exec(location.hash)?.[1];
  const raw = code ? await decodeShare(code) : readJson("lesson-data");
  if (!raw) return message(code ? "badLink" : "noLesson");
  if (Number(raw.v) > LESSON_VERSION) return message("oldLink");
  const lesson = cleanStudent(raw);
  if (!lesson) return message("badLink");
  const title = document.querySelector("[data-lesson-name]");
  if (title && code) title.textContent = lesson.title.en;
  const others = $("[data-lesson-others]");
  if (others) others.hidden = Boolean(code);
  const home = $("[data-lesson-family]");
  if (home) {
    home.hidden = !lesson.family.en;
    for (const p of home.querySelectorAll("[data-family-text]")) p.textContent = lesson.family[p.lang] || "";
  }
  player?.stop();
  player = play(root, lesson, { lang: lang(), storage });
}
open();
addEventListener("hashchange", open);
document.addEventListener("lp:lang", () => player?.setLang(lang()));

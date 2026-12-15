// Entry of a downloaded lesson: the same player as the site, with the lesson inside the file and no network at all.
import { play } from "../../../lp/assets/strategies/lesson/player.js";
import { cleanStudent } from "../../../lp/assets/strategies/lesson/schema.js";
import { speaker } from "../../../lp/assets/strategies/lesson/strings.js";

const memory = new Map();
const storage = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(`lp:${k}`));
    } catch {
      return memory.get(k) ?? null;
    }
  },
  set(k, v) {
    memory.set(k, v);
    try {
      localStorage.setItem(`lp:${k}`, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  remove(k) {
    memory.delete(k);
    try {
      localStorage.removeItem(`lp:${k}`);
    } catch {}
  },
};
const lesson = cleanStudent(JSON.parse(document.getElementById("lesson").textContent));
const root = document.getElementById("app");
let lang = document.documentElement.dataset.start === "es" ? "es" : "en";
if (!lesson) root.textContent = speaker(lang)("badLink");
else {
  const player = play(root, lesson, {
    lang,
    storage,
    host: { base: "https://thelanguagepage.com" },
  });
  const b = document.getElementById("lang");
  const label = () => {
    b.textContent = lang === "es" ? "English" : "Español";
    b.lang = lang === "es" ? "en" : "es";
  };
  label();
  b.addEventListener("click", () => {
    lang = lang === "es" ? "en" : "es";
    label();
    player.setLang(lang);
  });
}

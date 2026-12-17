// "See it in action": about a minute of the real Scene Stage, played for a visitor who is deciding whether the site is
// worth their time. Every picture, hint and message below comes from the code and content a student gets; only the
// captions are written here. Under calm or reduced motion it never starts by itself and steps through as stills.
import { motionOK } from "/access-practice-lab/src/engage/motion.js";
import { makeI18n } from "/access-practice-lab/src/i18n.js";
import { applyMove, emptyAnswer } from "/access-practice-lab/src/scene-stage/answer.js";
import { loadScene } from "/access-practice-lab/src/scene-stage/index.js";
import { createStage } from "/access-practice-lab/src/scene-stage/stage.js";
import { speak, stop as hush } from "/access-practice-lab/src/speech.js";
import { ensureStylesheet } from "/access-practice-lab/src/util.js";

const MAP = { id: "g35-l2-b-map-directions", path: "Listening/B/g35-l2-b-map-directions?grades=3-5", who: "Listening, grades 3–5" };
const WATER = { id: "68c-s-water-filter-explain", path: "Speaking/C/68c-s-water-filter-explain?grades=6-8", who: "Speaking, grades 6–8" };
const PARK = { id: "g35-w-a-park-scene", path: "Writing/A/g35-w-a-park-scene?grades=3-5", who: "Writing, grades 3–5" };

/** One beat: the caption, an optional move (`wrong` when the page sends it back) and how long it stays. `step` names
 *  the sentence of the activity's own script that the student hears at that point. */
export const BEATS = [
  { scene: MAP, ms: 5500, say: "A student hears directions, one sentence at a time, and walks the route." },
  { scene: MAP, ms: 6500, step: 0, move: { spot: "east" }, wrong: true, say: "A wrong turn. The page asks a question and lets the student try again." },
  { scene: MAP, ms: 4500, step: 0, move: { spot: "west" }, say: "Second try. The student sees what “turn left” means." },
  { scene: MAP, ms: 4500, step: 1, move: { spot: "bakery" }, say: "Each sentence gets its own move." },
  { scene: MAP, ms: 4500, step: 2, move: { spot: "north" }, say: "The picture shows where the words lead." },
  { scene: MAP, ms: 6000, step: 3, move: { spot: "corner" }, say: "Arrived. Next comes the activity’s own question, and that answer is the one that counts." },
  { scene: WATER, ms: 5000, say: "In grades 6–8 the same idea carries science. Which layer stops what?" },
  { scene: WATER, ms: 4000, move: { piece: "leaves", spot: "gravel" }, say: "The student places each thing, then has something to explain." },
  { scene: WATER, ms: 3600, move: { piece: "dirt", spot: "sand" }, say: "Every right move gives a reason the student can use when speaking." },
  { scene: PARK, ms: 3600, move: { piece: "girl", spot: "swing" }, say: "For writing, the student builds a scene first." },
  { scene: PARK, ms: 3600, move: { piece: "dog", spot: "pond" }, say: "There is no wrong park. What happens depends on the place." },
  { scene: PARK, ms: 4500, move: { piece: "grandma", spot: "tree" }, say: "Now there are three things to write about." },
  { scene: MAP, solo: true, ms: 6500, step: 0, move: { spot: "east" }, say: "On my own: the same task with no hints, no names and no verdict. You see what the student can do alone." },
];
export const TOTAL_MS = BEATS.reduce((n, b) => n + b.ms, 0);

/** What the scene already shows when beat `n` begins, so Back and Next land on the right picture. */
export function answerBefore(d, n) {
  let a = emptyAnswer(d);
  for (let i = n - 1; i >= 0 && BEATS[i].scene === BEATS[n].scene && BEATS[i].solo === BEATS[n].solo; i--) {
    /* walk back to the first beat of this scene */
    if (i === 0 || BEATS[i - 1].scene !== BEATS[n].scene || BEATS[i - 1].solo !== BEATS[n].solo) {
      for (let j = i; j < n; j++) if (BEATS[j].move && !BEATS[j].wrong) a = applyMove(d, a, BEATS[j].move);
      break;
    }
  }
  return a;
}

export function mountSeeIt(root, { onClose }) {
  const $ = (s) => root.querySelector(s);
  const I = makeI18n("en");
  const els = { stage: $("[data-see-stage]"), who: $("[data-see-who]"), say: $("[data-see-say]"), heard: $("[data-see-heard]"), n: $("[data-see-n]"), play: $("[data-see-play]"), sound: $("[data-see-sound]"), again: $("[data-see-again]"), back: $("[data-see-back]"), next: $("[data-see-next]"), link: $("[data-see-try]"), live: $("[data-see-live]"), bar: $("[data-see-bar]") };
  let n = 0;
  let playing = false;
  let sound = false; // never on until the person asks, and off again next time
  let stage = null;
  let shown = "";
  let timer = 0;
  let token = 0;
  let onPage = ""; // what the stage tells a screen reader about the last move

  const controls = () => {
    els.play.textContent = playing ? "Pause" : "Play";
    els.sound.setAttribute("aria-pressed", String(sound));
    els.sound.textContent = sound ? "Sound on" : "Sound off";
    els.back.disabled = n === 0;
    els.next.disabled = n === BEATS.length - 1;
  };
  const halt = () => {
    clearTimeout(timer);
    hush();
  };
  function wait(mine, spoken) {
    const b = BEATS[n];
    const min = new Promise((r) => (timer = setTimeout(r, b.ms)));
    Promise.all([min, spoken]).then(() => {
      if (mine !== token || !playing) return;
      if (n < BEATS.length - 1) return show(n + 1);
      playing = false;
      controls();
    });
  }
  async function show(i) {
    const mine = ++token;
    halt();
    n = i;
    const b = BEATS[n];
    const d = await loadScene(b.scene.id);
    await ensureStylesheet("scene-stage.css");
    if (mine !== token) return;
    const key = `${b.scene.id}|${b.solo}|${JSON.stringify(answerBefore(d, n))}`;
    if (shown !== key) {
      stage?.destroy();
      stage = createStage(els.stage, { scene: d, set: d.setArt, I, root: "/access-practice-lab", solo: b.solo, answer: answerBefore(d, n), say: (m) => (onPage = m) });
    }
    els.stage.parentElement.classList.toggle("has-tray", Boolean(d.pieces));
    const heard = b.step === undefined ? "" : d.steps[b.step].hear;
    els.who.textContent = b.solo ? `${b.scene.who}, on my own` : b.scene.who;
    els.say.textContent = b.say;
    els.heard.hidden = !heard;
    els.heard.querySelector("span").textContent = heard ? `“${heard}”` : "";
    els.n.textContent = `${n + 1} of ${BEATS.length}`;
    els.bar.style.transform = `scaleX(${(n + 1) / BEATS.length})`;
    els.link.href = `/access-practice-lab/${b.scene.path}&mode=${b.solo ? "independent" : "supported"}`;
    controls();
    if (b.move) stage.act(b.move);
    shown = n + 1 < BEATS.length ? `${b.scene.id}|${b.solo}|${JSON.stringify(stage.answer)}` : "";
    els.live.textContent = `${b.say} ${heard ? `The student hears: ${heard}` : ""} ${b.move ? `On the page: ${onPage}` : ""}`;
    const spoken = sound && playing && heard ? Promise.race([speak(heard, { rate: 0.95 }), new Promise((r) => setTimeout(r, 12000))]).catch(() => {}) : null;
    if (playing) wait(mine, spoken);
  }
  const play = (on) => {
    playing = on;
    if (!on) {
      token++;
      halt();
      controls();
    } else show(n === BEATS.length - 1 ? 0 : n);
  };
  const step = (i) => {
    playing = false;
    show(Math.max(0, Math.min(BEATS.length - 1, i)));
  };
  function close() {
    token++;
    playing = false;
    halt();
    stage?.destroy();
    stage = null;
    shown = "";
    sound = false;
    root.hidden = true;
    onClose?.();
  }
  els.play.onclick = () => play(!playing);
  els.again.onclick = () => {
    n = 0;
    shown = "";
    playing = motionOK();
    show(0);
  };
  els.back.onclick = () => step(n - 1);
  els.next.onclick = () => step(n + 1);
  els.sound.onclick = () => {
    sound = !sound;
    controls();
    if (!sound) return hush();
    const b = BEATS[n];
    if (b.step !== undefined) loadScene(b.scene.id).then((d) => sound && speak(d.steps[b.step].hear, { rate: 0.95 }));
  };
  $("[data-see-skip]").onclick = close;
  document.addEventListener("visibilitychange", () => document.hidden && playing && play(false));
  // The deck's own keys (arrows, space, letters) must not move the tour behind this panel.
  root.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const all = [...root.querySelectorAll("button:not(:disabled), a[href]")].filter((x) => !x.closest("[inert]"));
    const edge = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge || !all.includes(document.activeElement)) {
      e.preventDefault();
      (e.shiftKey ? all.at(-1) : all[0]).focus();
    }
  });
  return {
    open() {
      root.hidden = false;
      n = 0;
      shown = "";
      playing = motionOK();
      els.play.focus({ preventScroll: true });
      root.scrollTop = 0;
      return show(0);
    },
    close,
  };
}

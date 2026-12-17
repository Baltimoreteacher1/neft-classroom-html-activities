// The Class Quest on a page: the harbor, the meter with its four milestones, and one sentence about what comes next.
// Used on My class and on the big screen. It knows class totals only, and never says who added or who did not.
import { isQuest, QUEST_STEPS } from "../../../shared/class-platform/contract.js";
import { animate, burst, motionOK, pop } from "../engage/motion.js";
import { playSound } from "../engage/sound.js";
import { applyTokens, TOKENS } from "../engage/tokens.js";
import { announce, BASE, ensureStylesheet, html, icon, safeJson, storage, toHtml } from "../util.js";
import { sceneSVG, setScene } from "./scene.js";
import { KINDS, nextLine, PARTS, percentOf, reachedSteps, weekText } from "./text.js";

/** What this device has already shown, so a milestone is celebrated once and the meter moves on from there. */
const SEEN = "accessPracticeLabLocal:v1:questSeen";

export function mountQuest(host, { I, big = false }) {
  const S = I.S;
  let shown = null; // { key, value } currently on the page
  let raf = 0;

  const draw = (goal, code) => {
    host.innerHTML = toHtml(html`<section class="cq${big ? " is-big" : ""}" aria-labelledby="cqT" data-cq>
      <div class="cq-stage" data-cq-stage></div>
      <div class="cq-info">
        <div class="cq-words">
          <p class="cq-kicker">${I.T("Class quest", "Misión de la clase")}<span data-cq-week></span></p>
          ${big ? html`<h1 id="cqT" tabindex="-1">${goal.label || S("Fill the harbor", "Llena el puerto")}</h1>` : html`<h2 id="cqT">${goal.label || I.T("Fill the harbor", "Llena el puerto")}</h2>`}
        </div>
        <p class="cq-count"><strong data-cq-value></strong> <span>${I.T(`of ${goal.target} ${KINDS[goal.metric].count[0]}`, `de ${goal.target} ${KINDS[goal.metric].count[1]}`)}</span></p>
        <div class="cq-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${goal.target}" aria-labelledby="cqT" data-cq-meter>
          <span class="cq-fill" data-cq-fill></span>${QUEST_STEPS.map((s) => html`<span class="cq-mark" data-cq-mark="${s}" style="left:${s}%">${icon("check")}<b>${s}%</b></span>`)}
        </div>
        <p class="cq-next" data-cq-next></p>
        <div class="cq-do"><button type="button" class="btn cq-replay" data-cq-replay hidden>${icon("replay")}${I.T("Play it again", "Ver otra vez")}</button>
          ${big || !code ? "" : html`<a class="btn" href="${BASE}/class/quest?code=${code}">${I.T("Show on the big screen", "Mostrar en pantalla grande")}</a>`}</div>
      </div>
    </section>`);
    host.querySelector("[data-cq-stage]").innerHTML = sceneSVG(big ? "cqb" : "cq");
    const [from, to] = weekText(goal.week, S("en", "es"));
    host.querySelector("[data-cq-week]").textContent = ` · ${from} – ${to}`;
    host.querySelector("[data-cq-replay]").onclick = () => celebrate(true);
  };

  /** Puts one value on every part of the panel. */
  function paint(goal, value) {
    const now = { ...goal, value };
    const steps = reachedSteps(now);
    const percent = percentOf(now);
    setScene(host.querySelector(".cq-scene"), percent, steps);
    host.querySelector("[data-cq-value]").textContent = String(Math.round(value));
    host.querySelector("[data-cq-fill]").style.width = `${percent}%`;
    for (const m of host.querySelectorAll("[data-cq-mark]")) m.classList.toggle("is-in", steps.includes(Number(m.dataset.cqMark)));
    return steps;
  }

  function celebrate(again = false) {
    const root = host.querySelector(".cq-scene");
    root.classList.remove("is-party");
    void root.getBoundingClientRect();
    root.classList.add("is-party");
    playSound("complete");
    burst(host.querySelector("[data-cq-value]"), { count: 22 });
    if (again) announce(S("The harbor is full. The lighthouse is on!", "El puerto está lleno. ¡El faro está encendido!"), { toast: false });
  }

  function update(goal, code = "") {
    if (!isQuest(goal)) {
      cancelAnimationFrame(raf);
      host.replaceChildren();
      shown = null;
      return;
    }
    const key = `${goal.metric}@${goal.week}@${goal.target}@${goal.label}`;
    const seen = safeJson(storage.get(SEEN), null);
    const fresh = shown?.key !== key;
    const from = fresh ? (seen?.key === key && Number.isInteger(seen.value) ? Math.min(seen.value, goal.value) : 0) : shown.value;
    if (!fresh && shown.value === goal.value) return;
    if (fresh) draw(goal, code);
    shown = { key, value: goal.value };
    storage.set(SEEN, JSON.stringify(shown));
    cancelAnimationFrame(raf);

    const before = reachedSteps({ ...goal, value: from });
    const steps = reachedSteps(goal);
    const won = steps.filter((s) => !before.includes(s));
    const meter = host.querySelector("[data-cq-meter]");
    meter.setAttribute("aria-valuenow", String(Math.min(goal.value, goal.target)));
    meter.setAttribute("aria-valuetext", `${goal.value} ${S("of", "de")} ${goal.target} ${S(...KINDS[goal.metric].count)}`);
    host.querySelector("[data-cq-next]").textContent = nextLine(S, goal);
    host.querySelector("[data-cq-replay]").hidden = !steps.includes(100);
    const finish = () => {
      paint(goal, goal.value);
      if (won.length) {
        const top = won[won.length - 1];
        announce(S(...PARTS[top].done), { toast: false });
        pop(host.querySelector(`[data-cq-mark="${top}"] svg`));
        if (top === 100) celebrate();
        else playSound("stamp");
      }
    };
    if (from === goal.value || !motionOK()) return finish();
    paint(goal, from);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / TOKENS.time.scene);
      if (t >= 1) return finish();
      const had = host.querySelectorAll(".cq-part.is-in").length;
      paint(goal, from + (goal.value - from) * (1 - (1 - t) ** 3));
      const parts = host.querySelectorAll(".cq-part.is-in");
      if (parts.length > had) animate(parts[parts.length - 1], [{ opacity: 0.2 }, { opacity: 1 }], { time: "reveal" });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  applyTokens();
  const ready = ensureStylesheet("class-quests.css");
  return {
    update: (goal, code) => ready.then(() => update(goal, code)),
    unmount: () => cancelAnimationFrame(raf),
  };
}

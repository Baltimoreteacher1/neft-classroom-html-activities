// Play feel shared by every Game Room game: the learner's buddy, stars that fill a treasure chest, steps on
// the adventure map and − / + beside sliders. It only listens to the answers games already report; it never
// grades or changes a game.
import { buddySvg } from "./buddy.js";
import { mapPosition } from "./game-map.js";
import { t } from "./i18n.js";
import { celebrate, loadRewards, saveRewards } from "./rewards.js";
import { profiles } from "./school-tools.js";
import { chime } from "./sounds.js";

export const CHEST_SIZE = 5;
// What is in the chest: just for fun, so it never touches coins (those are one per star).
const TREASURES = [
  () => `🧭 ${t("A golden compass!")}`,
  () => `🐉 ${t("A dragon egg!")}`,
  () => `🗺️ ${t("A secret map!")}`,
  () => `👑 ${t("A tiny crown!")}`,
  () => `🔭 ${t("A star telescope!")}`,
  () => `🦜 ${t("A talking parrot!")}`,
];
const CHEERS = [() => t("Nice!"), () => t("You got it!"), () => t("Great thinking!"), () => t("Yes!")];

export function mountJuice(container, { help = "" } = {}) {
  const doc = container.ownerDocument;
  const start = loadRewards();
  const learner = profiles().active;
  let streak = 0;
  let gained = 0;
  let pending = null;

  const dock = doc.createElement("div");
  dock.className = "gj-dock";
  dock.innerHTML = `<span class="gj-buddy" aria-hidden="true"></span>
    <span class="gj-mid"><span class="gj-say" aria-hidden="true">${t("You've got this!")}</span>
    <span class="gj-stars" role="img" hidden></span></span>
    ${help ? `<button type="button" class="gj-help" aria-expanded="false" aria-label="${t("How to play")}">?</button>
    <p class="gj-how" hidden></p>` : ""}`;
  container.before(dock);
  const say = dock.querySelector(".gj-say");
  const face = dock.querySelector(".gj-buddy");
  const stars = dock.querySelector(".gj-stars");
  if (help) {
    const how = dock.querySelector(".gj-how");
    how.textContent = help;
    const button = dock.querySelector(".gj-help");
    button.addEventListener("click", () => {
      how.hidden = !how.hidden;
      button.setAttribute("aria-expanded", String(!how.hidden));
    });
  }
  const draw = (mood) => {
    face.innerHTML = buddySvg({ ...start.buddy, mood });
    const filled = gained % CHEST_SIZE || (gained ? CHEST_SIZE : 0);
    stars.textContent = `${"★".repeat(filled)}${"☆".repeat(CHEST_SIZE - filled)} ${filled === CHEST_SIZE ? "🎁" : "📦"}`;
    stars.setAttribute("aria-label", t("{a} of {b} stars toward the treasure chest", { a: filled, b: CHEST_SIZE }));
  };
  draw("happy");

  // Some games keep their own copy of the rewards record and save it later, so write the totals, not "+1".
  const persist = () => {
    // Never write one learner's steps onto another, or back after "reset all progress".
    if (!gained || profiles().active !== learner) return;
    const data = loadRewards();
    if (data.journey < start.journey) return;
    data.journey = Math.max(data.journey, start.journey + gained);
    saveRewards(data);
  };

  const settle = () => {
    const right = pending;
    pending = null;
    if (!dock.isConnected) return;
    stars.hidden = false;
    if (!right) {
      streak = 0;
      say.textContent = `💪 ${t("Keep going. Try again!")}`;
      draw("think");
      return;
    }
    streak += 1;
    gained += 1;
    const chest = gained % CHEST_SIZE === 0;
    persist();
    const at = mapPosition(start.journey + gained);
    const cheer = CHEERS[(gained - 1) % CHEERS.length]();
    say.textContent = chest
      ? `🎁 ${TREASURES[(Math.floor((start.journey + gained) / CHEST_SIZE) - 1) % TREASURES.length]()}`
      : at.done === 0
        ? `${at.here.icon} ${t("You reached {place}!", { place: at.here.name })}`
        : streak > 1
          ? `🔥 ${t("{n} in a row", { n: streak })} · ${cheer}`
          : `⭐ ${cheer}`;
    draw("cheer");
    if (chest || at.done === 0 || streak === 3) celebrate(container);
    else chime("good");
  };
  // One answer can be reported twice (fact record and evidence), so both land in one result.
  const answered = (right) => {
    if (pending === null) queueMicrotask(settle);
    pending = pending === false ? false : Boolean(right);
  };

  const stepper = (input, direction) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "gj-step";
    button.textContent = direction < 0 ? "−" : "+";
    const name = input.getAttribute("aria-label") || input.labels?.[0]?.textContent.trim() || "";
    button.setAttribute("aria-label", `${direction < 0 ? t("Less") : t("More")}: ${name}`);
    button.addEventListener("click", () => {
      if (input.disabled) return;
      const before = input.value;
      direction < 0 ? input.stepDown() : input.stepUp();
      if (input.value === before) return;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return button;
  };
  const addSteppers = () => {
    for (const input of container.querySelectorAll('input[type="range"]:not([data-gj])')) {
      input.dataset.gj = "";
      const row = doc.createElement("span");
      row.className = "gj-range";
      input.before(row);
      row.append(stepper(input, -1), input, stepper(input, 1));
    }
  };
  const Observer = doc.defaultView?.MutationObserver;
  const watcher = Observer ? new Observer(addSteppers) : null;
  watcher?.observe(container, { childList: true, subtree: true });
  addSteppers();

  return {
    answered,
    stop() {
      persist();
      watcher?.disconnect();
      dock.remove();
    },
    steps: () => gained,
  };
}

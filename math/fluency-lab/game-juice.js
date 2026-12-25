// Play feel shared by every Game Room game: a streak pill, a short cheer and − / + beside sliders.
// It only listens to the answers games already report; it never grades, stores or changes a game.
import { t } from "./i18n.js";
import { celebrate } from "./rewards.js";
import { chime } from "./sounds.js";

const CHEERS = [() => t("Nice!"), () => t("You got it!"), () => t("Great thinking!"), () => t("Yes!")];

export function mountJuice(container) {
  const doc = container.ownerDocument;
  const pill = doc.createElement("p");
  // Games announce their own feedback, so this stays out of the screen reader's way.
  pill.className = "gj-pill";
  pill.setAttribute("aria-hidden", "true");
  pill.hidden = true;
  doc.body.append(pill);
  let streak = 0;
  let count = 0;
  let pending = null;
  let timer = 0;

  const settle = () => {
    const right = pending;
    pending = null;
    if (!pill.isConnected) return;
    if (right) {
      streak += 1;
      count += 1;
      const cheer = CHEERS[(count - 1) % CHEERS.length]();
      pill.textContent = streak > 1 ? `🔥 ${t("{n} in a row", { n: streak })} · ${cheer}` : `⭐ ${cheer}`;
      if (streak === 3 || (streak > 0 && streak % 5 === 0)) celebrate(container);
      else chime("good");
    } else {
      streak = 0;
      pill.textContent = `💪 ${t("Keep going. Try again!")}`;
    }
    pill.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (pill.hidden = true), 1800);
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
      watcher?.disconnect();
      clearTimeout(timer);
      pill.remove();
    },
  };
}

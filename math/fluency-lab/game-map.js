// The adventure map: every right answer in a game is one step. Stops are ten steps apart.
import { t } from "./i18n.js";

export const STEPS_PER_STOP = 10;

const STOPS = [
  ["🥾", () => t("Trailhead")],
  ["🌲", () => t("Whispering Forest")],
  ["🏞️", () => t("Silver River")],
  ["⛰️", () => t("Thunder Mountain")],
  ["💎", () => t("Crystal Cave")],
  ["🏰", () => t("Castle of Keys")],
  ["🌋", () => t("Volcano Ridge")],
  ["🌙", () => t("Moon Base")],
  ["🪐", () => t("Ringed Planet")],
  ["🌟", () => t("Star Summit")],
];

export function mapPosition(steps = 0) {
  const reached = Math.floor(steps / STEPS_PER_STOP);
  // The map loops: after the summit a new lap starts, and the lap number is shown.
  const index = reached % STOPS.length;
  const next = (index + 1) % STOPS.length;
  return {
    lap: Math.floor(reached / STOPS.length) + 1,
    index,
    here: { icon: STOPS[index][0], name: STOPS[index][1]() },
    next: { icon: STOPS[next][0], name: STOPS[next][1]() },
    done: steps % STEPS_PER_STOP,
    left: STEPS_PER_STOP - (steps % STEPS_PER_STOP),
  };
}

export function mapHtml(steps) {
  const at = mapPosition(steps);
  const stops = STOPS.map(([icon, name], i) => `<li class="${i < at.index ? "is-past" : i === at.index ? "is-here" : ""}" title="${name()}"${i === at.index ? ' aria-current="step"' : ""}><span aria-hidden="true">${icon}</span><span class="gmap-sr">${name()}</span></li>`).join("");
  return `<section class="gmap" aria-labelledby="gmap-title">
    <h3 id="gmap-title">${t("My adventure map")}${at.lap > 1 ? ` · ${t("Lap {n}", { n: at.lap })}` : ""}</h3>
    <p>${at.left === 1 ? t("1 more right answer to reach {place}", { place: `${at.next.icon} ${at.next.name}` }) : t("{n} more right answers to reach {place}", { n: at.left, place: `${at.next.icon} ${at.next.name}` })}</p>
    <ol>${stops}</ol></section>`;
}

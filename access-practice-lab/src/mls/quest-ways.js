// Math Literacy Studio: the WIDA connections teachers see, and the student door to the Language Quest.
//
//   fourWaysHTML(skill, mh)  skill page: the four language domains of this skill (its authored `domains` notes), each
//                            opening that Language Quest station, the WIDA Key Language Uses it calls for, and its
//                            language demands in the three WIDA dimensions (words and phrases, sentences, discourse).
//   studentDoorHTML(mh)      studio landing: one calm door for students (Language Quest, Represent & Explain, Word Lab).
//   wireWays(root)           hovering or focusing a domain lifts that station on the Language Compass.
// Text here is teacher-facing English like the rest of the studio's teacher pages.
import { html, icon } from "../util.js";
import { DOMAIN_ORDER } from "./quest-art.js";
import { DIMENSIONS, KEY_LANGUAGE_USES, focusIndex } from "./quest-model.js";
import { compassHTML, setCompassFocus } from "./quest-rive.js";

const DOMAIN = {
  listen: {
    name: "Listening",
    key: "listening",
    student: "Listen to the math explained aloud, then answer.",
  },
  speak: {
    name: "Speaking",
    key: "speaking",
    student: "Join ideas with because, but and so, then say it.",
  },
  read: { name: "Reading", key: "reading", student: "Read a short text and find the evidence." },
  write: {
    name: "Writing",
    key: "writing",
    student: "Build the sentence that explains the math, then write one.",
  },
};
const ZERO = { listen: 0, speak: 0, read: 0, write: 0, focus: 0 };

export function fourWaysHTML(skill, mh) {
  const d = skill.languageDemands || {};
  const uses = (skill.keyLanguageUses || []).filter((k) => KEY_LANGUAGE_USES[k]);
  return html`<section class="panel mlq-waysec" aria-labelledby="mlq-ways-h">
    <h2 id="mlq-ways-h">Four ways into this skill</h2>
    <p class="fine">
      The same mathematics in each WIDA language domain. Students can do all four, one short station
      at a time, in the Language Quest.
    </p>
    <div class="mlq-ways">
      ${compassHTML(ZERO, "The four language domains for this skill: listening, speaking, reading and writing.")}
      <ul class="mlq-waylist">
        ${DOMAIN_ORDER.map(
          (k) =>
            html`<li class="mlq-way is-${k}">
              <a href="${mh(`quest/${skill.id}`, { station: k })}" data-mlq-way="${k}"
                ><strong>${DOMAIN[k].name}</strong
                ><span>${skill.domains?.[DOMAIN[k].key] || ""}</span
                ><span class="fine">Student station: ${DOMAIN[k].student}</span></a
              >
            </li>`,
        )}
      </ul>
    </div>
    <div class="mlq-wida">
      <div>
        <h3>Key language uses (WIDA)</h3>
        <ul>
          ${uses.map((k) => html`<li><span class="mlq-klu">${k}</span> ${KEY_LANGUAGE_USES[k].en}</li>`)}
        </ul>
      </div>
      ${DIMENSIONS.map(
        (dim) =>
          html`<div>
            <h3>${dim.en}</h3>
            <ul>
              ${(d[dim.key] || []).map((x) => html`<li>${x}</li>`)}
            </ul>
          </div>`,
      )}
    </div>
    <p>
      <a class="btn primary" href="${mh(`quest/${skill.id}`)}"
        >${icon("arrow-right")} Open the Language Quest for students</a
      >
    </p>
  </section>`;
}

export function studentDoorHTML(mh) {
  return html`<section class="panel mlq-student-door" aria-labelledby="mlq-door-h">
    <div>
      <p class="eyebrow">For students</p>
      <h2 id="mlq-door-h">Language Quest</h2>
      <p>
        Pick a math skill, then listen, read, speak and write about it. Four short stations, one at
        a time. No timer, and nothing leaves the device.
      </p>
      <ul class="mlq-waylist">
        ${DOMAIN_ORDER.map(
          (k) =>
            html`<li class="mlq-way is-${k}">
              <a href="${mh("quest")}" data-mlq-way="${k}"
                ><strong>${DOMAIN[k].name}</strong><span class="fine">${DOMAIN[k].student}</span></a
              >
            </li>`,
        )}
      </ul>
      <p class="mlq-door-links">
        <a class="btn primary" href="${mh("quest")}"
          >${icon("arrow-right")} Start a Language Quest</a
        >
        <a class="btn" href="${mh("explain")}">${icon("writing")} Represent &amp; Explain</a>
        <a class="btn" href="${mh("words")}">${icon("reading")} Word Lab</a>
      </p>
    </div>
    ${compassHTML(ZERO, "The Language Quest has four stations: listen, speak, read and write.")}
  </section>`;
}

/** Hover or focus on a domain card lifts its station on the compass; leaving the list resets it. */
export function wireWays(root) {
  for (const list of root.querySelectorAll(".mlq-waylist")) {
    if (list.dataset.wired) continue;
    list.dataset.wired = "1";
    const lift = (e) => {
      const a = e.target.closest?.("[data-mlq-way]");
      if (a) setCompassFocus(focusIndex(a.dataset.mlqWay));
    };
    list.addEventListener("mouseover", lift);
    list.addEventListener("focusin", lift);
    list.addEventListener("mouseleave", () => setCompassFocus(0));
    list.addEventListener("focusout", (e) => {
      if (!list.contains(e.relatedTarget)) setCompassFocus(0);
    });
  }
}

// "Teach this today": a teacher's way into a skill in the middle of a lesson. One row of moments (warm up,
// teach, practice, check), each a single tap, plus a student link with a QR code to project. Nothing here
// stores or sends student data; the links carry only activity settings.
import { gradeLabel } from "../mls/grades.js";
import { fluencyForSkill } from "../mls/fluency-map.js";
import { FLUENCY_ROOT, fluencyHref, fluencyLaunch } from "../mls/fluency-launch.js";
import { announce, html, icon, raw } from "../util.js";

const BOARD_COUNT = 6;

/** The class-mode link. Built here so the skill page does not load the problem bank; mls-present.test.mjs holds it equal to presentHref. */
export function boardHref(grade, sourceId, opts = {}) {
  const config = fluencyLaunch(grade, sourceId, opts);
  if (!config) return "";
  const query = new URLSearchParams({
    n: BOARD_COUNT,
    level: config.level,
    lang: config.lang,
    seed: config.seed,
    support: config.support,
  });
  if (config.studio) query.set("studio", config.studio);
  return `${FLUENCY_ROOT}/present/${config.grade}/${config.sourceId}?${query}`;
}

const DEFAULTS = { level: "2", lang: "en", support: "standard" };

/** The shortest link that still opens this activity as configured, so a QR code stays scannable. */
export function shortStudentPath(grade, sourceId, opts = {}) {
  const q = new URLSearchParams();
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = String(opts[key] ?? fallback);
    if (value !== fallback) q.set(key, value);
  }
  const query = q.toString();
  return `${FLUENCY_ROOT}/fluency/${grade}/${sourceId}${query ? `?${query}` : ""}`;
}

const MOMENTS = [
  {
    id: "warmup",
    minutes: "5 min",
    title: "Warm up",
    text: "Show problems on the board and talk them through together.",
  },
  {
    id: "teach",
    minutes: "10 min",
    title: "Teach",
    text: "Walk through a worked example, one step at a time.",
  },
  {
    id: "practice",
    minutes: "10 min",
    title: "Practice",
    text: "Students work on their own devices. Nothing is timed.",
  },
  {
    id: "check",
    minutes: "3 min",
    title: "Check",
    text: "Three quick questions to see who is ready to move on.",
  },
];

function stepLinks(source, opts) {
  const { grade, id } = source;
  const base = { ...opts, studio: opts.studio };
  return {
    warmup: boardHref(grade, id, base),
    teach: fluencyHref(grade, id, { ...base, stage: "model" }),
    practice: fluencyHref(grade, id, { ...base, stage: "practice" }),
    check: fluencyHref(grade, id, { ...base, stage: "practice", count: 3 }),
    race: source.capabilities?.race ? fluencyHref(grade, id, { ...base, stage: "game" }) : "",
  };
}

export function teachToday(ctx, skill, h) {
  const subskills = fluencyForSkill(skill.id);
  const source = subskills.find((s) => s.id === h.param("focus")) || subskills[0];
  if (!source) return "";
  const opts = {
    studio: skill.id,
    support: h.supportOf(),
    level: h.param("level") || 2,
    lang: ctx.prefs?.lang || "en",
    seed: h.param("seed") || 1,
  };
  const links = stepLinks(source, opts);
  links.words = h.mh(`words/${skill.id}`, { support: opts.support === "standard" ? "" : opts.support });
  const student = shortStudentPath(source.grade, source.id, opts);
  return html`<section class="panel ml-today" aria-labelledby="mlTodayTitle">
    <h2 id="mlTodayTitle">Teach this today</h2>
    <p class="fine">
      Pick the moment. Each step opens on its own, so use one or all four. ${source.title}.
    </p>
    <ol class="ml-today-steps">
      ${MOMENTS.map(
        (m) =>
          html`<li>
            <a class="ml-today-step ml-today-${m.id}" href="${links[m.id]}">
              <span class="ml-today-time">${m.minutes}</span><strong>${m.title}</strong
              ><span>${m.text}</span></a
            >
          </li>`,
      )}
    </ol>
    <div class="ml-fluency-actions">
      <a class="btn" href="${links.words}">${icon("reading")} Word problem lab</a>
      ${links.race ? html`<a class="btn" href="${links.race}">${icon("play")} Play a math race</a>` : ""}
      <button
        type="button"
        class="btn"
        data-ml-qr="${student}"
        aria-expanded="false"
        aria-controls="mlQr"
      >
        ${icon("search")} Share with students: link and QR code
      </button>
    </div>
    <div class="ml-qr" id="mlQr" hidden>
      <div data-ml-qr-code></div>
      <div>
        <p>
          <strong>Students open this on any device.</strong> It starts a practice set for
          ${source.title}; nothing is timed and no student information is collected.
        </p>
        <p>
          <input
            class="ml-qr-url"
            readonly
            aria-label="Student practice link"
            data-ml-qr-url
            value=""
          />
        </p>
        <p>
          <button type="button" class="btn small" data-ml-today-copy>Copy student link</button>
          <button type="button" class="btn small" data-ml-qr-big>
            Show large on the projector
          </button>
        </p>
        <p class="fine" role="status" data-ml-qr-status></p>
      </div>
    </div>
  </section>`;
}

/** Grade-by-grade skill chooser for the Studio home page: grade, skill, then one tap into class. */
export function quickStart(skillsByGrade) {
  const grades = Object.keys(skillsByGrade).sort((a, b) => a - b);
  return html`<section class="panel ml-quick" aria-labelledby="mlQuickTitle">
    <h2 id="mlQuickTitle">Start in ten seconds</h2>
    <p class="fine">
      Choose a grade and a skill, then show it on the board or send students to practice.
    </p>
    <form class="ml-inline" data-ml-quick>
      <label
        >Grade
        <select name="grade" data-ml-quick-grade>
          ${grades.map((g) => html`<option value="${g}">${gradeLabel(Number(g))}</option>`)}
        </select></label
      >
      ${grades.map(
        (g, i) =>
          html`<label ${i ? raw("hidden") : ""} data-ml-quick-skills="${g}"
            >Skill
            <select name="skill-${g}" data-ml-quick-skill>
              ${skillsByGrade[g].map((s) => html`<option value="${s.id}" data-path="${s.path}" data-board="${s.board}" data-practice="${s.practice}">${s.title}</option>`)}
            </select></label
          >`,
      )}
    </form>
    <div class="ml-fluency-actions">
      <a class="btn primary" data-ml-quick-board href="${skillsByGrade[grades[0]][0].board}"
        >${icon("play")} Show on the board</a
      >
      <a class="btn" data-ml-quick-practice href="${skillsByGrade[grades[0]][0].practice}"
        >${icon("writing")} Students practice</a
      >
      <a class="btn" data-ml-quick-open href="${skillsByGrade[grades[0]][0].path}">${icon("reading")} Open the whole skill</a>
    </div>
  </section>`;
}

/** Fluency-capable Studio skills, with their one-tap links, grouped by grade for quickStart. */
export function quickSkills(index, skillPath) {
  const out = {};
  for (const skill of index) {
    const source = fluencyForSkill(skill.id)[0];
    if (!source) continue;
    const opts = { studio: skill.id };
    (out[skill.grade] ||= []).push({
      id: skill.id,
      title: skill.title,
      path: skillPath(skill.id),
      board: boardHref(source.grade, source.id, opts),
      practice: fluencyHref(source.grade, source.id, { ...opts, stage: "practice" }),
    });
  }
  return out;
}

export function onChange(e) {
  const grade = e.target.closest("[data-ml-quick-grade]");
  if (!grade) return false;
  const form = grade.closest("[data-ml-quick]");
  for (const label of form.querySelectorAll("[data-ml-quick-skills]"))
    label.hidden = label.dataset.mlQuickSkills !== grade.value;
  syncQuick(form.closest(".ml-quick"));
  return true;
}

export function onChangeSkill(e) {
  if (!e.target.closest("[data-ml-quick-skill]")) return false;
  syncQuick(e.target.closest(".ml-quick"));
  return true;
}

function syncQuick(panel) {
  const grade = panel.querySelector("[data-ml-quick-grade]").value;
  const select = panel.querySelector(`[data-ml-quick-skills="${grade}"] select`);
  const option = select.selectedOptions[0];
  panel.querySelector("[data-ml-quick-board]").href = option.dataset.board;
  panel.querySelector("[data-ml-quick-practice]").href = option.dataset.practice;
  panel.querySelector("[data-ml-quick-open]").href = option.dataset.path;
}

async function showQr(button) {
  const panel = document.getElementById("mlQr");
  const status = panel.querySelector("[data-ml-qr-status]");
  const url = new URL(button.dataset.mlQr, location.origin).href;
  const open = panel.hidden;
  panel.hidden = !open;
  button.setAttribute("aria-expanded", String(open));
  if (!open) return;
  panel.querySelector("[data-ml-qr-url]").value = url;
  const holder = panel.querySelector("[data-ml-qr-code]");
  try {
    const { qrSvg } = await import("../../../shared/qr/qr-code.mjs");
    holder.innerHTML = qrSvg(url, { px: 168, label: "QR code for the student practice link" });
  } catch {
    holder.textContent = "";
    status.textContent = "This link is too long for a QR code. Copy the link instead.";
  }
}

async function copyStudentLink(button) {
  const panel = button.closest("#mlQr");
  const input = panel.querySelector("[data-ml-qr-url]");
  const status = panel.querySelector("[data-ml-qr-status]");
  try {
    await navigator.clipboard.writeText(input.value);
    status.textContent = "Student link copied.";
    announce("Student link copied", { toast: false });
  } catch {
    input.select();
    status.textContent = "Select and copy this link.";
  }
}

function showBig(button) {
  const panel = button.closest("#mlQr");
  const code = panel.querySelector("[data-ml-qr-code]");
  code.classList.toggle("ml-qr-big");
  button.textContent = code.classList.contains("ml-qr-big")
    ? "Make it smaller"
    : "Show large on the projector";
  if (code.classList.contains("ml-qr-big"))
    code.scrollIntoView({ block: "center", behavior: "auto" });
}

export function onClick(e) {
  const qr = e.target.closest("[data-ml-qr]");
  if (qr) return (void showQr(qr), true);
  const copy = e.target.closest("[data-ml-today-copy]");
  if (copy) return (void copyStudentLink(copy), true);
  const big = e.target.closest("[data-ml-qr-big]");
  if (big) return (showBig(big), true);
  return false;
}


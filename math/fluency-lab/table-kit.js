// Tomorrow's 10-minute small groups. Membership comes from reports-groups.js, which only groups learners who have
// recorded evidence, so no evidence means no group. Receipt codes carry no name and cannot place anyone. Nothing
// is stored on a learner: ticks and edited prompts live on this page and in the printout only.
import { analyzeClass, RULES } from "./reports-teacher.js";
import { t } from "./i18n.js";

export const KIT_GROUPS = 3;

const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const gradeName = (grade) => (grade === 0 ? "K" : grade);

const BASIS = {
  misconception: {
    name: () => t("Possible shared wrong-answer pattern"),
    ask: () => t("Show me with a drawing how you got that. Where could we check it?"),
  },
  gap: {
    name: () => t("Possible gap in an earlier skill"),
    ask: () => t("What do you already know that could help with this one?"),
  },
  review: {
    name: () => t("Review due"),
    ask: () => t("What do you remember about how to start?"),
  },
  extend: {
    name: () => t("Ready to stretch"),
    ask: () => t("Can you solve it a second way and explain why both work?"),
  },
};

function memberEvidence(rows, key, label) {
  const row = rows.find((item) => item.key === key && item.label === label);
  if (!row) return "";
  return t("{right} of {total} independent answers correct; {helped} with help", {
    right: row.successes,
    total: row.independent,
    helped: row.supportedAll,
  });
}

// learners: [{ id, label, tutor }]. Everything returned is derived from those records.
export function buildTableKit(learners, { grade, now = Date.now() } = {}) {
  const analysis = analyzeClass(learners, { grade, now });
  const groups = analysis.groups.slice(0, KIT_GROUPS).map((group) => ({
    ...group,
    members: group.learners.map((label) => ({
      label,
      evidence: memberEvidence(analysis.rows, group.skillKey, label),
    })),
  }));
  const thin = analysis.learners.filter((learner) =>
    analysis.rows
      .filter((row) => row.learnerId === learner.id)
      .every((row) => row.independent < RULES.minIndependent),
  );
  return {
    grade,
    groups,
    more: Math.max(0, analysis.groups.length - groups.length),
    individual: analysis.individual,
    thin: thin.map((learner) => learner.label),
    withEvidence: analysis.learners.length,
  };
}

const field = (name, label, value) =>
  `<label class="fl2-kit-field"><span>${esc(label)}</span><textarea data-kit-field="${name}" rows="2">${esc(value)}</textarea></label>`;

function groupCard(group, index) {
  const { miniLesson } = group.intervention;
  const basis = BASIS[group.basis];
  return `<article class="fl2-kit-card" data-kit-group="${index}">
    <header><span class="fl2-kit-pill">${esc(basis.name())}</span></header>
    <h4>${esc(group.skill.title)} <small>${esc(group.skill.standard)}</small></h4>
    <p><strong>${esc(t("Observed:"))}</strong> ${esc(group.observed.text)}</p>
    <p class="fl2-kit-note">${esc(group.inferred.text)}</p>
    <fieldset><legend>${esc(t("Learners (untick to leave someone out)"))}</legend>
      ${group.members
        .map(
          (member) =>
            `<label class="fl2-kit-member"><input type="checkbox" data-kit-learner value="${esc(member.label)}" checked><span>${esc(member.label)}<small>${esc(member.evidence)}</small></span></label>`,
        )
        .join("")}
    </fieldset>
    ${field("launch", t("3-minute launch"), miniLesson.rule)}
    ${field("ask", t("Question to ask"), basis.ask())}
    ${field("check", t("Independent check"), t("One new problem, solved without help. Note what each learner did."))}
  </article>`;
}

const nameList = (title, lines) =>
  lines.length
    ? `<div class="fl2-kit-list"><h4>${esc(title)}</h4><ul>${lines.map((line) => `<li>${esc(line)}</li>`).join("")}</ul></div>`
    : "";

export function renderTableKit(model) {
  const intro = t(
    "Built from practice saved in the learner profiles on this device, for Grade {grade}. Receipt codes have no name, so they are not used here.",
    { grade: gradeName(model.grade) },
  );
  const empty = model.withEvidence
    ? t("No group yet. A group needs two or more learners with the same recorded need.")
    : t("No groups yet. No practice is saved for this grade on this device.");
  return `<section class="fl2-teacher-kit" id="fl2-tomorrow-kit" aria-labelledby="fl2-kit-title">
    <div class="fl2-kit-header">
      <div><h3 id="fl2-kit-title">${esc(t("Tomorrow’s 10-minute small groups"))}</h3><p>${esc(intro)}</p></div>
      ${model.groups.length ? `<button type="button" class="primary-action" data-kit-print>${esc(t("Print these groups"))}</button>` : ""}
    </div>
    ${model.groups.length ? `<div class="fl2-kit-groups">${model.groups.map(groupCard).join("")}</div>` : `<p class="fl2-kit-empty">${esc(empty)}</p>`}
    ${model.more ? `<p class="fl2-kit-note">${esc(t("More groups listed in Reports: {n}.", { n: model.more }))}</p>` : ""}
    ${nameList(
      t("One learner at a time"),
      model.individual.map(
        (entry) => `${entry.learners[0]} · ${entry.skill.title} · ${BASIS[entry.basis].name()}`,
      ),
    )}
    ${nameList(t("Not enough evidence yet"), model.thin)}
  </section>`;
}

// What the teacher kept and typed, read back from the page.
export function readKitEdits(root) {
  return [...root.querySelectorAll("[data-kit-group]")].map((card) => ({
    index: Number(card.dataset.kitGroup),
    learners: [...card.querySelectorAll("[data-kit-learner]:checked")].map((input) => input.value),
    ...Object.fromEntries(
      [...card.querySelectorAll("[data-kit-field]")].map((input) => [
        input.dataset.kitField,
        input.value.trim(),
      ]),
    ),
  }));
}

export function printableTableKit(model, edits) {
  const pages = edits
    .filter((edit) => edit.learners.length && model.groups[edit.index])
    .map((edit) => {
      const group = model.groups[edit.index];
      const { miniLesson } = group.intervention;
      return `<section style="break-inside:avoid;margin-bottom:0.3in">
        <h2>${esc(group.skill.title)} <small>${esc(group.skill.standard)}</small></h2>
        <p><strong>${esc(t("Learners:"))}</strong> ${esc(edit.learners.join(", "))}</p>
        <p><strong>${esc(t("Why this group:"))}</strong> ${esc(group.observed.text)} ${esc(group.inferred.text)}</p>
        <p><strong>${esc(t("3-minute launch"))}:</strong> ${esc(edit.launch)}</p>
        <p><strong>${esc(t("Worked example"))}:</strong> ${esc(miniLesson.example)}</p>
        <ol>${miniLesson.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
        <p><strong>${esc(t("Watch for"))}:</strong> ${esc(miniLesson.watch)}</p>
        <p><strong>${esc(t("Question to ask"))}:</strong> ${esc(edit.ask)}</p>
        <p><strong>${esc(t("Sentence frame"))}:</strong> ${esc(t("First I ____ because ____."))}</p>
        <p><strong>${esc(t("Independent check"))}:</strong> ${esc(edit.check)}</p>
      </section>`;
    });
  return pages.length
    ? `<article class="packet-page"><h1>${esc(t("Tomorrow’s 10-minute small groups"))} · ${esc(t("Grade {grade}", { grade: gradeName(model.grade) }))}</h1>${pages.join("")}</article>`
    : "";
}

export function mountTableKit(host, { grade, learners, onPrint, announce, now } = {}) {
  const model = buildTableKit(learners, { grade, now });
  host.innerHTML = renderTableKit(model);
  host.onclick = (event) => {
    if (!event.target.closest("[data-kit-print]")) return;
    const sheet = printableTableKit(model, readKitEdits(host));
    if (sheet) onPrint(sheet);
    else announce?.(t("Tick at least one learner before printing."));
  };
  return model;
}

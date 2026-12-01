// Flexible Groups view. The teacher picks a domain, presses Propose groups, then adjusts the board: drag a card
// or use its "Move to" menu, lock a student in place, and read why each student sits where they do. Every move is
// recorded as an override and the explanations are rebuilt immediately. Groups are named by instructional focus
// and are always shown as temporary.
//
// Saved shape (ws.state.groupPlans[id]): { id, createdAt, version, goal, constraints, membership, locks,
// overrides, generated, reminders }. Names, reasons and activities are rebuilt from it on every render.
import { DEFAULT_KLU, DOMAIN_LIST, KLUS } from "./instruction-data.js";
import {
  addReminder,
  groupPlanText,
  moveStudent,
  proposeGroups,
  reassessReminder,
  reexplain,
  reminderExists,
  tagsFromState,
  toggleLock,
} from "./grouping.js";
import { h } from "./dom.js";
import { emptyState, sectionHead } from "./view-common.js";

let seq = 0;
const nextId = (p) => `${p}-${++seq}`;

/** A labelled control: label, control, optional hint. Shared with the plans view. */
export function labelled(text, control, hint = null) {
  const id = control.id || (control.id = nextId("pl"));
  return h(
    "div",
    { class: "pi-field pl-field" },
    h("label", { for: id }, text),
    control,
    hint ? h("p", { class: "fine" }, hint) : null,
  );
}
export const opt = (value, label, selected) =>
  h("option", { value, selected: Boolean(selected) }, label);
export const btn = (label, onClick, cls = "btn small", attrs = {}) =>
  h("button", { type: "button", class: cls, ...attrs, on: { click: onClick } }, label);

const ui = (ws) => {
  ws.sub ||= {};
  return (ws.sub.groups ||= {
    domain: "Writing",
    klu: "",
    objective: "",
    minSize: 2,
    maxSize: 5,
    groupCount: "",
    minutes: 20,
    planId: null,
    focusId: null,
    copy: "",
  });
};
const store = (ws) => (ws.state.groupPlans ||= {});
const slim = (p) => ({
  id: p.id,
  createdAt: p.createdAt,
  version: p.version,
  goal: p.goal,
  constraints: p.constraints,
  membership: p.membership,
  locks: p.locks,
  overrides: p.overrides,
  generated: Boolean(p.generated),
  reminders: p.reminders || [],
});
const today = (ws) => (ws.today instanceof Date ? ws.today : new Date());

function context(ws) {
  return {
    students: ws.students,
    evidence: ws.state.evidence || {},
    tags: tagsFromState(
      ws.state,
      ws.students.map((s) => s.id),
    ),
    today: new Date(today(ws)),
  };
}
function currentPlan(ws) {
  const saved = store(ws);
  const u = ui(ws);
  const id = saved[u.planId]
    ? u.planId
    : Object.values(saved).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]
        ?.id;
  return id ? saved[id] : null;
}
function commit(ws, plan, message, focusId = null) {
  store(ws)[plan.id] = slim(plan);
  ui(ws).planId = plan.id;
  ui(ws).focusId = focusId;
  ws.save?.();
  if (message) ws.announce?.(message);
  ws.rerender?.();
}

function propose(ws, form) {
  const u = ui(ws);
  Object.assign(u, form);
  const prior = Object.values(store(ws)).find(
    (p) => p.goal.domain === u.domain && (p.goal.klu || "") === u.klu,
  );
  const plan = proposeGroups({
    students: ws.students,
    goal: { domain: u.domain, klu: u.klu || null, objective: u.objective.trim() },
    constraints: {
      minSize: u.minSize,
      maxSize: u.maxSize,
      groupCount: u.groupCount === "" ? null : u.groupCount,
      minutesAvailable: u.minutes,
      locks: prior?.locks || {},
      separate: prior?.constraints?.separate || [],
      together: prior?.constraints?.together || [],
    },
    evidence: ws.state.evidence || {},
    tags: tagsFromState(
      ws.state,
      ws.students.map((s) => s.id),
    ),
    today: new Date(today(ws)),
  });
  plan.overrides = prior?.overrides || [];
  plan.generated = false;
  plan.reminders = prior?.reminders || [];
  commit(
    ws,
    plan,
    `${plan.groups.length} groups proposed. Review the reasons, then move students if the classroom picture is different.`,
  );
}

function goalForm(ws) {
  const u = ui(ws);
  const domain = h(
    "select",
    { id: "pl-domain" },
    DOMAIN_LIST.map((d) => opt(d, d, d === u.domain)),
  );
  const klu = h("select", { id: "pl-klu" }, [
    opt("", `Not chosen (${DEFAULT_KLU} is used)`, !u.klu),
    ...KLUS.map((k) => opt(k, k, k === u.klu)),
  ]);
  const objective = h("input", {
    id: "pl-topic",
    type: "text",
    maxlength: "120",
    value: u.objective,
    placeholder: "Optional: unit topic, for example, the water cycle",
  });
  const num = (id, v, min, max) => h("input", { id, type: "number", min, max, value: v });
  const minSize = num("pl-min", u.minSize, 1, 8);
  const maxSize = num("pl-max", u.maxSize, 1, 12);
  const count = num("pl-count", u.groupCount, 1, 12);
  const minutes = num("pl-minutes", u.minutes, 5, 120);
  const existing = Object.values(store(ws)).some(
    (p) => p.goal.domain === u.domain && (p.goal.klu || "") === u.klu,
  );
  const read = () => ({
    domain: domain.value,
    klu: klu.value,
    objective: objective.value,
    minSize: Number(minSize.value) || 2,
    maxSize: Number(maxSize.value) || 5,
    groupCount: count.value === "" ? "" : Number(count.value),
    minutes: Number(minutes.value) || 20,
  });
  return h(
    "form",
    {
      class: "pl-form",
      "aria-label": "Group goal",
      on: {
        submit: (e) => {
          e.preventDefault();
          propose(ws, read());
        },
      },
    },
    h(
      "div",
      { class: "pl-row" },
      labelled("Language domain", domain),
      labelled(
        "Key Language Use",
        klu,
        "The use your unit needs. WIDA's four are Narrate, Inform, Explain and Argue.",
      ),
      labelled("Topic", objective),
    ),
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, "Group size and time (defaults are fine)"),
      h(
        "div",
        { class: "pl-row" },
        labelled("Smallest group", minSize),
        labelled("Largest group", maxSize),
        labelled("Number of groups", count, "Leave blank to choose from the sizes."),
        labelled("Minutes for all groups", minutes),
      ),
    ),
    h(
      "div",
      { class: "pi-row" },
      h(
        "button",
        { type: "submit", class: "btn", "data-propose": "" },
        existing ? "Propose again (keeps your locks)" : "Propose groups",
      ),
    ),
  );
}

function otherGroups(plan, from) {
  return plan.groups.filter((g) => g.id !== from);
}

function card(ws, plan, group, m, ctx, actions) {
  const selId = nextId("pl-move");
  const select = h(
    "select",
    {
      id: selId,
      "data-move": m.id,
      on: { change: (e) => e.target.value && actions.move(m.id, e.target.value) },
    },
    [
      opt("", "Move to…", true),
      ...otherGroups(plan, group.id).map((g) => opt(g.id, g.name)),
      plan.groups.length < 8
        ? opt(`g${Math.max(...plan.groups.map((g) => Number(g.id.slice(1)))) + 1}`, "A new group")
        : null,
    ],
  );
  const lock = btn(m.locked ? "Locked" : "Lock", () => actions.lock(m.id), "btn small ghost", {
    "aria-pressed": String(m.locked),
    "aria-label": `${m.locked ? "Unlock" : "Lock"} ${m.name} in ${group.name}`,
    "data-lock": m.id,
  });
  return h(
    "li",
    {
      class: `pl-card${m.locked ? " is-locked" : ""}`,
      draggable: "true",
      "data-card": m.id,
      on: {
        dragstart: (e) => {
          ui(ws).dragId = m.id;
          e.dataTransfer?.setData("text/plain", m.id);
          if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
        },
      },
    },
    h("strong", { class: "pl-name" }, m.name),
    h(
      "span",
      { class: "fine pl-level" },
      m.level != null
        ? `${plan.goal.domain} ${m.level.toFixed(1)}`
        : `${plan.goal.domain}: no comparable level`,
    ),
    m.moved ? h("span", { class: "pi-chip" }, "Moved by you") : null,
    m.locked ? h("span", { class: "pi-chip" }, "Locked in place") : null,
    h(
      "details",
      { class: "pi-more pl-why" },
      h("summary", {}, `Why ${m.name} is here`),
      h("p", {}, m.why),
    ),
    h(
      "div",
      { class: "pl-card-actions" },
      h("label", { for: selId, class: "visually-hidden" }, `Move ${m.name} to another group`),
      select,
      lock,
    ),
  );
}

function generated(group, plan) {
  const r = group.activity.resources;
  return h(
    "div",
    { class: "pl-gen", "data-generated": group.id },
    h("h4", {}, "Language objective"),
    h("p", {}, group.objective),
    h("h4", {}, "Success criteria"),
    h(
      "ul",
      {},
      group.successCriteria.map((c) => h("li", {}, c)),
    ),
    h("h4", {}, "Group activity"),
    h("p", {}, `${group.activity.routine.label}: ${group.activity.routine.steps.join(" ")}`),
    h(
      "ol",
      {},
      group.activity.sequence.map((s) => h("li", {}, h("strong", {}, `${s.phase}: `), s.what)),
    ),
    r.length
      ? h(
          "ul",
          { class: "pl-res" },
          r.map((a) =>
            h(
              "li",
              {},
              h("a", { href: a.href, "data-activity": a.id }, a.title),
              a.why ? ` ${a.why}` : "",
            ),
          ),
        )
      : null,
    group.needsConfirmation
      ? h(
          "p",
          { class: "fine" },
          h("strong", {}, "A starting point to confirm with classroom work. "),
          group.recommendation.confirmWith,
        )
      : null,
    h("p", { class: "fine" }, plan.regroupNote),
  );
}

function column(ws, plan, group, ctx, actions) {
  const hid = nextId("pl-gh");
  const col = h(
    "section",
    {
      class: "pl-col",
      "data-group": group.id,
      "aria-labelledby": hid,
      on: {
        dragover: (e) => {
          e.preventDefault();
          col.classList.add("is-over");
        },
        dragleave: () => col.classList.remove("is-over"),
        drop: (e) => {
          e.preventDefault();
          col.classList.remove("is-over");
          const id = e.dataTransfer?.getData("text/plain") || ui(ws).dragId;
          if (id) actions.move(id, group.id);
        },
      },
    },
    h("h3", { id: hid }, group.name),
    h(
      "p",
      { class: "pl-chips" },
      h(
        "span",
        { class: "pi-chip" },
        `${group.members.length} student${group.members.length === 1 ? "" : "s"}`,
      ),
      h("span", { class: "pi-chip" }, `${group.minutes} min`),
      h("span", { class: "pi-chip" }, "Flexible group"),
      group.needsConfirmation ? h("span", { class: "pi-chip" }, "Starting point to confirm") : null,
    ),
    h("p", { class: "pl-why-group" }, group.why),
    group.comparability.mixed
      ? h(
          "p",
          { class: "pl-mixed", role: "note" },
          h("strong", {}, "Mixed comparability. "),
          group.comparability.note,
        )
      : null,
    h("p", { class: "pl-drop-hint", "aria-hidden": "true" }, "Drop here"),
    group.members.length
      ? h(
          "ul",
          { class: "pl-cards", "aria-label": `Students in ${group.name}` },
          group.members.map((m) => card(ws, plan, group, m, ctx, actions)),
        )
      : h("p", { class: "fine" }, "No students. Drag one here or use a card's Move to menu."),
    plan.generated ? generated(group, plan) : null,
    h("p", { class: "fine" }, `Regroup after this cycle. Reassess by ${group.reassess}.`),
    reminderExists(ws.state, `rem-${plan.id}-${group.id}`)
      ? h("p", { class: "pi-chip", role: "status" }, `Reminder set for ${group.reassess}`)
      : btn("Reassess after cycle", () => actions.remind(group), "btn small ghost", {
          "data-reassess": group.id,
          "aria-label": `Set a reminder to reassess ${group.name}`,
        }),
  );
  return col;
}

function exportPlan(ws, full) {
  if (typeof ws.exportGroupPlan === "function") {
    ws.exportGroupPlan(full);
    ws.announce?.("Group plan sent to Documents.");
    return;
  }
  const text = groupPlanText(full);
  ui(ws).copy = text;
  const done = () => ws.announce?.("Group plan copied.");
  try {
    if (globalThis.navigator?.clipboard?.writeText)
      globalThis.navigator.clipboard.writeText(text).then(done, () => {});
  } catch {
    // The visible text box below is the fallback.
  }
  ws.rerender?.();
}

export function renderGroups(ws) {
  if (!ws.students.length) return emptyState(ws);
  const u = ui(ws);
  const saved = currentPlan(ws);
  const ctx = context(ws);
  const root = h(
    "div",
    { class: "pi-stack pl-view", "data-view": "groups" },
    sectionHead(
      "Flexible groups",
      "Temporary groups named by what they work on. Reported levels are one input; classroom evidence and your own judgment decide.",
    ),
    goalForm(ws),
  );
  if (!saved) {
    root.append(
      h(
        "p",
        { class: "pi-note" },
        "Choose a domain and press Propose groups. Reported levels are compared only between students with the same grade cluster, assessment and score version.",
      ),
    );
    return root;
  }
  const plan = {
    ...reexplain(saved, ctx),
    generated: saved.generated,
    reminders: saved.reminders || [],
  };
  const keep = (next) => ({ ...next, generated: plan.generated, reminders: plan.reminders });
  const actions = {
    move: (id, to) => {
      const next = moveStudent(plan, id, to, ctx);
      const name = ws.students.find((s) => s.id === id)?.name || "Student";
      const g = next.groups.find((x) => x.members.some((m) => m.id === id));
      commit(
        ws,
        keep(next),
        `${name} moved to ${g?.name || "a new group"}. The reasons were rebuilt.`,
        id,
      );
    },
    lock: (id) => commit(ws, keep(toggleLock(plan, id, ctx)), "Lock changed.", id),
    remind: (group) => {
      addReminder(ws.state, reassessReminder(plan, group));
      ws.save?.();
      ws.announce?.(`Reminder set to reassess ${group.name} by ${group.reassess}.`);
      ws.rerender?.();
    },
  };
  const plans = Object.values(store(ws));
  root.append(
    plans.length > 1
      ? labelled(
          "Saved group plans",
          h(
            "select",
            {
              id: "pl-saved",
              on: {
                change: (e) => {
                  u.planId = e.target.value;
                  ws.rerender?.();
                },
              },
            },
            plans.map((p) =>
              opt(
                p.id,
                `${p.goal.domain}${p.goal.klu ? `, ${p.goal.klu}` : ""}, ${String(p.createdAt).slice(0, 10)}`,
                p.id === plan.id,
              ),
            ),
          ),
        )
      : null,
    h(
      "p",
      { class: "pl-regroup", role: "note" },
      h("strong", {}, "Regroup after this cycle. "),
      plan.regroupNote,
    ),
    plan.mixedComparability
      ? h(
          "p",
          { class: "pl-mixed", role: "note" },
          h("strong", {}, "Some groups mix grade clusters or score versions. "),
          "Levels were not compared across them. Those groups rest on classroom evidence and the shared focus.",
        )
      : null,
    plan.warnings.length
      ? h(
          "ul",
          { class: "pl-warn", "aria-label": "Notes on these groups" },
          plan.warnings.map((w) => h("li", {}, w)),
        )
      : null,
    h(
      "div",
      { class: "pl-board", "data-board": "" },
      plan.groups.map((g) => column(ws, plan, g, ctx, actions)),
    ),
    h(
      "div",
      { class: "pi-row pl-toolbar" },
      plan.generated
        ? null
        : btn(
            "Generate objectives and activities",
            () =>
              commit(
                ws,
                { ...plan, generated: true },
                "Objectives and activities generated for each group.",
              ),
            "btn",
            { "data-generate": "" },
          ),
      btn("Export group plan", () => exportPlan(ws, plan), "btn ghost", { "data-export": "" }),
    ),
    u.copy
      ? labelled(
          "Group plan text (copy it)",
          h("textarea", { id: "pl-copy", rows: "8", readonly: true, value: u.copy }),
        )
      : null,
    plan.overrides.length
      ? h(
          "details",
          { class: "pi-more" },
          h("summary", {}, `Your changes (${plan.overrides.length})`),
          h(
            "ul",
            {},
            plan.overrides.map((o) =>
              h(
                "li",
                {},
                `${ws.students.find((s) => s.id === o.studentId)?.name || o.studentId}: group ${o.from.slice(1)} to group ${o.to.slice(1)} on ${String(o.at).slice(0, 10)}`,
              ),
            ),
          ),
        )
      : null,
  );
  if (u.focusId) {
    const id = u.focusId;
    u.focusId = null;
    setTimeout(() => globalThis.document?.querySelector(`[data-card="${id}"] select`)?.focus(), 0);
  }
  return root;
}

export const GROUP_VIEWS = Object.freeze([
  { id: "groups", label: "Flexible groups", render: renderGroups },
]);

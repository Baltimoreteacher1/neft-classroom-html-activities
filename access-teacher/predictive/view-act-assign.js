// Act: the "Assign to my class" panel. Shows exactly what will be sent and to whom, sends only after the teacher
// confirms, reports the result in a live region and offers an undo that removes only what this send added.
import { assignableItems, describePlan, errorText, planAssignment, sendAssignment, undoAssignment } from "./act-assign.js";
import { h } from "./dom.js";
import { ensureLive } from "./view-class-live.js";
import { teacherClasses } from "./classlink.js";

const isoToday = (ws) => (ws.today instanceof Date ? ws.today : new Date()).toISOString().slice(0, 10);
const btn = (label, onClick, cls = "btn small", attrs = {}) =>
  h("button", { type: "button", class: cls, ...attrs, on: { click: onClick } }, label);

/** @param items the accepted recommendation items (effective), `ui` the view state object that holds `due`, `sent`, `confirm`. */
export function assignPanel(ws, ui, items) {
  const pickable = assignableItems(items);
  const live = ensureLive(ws);
  const cls = ws.mode === "demo" ? { code: "SAMPLE", title: "Sample class" } : teacherClasses().find((c) => c.code === ws.state.classCode);
  const status = h("p", { role: "status", "aria-live": "polite", class: "pi-note", "data-assign-status": "" }, ui.message || "");
  const say = (msg) => {
    ui.message = msg;
    status.textContent = msg;
    ws.announce(msg);
  };
  const head = h("h3", { id: "actAssignT" }, "Assign to my class");
  const frame = (...kids) => h("section", { class: "pi-card", "aria-labelledby": "actAssignT", "data-act-assign": "" }, head, ...kids);

  if (!cls) return frame(h("p", {}, "Choose a class under Classroom insights (Live class practice) to assign from here."));
  if (live.status !== "ok") return frame(h("p", { role: "status" }, live.status === "loading" ? "Loading your class…" : "The class could not be loaded. Try again from Classroom insights."), status);

  const due = h("input", { type: "date", id: "actDue", value: ui.due || "", min: isoToday(ws), on: { change: (e) => (ui.due = e.target.value) } });
  const current = live.data.assignments;
  const plan = planAssignment({ current, items: pickable, due: ui.due, today: isoToday(ws) });
  const preview = ui.confirm && plan.ok ? describePlan(plan, cls) : null;
  const confirmBox = preview
    ? h(
        "div",
        { class: "pi-more", role: "group", "aria-labelledby": "actConfirmT", "data-assign-confirm": "" },
        h("h4", { id: "actConfirmT", tabindex: "-1" }, preview.heading),
        h("p", {}, preview.who),
        h("ul", {}, preview.lines.map((l) => h("li", {}, l))),
        h("p", { class: "fine" }, `${preview.count} Only activity titles and links are sent, no student names or scores.`),
        h(
          "div",
          { class: "pi-row" },
          btn("Send to class", async () => {
            if (ws.mode === "demo") return say("Sample class: nothing was sent. With a real class this adds the activities listed.");
            say("Sending…");
            const res = await sendAssignment(cls, { items: pickable, due: ui.due, today: isoToday(ws) });
            ui.confirm = false;
            if (res.ok) {
              ui.sent = { ids: res.added, titles: res.titles, code: cls.code };
              ui.message = `Sent to ${cls.title || "your class"} (${cls.code}): ${res.titles.join("; ")}.`;
              ensureLive(ws, { force: true });
            } else ui.message = errorText(res.error);
            ws.announce(ui.message);
            ws.rerender();
          }, "btn small", { "data-assign-send": "" }),
          btn("Cancel", () => {
            ui.confirm = false;
            ws.rerender();
            document.getElementById("actReview")?.focus();
          }, "btn small ghost"),
        ),
      )
    : null;
  const undo =
    ui.sent && ui.sent.code === cls.code
      ? btn("Undo this assignment", async () => {
          const res = await undoAssignment(cls, ui.sent.ids);
          ui.message = res.ok ? `Removed ${res.removed} assignment${res.removed === 1 ? "" : "s"} from ${cls.code}.` : errorText(res.error);
          if (res.ok) ui.sent = null;
          ws.announce(ui.message);
          ensureLive(ws, { force: true });
          ws.rerender();
        }, "btn small ghost", { "data-assign-undo": "" })
      : null;

  return frame(
    h("p", {}, pickable.length ? `${pickable.length} accepted ${pickable.length === 1 ? "activity" : "activities"} can be assigned.` : "Accept a recommendation that links to an activity, then assign it here. Frames, talk prompts and sentence sets are teaching resources, not assignments."),
    h("p", { class: "fine" }, `Class: ${cls.title || "My class"} (${cls.code}), ${current.length} of 30 assignments used. Assignments go to every student in the class.`),
    h("label", { class: "pi-field", for: "actDue" }, h("span", {}, "Due date (optional)"), due),
    !plan.ok && pickable.length && plan.error !== "nothing-new" ? h("p", { class: "pi-note", role: "alert" }, errorText(plan.error)) : null,
    plan.error === "nothing-new" && pickable.length ? h("p", { class: "fine" }, errorText("nothing-new")) : null,
    h("div", { class: "pi-row" }, btn("Review assignment", () => {
      ui.confirm = true;
      ws.rerender();
      document.getElementById("actConfirmT")?.focus();
    }, "btn small", { id: "actReview", disabled: !plan.ok, "data-assign-review": "" }), undo),
    confirmBox,
    status,
  );
}

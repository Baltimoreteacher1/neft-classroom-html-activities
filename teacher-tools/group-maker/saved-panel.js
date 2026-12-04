// Saved arrangements panel (teacher-tools/group-maker/saved-panel.js).
import { reconcile } from "./grouping.js";
import { reseat } from "./seating-ui.js";
import { MAX_SAVED_ARRANGEMENTS, normalizeSaved } from "./store.js";

export function createSaved(app) {
  const { state, el, toast, $, save, ids, renderAll } = app;

function saveArrangement() {
  if (state.groups.length < 1) return toast("Make groups first.");
  if (state.saved.length >= MAX_SAVED_ARRANGEMENTS)
    return toast(
      `You have ${MAX_SAVED_ARRANGEMENTS} saved arrangements. Delete one to save another.`,
    );
  const input = $("save-name");
  const entry = normalizeSaved({
    name: input.value.trim() || `Arrangement ${state.saved.length + 1}`,
    savedAt: Date.now(),
    groups: state.groups,
    seats: state.seats,
    preset: state.preset,
    cols: state.cols,
    names: Object.fromEntries(app.students.map((s) => [s.id, s.name])),
  });
  state.saved.unshift(entry);
  input.value = "";
  save();
  renderSaved();
  toast(
    app.storageOk ? `Saved "${entry.name}".` : "Saved for this visit only: browser storage is blocked.",
  );
}

function loadArrangement(a) {
  const known = a.groups.flat().filter((id) => app.byId.has(id));
  if (!known.length)
    return toast("None of the app.students in this arrangement are in your current list.");
  const { groups, missing, added } = reconcile(a.groups, ids());
  state.groups = groups;
  state.preset = a.preset;
  state.cols = a.cols;
  reseat(state, ids());
  const seatsFit =
    a.seats.filter((id) => app.byId.has(id)).length === app.students.length &&
    a.seats.length === state.seats.length;
  if (seatsFit) state.seats = [...a.seats];
  state.locks = {};
  save();
  const lines = [];
  if (missing.length)
    lines.push(
      `No longer in your list, left out: ${missing.map((id) => a.names[id] || "unknown student").join(", ")}.`,
    );
  if (added.length)
    lines.push(
      `New since you saved, placed in the smallest groups: ${added.map((id) => app.byId.get(id).name).join(", ")}.`,
    );
  renderAll();
  $("messages").prepend(
    ...lines.map((t) => el("div", { className: "tt-note is-info", textContent: t })),
  );
  toast(`Loaded "${a.name}".`);
}

function renderSaved() {
  const host = $("saved");
  if (!state.saved.length) {
    host.replaceChildren(
      el("div", {
        className: "tt-empty",
        textContent: "No saved arrangements yet. Name this one and save it to reuse it later.",
      }),
    );
    return;
  }
  const rows = state.saved.map((a) => {
    const load = el("button", { type: "button", className: "tt-btn", textContent: "Load" });
    load.setAttribute("aria-label", `Load ${a.name}`);
    load.addEventListener("click", () => loadArrangement(a));
    const del = el("button", {
      type: "button",
      className: "tt-btn is-danger",
      textContent: "Delete",
    });
    del.setAttribute("aria-label", `Delete ${a.name}`);
    del.addEventListener("click", () => {
      if (!del.dataset.armed) {
        del.dataset.armed = "1";
        del.textContent = "Confirm delete";
        setTimeout(() => {
          if (del.isConnected) {
            delete del.dataset.armed;
            del.textContent = "Delete";
          }
        }, 3500);
        return;
      }
      state.saved = state.saved.filter((x) => x.id !== a.id);
      save();
      renderSaved();
    });
    const info = `${a.groups.length} groups, ${a.groups.flat().length} app.students`;
    return el(
      "li",
      {},
      el("span", {}, el("strong", { textContent: a.name }), el("small", { textContent: info })),
      el("span", { className: "tt-row" }, load, del),
    );
  });
  host.replaceChildren(el("ul", { className: "gm-saved-list" }, ...rows));
}


  return { renderSaved, saveArrangement };
}

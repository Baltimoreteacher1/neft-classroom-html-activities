// Flexible Groups (Part 2 Feature 6): reads the SAME anonymous evidence a class already collects
// (classEvidence - no names, no stored levels) and suggests temporary groups. A teacher can drag a
// student between groups and print station cards. Nothing here is transmitted anywhere; it is a
// local re-reading of data the class already has.
import { h } from "../core/dom.js";
import { classEvidence } from "../core/evidence.js";
import {
  flexibleGroupsEnabled,
  moveSeat,
  stationCardsHtml,
  suggestGroups,
} from "../../../shared/bcpss/flexible-groups.mjs";

const OVERRIDE_KEY = "bcpss:flag:flexible_groups";

function readLocalOverride() {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    /* storage blocked: behave as if no override was set */
  }
  return null;
}

function setLocalOverride(value) {
  try {
    if (value == null) localStorage.removeItem(OVERRIDE_KEY);
    else localStorage.setItem(OVERRIDE_KEY, String(Boolean(value)));
  } catch {
    /* storage blocked: the toggle has no effect, same as leaving it unset */
  }
}

function isOn() {
  const local = readLocalOverride();
  return typeof local === "boolean" ? local : flexibleGroupsEnabled();
}

function groupNode(group, index, groups, onMove) {
  const seats = group.seats.map((seat) => {
    const chip = h(
      "span",
      { class: "st-tag", draggable: "true", "data-seat": String(seat), tabindex: "0" },
      `#${seat}`,
    );
    chip.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", String(seat));
    });
    return chip;
  });
  const drop = h(
    "div",
    { class: "st-card fg-group", "data-group-index": String(index) },
    h("h3", {}, `Station ${index + 1}`),
    h("p", { class: "st-hint" }, group.reason),
    h(
      "div",
      { class: "fg-seats" },
      seats.length ? seats : h("span", { class: "st-hint" }, "(no students yet)"),
    ),
  );
  drop.addEventListener("dragover", (e) => e.preventDefault());
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    const seat = Number(e.dataTransfer.getData("text/plain"));
    if (Number.isFinite(seat)) onMove(seat, index);
  });
  return drop;
}

export function renderFlexibleGroups({ root, classId, unitTitle = "" }) {
  root.replaceChildren();
  const enable = h(
    "label",
    { class: "st-field" },
    h("input", { type: "checkbox", checked: isOn() }),
    " Suggest flexible groups from this class's evidence",
  );
  const body = h("div", { class: "fg-body" });
  let groups = [];
  const paint = () => {
    const attempts = classEvidence(classId);
    groups = groups.length ? groups : suggestGroups(attempts);
    body.replaceChildren();
    if (!isOn()) return;
    if (!attempts.length) {
      body.append(h("p", { class: "st-hint" }, "No evidence has been added for this class yet."));
      return;
    }
    const print = h("button", { class: "st-btn", type: "button" }, "Print station cards");
    print.addEventListener("click", () => {
      const win = window.open("", "_blank", "noopener");
      if (win) {
        win.document.write(stationCardsHtml(groups, unitTitle));
        win.document.close();
      }
    });
    const onMove = (seat, toIndex) => {
      groups = moveSeat(groups, seat, toIndex);
      paint();
    };
    body.append(
      h(
        "p",
        { class: "st-hint" },
        "Drag a student chip between stations. Numbers are seat order only - never a name or stored level.",
      ),
      h(
        "div",
        { class: "fg-groups" },
        groups.map((g, i) => groupNode(g, i, groups, onMove)),
      ),
      print,
    );
  };
  enable.querySelector("input").addEventListener("change", (e) => {
    setLocalOverride(e.target.checked);
    groups = [];
    paint();
  });
  root.append(enable, body);
  paint();
}

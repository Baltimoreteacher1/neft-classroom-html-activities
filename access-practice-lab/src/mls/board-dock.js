// Math Literacy Studio: the floating Thinking Board launcher. Every page of the studio gets a "Thinking board" button
// that opens the same board (src/mls/board-ui.js) in a panel beside the activity, so a learner can draw, move pieces,
// build cubes or jot notes while they read, explain, practise or play. The panel is not modal: the activity stays
// usable underneath. On the Language Quest listening station the board is already inline, so the button steps aside.
// One board per skill (the same board follows a learner from Listen to Read to Word Lab); pages with no skill share one
// board per page. Everything stays on this device (src/mls/board-host.js).
import { gradeOfId, parseGrade } from "./grades.js";
import { attachBoardTo, hasInlineBoard, onInlineChange, releaseBoard } from "./board-host.js";
import { h } from "./ui-kit.js";

const SKILL = /^g[0-8]\.[a-z0-9-]+$/i;
let wasOpen = false; // survives moving between pages of the studio
let parts = null;

/** The board key and grade for the page the learner is on. */
export function boardFor(route = {}, search = "") {
  const sub = String(route.sub || "").toLowerCase();
  const id = route.id || "home";
  const key = SKILL.test(sub) ? sub : `ml:${id}${sub ? `:${sub}` : ""}`.slice(0, 60);
  const q = new URLSearchParams(search).get("grade");
  const grade = SKILL.test(sub) ? gradeOfId(sub) : (parseGrade(sub) ?? parseGrade(q));
  return { key, grade };
}

export function mountDock(ctx, S) {
  unmountDock();
  const { key, grade } = boardFor(ctx?.route, location.search);
  const label = S("Thinking board", "Tablero para pensar");
  const btn = h("button", { type: "button", class: "mlb-dock", "aria-expanded": "false", "aria-controls": "mlb-drawer" }, h("span", { class: "mlb-dock-ico", "aria-hidden": "true" }, "✎"), h("span", { class: "mlb-dock-lbl" }, label));
  const close = h("button", { type: "button", class: "mlb-btn mlb-drawer-close" }, S("Close", "Cerrar"));
  const body = h("div", { class: "mlb-drawer-body" });
  const drawer = h("div", { class: "mlb-drawer", id: "mlb-drawer", role: "dialog", "aria-label": label, hidden: true }, h("div", { class: "mlb-drawer-top" }, close), body);
  document.body.append(btn, drawer);

  const setOpen = (open, { focus = true } = {}) => {
    wasOpen = open;
    drawer.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      attachBoardTo(body, { skillId: key, grade, S });
      if (focus) close.focus();
    } else if (focus) btn.focus();
  };
  const sync = (inline) => {
    btn.hidden = inline;
    if (inline && !drawer.hidden) setOpen(false, { focus: false });
  };
  const onKey = (e) => {
    if (e.key === "Escape" && !drawer.hidden) {
      e.preventDefault();
      setOpen(false);
    }
  };
  btn.addEventListener("click", () => setOpen(drawer.hidden));
  close.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", onKey);
  const off = onInlineChange(sync);
  parts = { btn, drawer, off, onKey };
  sync(hasInlineBoard());
  if (wasOpen && !hasInlineBoard()) setOpen(true, { focus: false });
}

export function unmountDock() {
  if (!parts) return;
  const { btn, drawer, off, onKey } = parts;
  parts = null;
  off();
  document.removeEventListener("keydown", onKey);
  releaseBoard(); // saves the board and lets go; the next page rebuilds it from this device
  btn.remove();
  drawer.remove();
}

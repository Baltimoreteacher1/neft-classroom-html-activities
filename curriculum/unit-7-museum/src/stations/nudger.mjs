// Arrow buttons for the number line and the plane: an alternative to dragging for touch and switch users.
import { text } from "../i18n/i18n.mjs";
import { btn, h, iconBtn } from "../dom.mjs";

export function nudger({ plane, vertical, fine, onMove, onDrop }) {
  let small = false;
  const go = (dx, dy) => () => onMove(dx, dy, small);
  const keys = [];
  if (plane || !vertical) keys.push(iconBtn("left", "nudge.left", go(-1, 0), "nudge"));
  if (plane || vertical) keys.push(iconBtn("down", "nudge.down", go(0, -1), "nudge"), iconBtn("up", "nudge.up", go(0, 1), "nudge"));
  if (plane || !vertical) keys.push(iconBtn("right", "nudge.right", go(1, 0), "nudge"));
  const toggle = fine
    ? btn("nudge.small", () => {
        small = !small;
        toggle.setAttribute("aria-pressed", String(small));
      }, "chip", { "aria-pressed": "false" })
    : null;
  return { el: h("div", { class: "nudger", role: "group", "aria-label": text("nudge.group") }, keys, toggle, onDrop ? btn("nudge.drop", onDrop, "chip") : null) };
}

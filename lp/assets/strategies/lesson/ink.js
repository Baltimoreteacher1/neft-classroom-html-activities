// A drawing layer for the projector: the teacher circles and underlines over the lesson. Nothing is saved.
import { btn, el } from "./dom.js";

export function inkLayer(root, say) {
  let canvas = null;
  const off = () => { canvas?.remove(); canvas = null; toggle.textContent = say("ink"); toggle.setAttribute("aria-pressed", "false"); wipe.hidden = true; };
  const toggle = btn(say("ink"), () => {
    if (canvas) return off();
    const stage = root.querySelector(".lx-stage");
    const box = stage.getBoundingClientRect();
    canvas = el("canvas", { class: "lx-ink", "aria-hidden": "true" });
    canvas.width = box.width;
    canvas.height = box.height;
    const c = canvas.getContext("2d");
    c.strokeStyle = "#c2452d";
    c.lineWidth = 5;
    c.lineCap = "round";
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); c.beginPath(); c.moveTo(...at(e)); });
    canvas.addEventListener("pointermove", (e) => { if (e.buttons) { c.lineTo(...at(e)); c.stroke(); } });
    stage.append(canvas);
    toggle.textContent = say("inkOff");
    toggle.setAttribute("aria-pressed", "true");
    wipe.hidden = false;
  }, { class: "lx-btn lx-quiet", "aria-pressed": "false" });
  const wipe = btn(say("inkClear"), () => canvas?.getContext("2d").clearRect(0, 0, canvas.width, canvas.height), { class: "lx-btn lx-quiet", hidden: true });
  return el("span", { class: "lx-inktools" }, toggle, wipe);
}

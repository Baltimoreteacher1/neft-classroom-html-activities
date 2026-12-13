import { $, $$, escapeHtml as esc, store } from "./lib.js";

const root = $(".cy");
const key = "mission:our-place";
const steps = $$(".cy-desk section");
const board = $("#cy-map");
const base = board.innerHTML;
const fields = $$("input,textarea", root);
const read = (name) => $('input[name="' + name + '"]:checked', root)?.value || "";
const facts = () => $$("[name=pin]:checked", root);
const note = (name) => $('textarea[name="' + name + '"]', root);
const status = $("#cy-status");
const error = $("#cy-error");
const teacher = $("#cy-teacher");
const names = { sail: "Shade the bricks", move: "Move the benches" };
const effect = {
  sail: "The sail shades both seats near the library. It uses all six tokens.",
  move: "Both seats gain tree shade. Four tokens remain, but rain can leave the seats surrounded by water.",
  "": "At noon the benches sit in full sun. A path separates them from a shady tree.",
};
const why = {
  heat: {
    sail: "The new sail shades the hotter surface. We have not measured it yet.",
    move: "The benches move to the cooler side.",
  },
  water: {
    sail: "The seats stay on fast-draining bricks. A sail may not stop rain.",
    move: "Readers may need another spot until the puddle dries.",
  },
  path: {
    sail: "The supports stay outside the cart route.",
    move: "The benches stay beside the path so Sam can pass.",
  },
};
let step = 0;
let saved = store.get(key);
function snapshot() {
  return {
    step,
    checks: fields.filter((f) => f.checked).map((f) => f.name + ":" + f.value),
    draft: note("draft").value,
    reason: note("reason").value,
  };
}
function valid(i) {
  return [
    true,
    read("need"),
    facts().length === 2,
    read("first"),
    read("final") && note("reason").value.trim(),
    true,
  ][i];
}
function restore() {
  for (const f of fields) {
    if (f.type === "textarea")
      f.value = typeof saved[f.name] === "string" ? saved[f.name].slice(0, f.maxLength) : "";
    else f.checked = saved.checks.includes(f.name + ":" + f.value);
  }
  step = 0;
  while (step < 5 && step < saved.step && valid(step)) step++;
  render();
}
function picture(plan, prefix) {
  const markup = plan ? $("#cy-" + plan).innerHTML : base;
  return markup.replaceAll((plan || "start") + "-", prefix + "-");
}
function applyPins(container, pins) {
  for (const g of $$("[data-pin]", container))
    g.classList.toggle("cy-off", !pins.some((p) => p.value === g.dataset.pin));
}
function showMap() {
  const plan = step === 3 ? read("first") : step === 4 ? read("final") : "";
  const pins = step >= 2 ? facts() : [];
  board.innerHTML = picture(plan, "current");
  applyPins(board, pins);
  $("#cy-caption").textContent =
    effect[plan] + (step === 2 ? " " + pins.length + " of 2 facts pinned." : "");
  $("#cy-why").hidden = !plan;
  if (plan)
    $("#cy-why div").innerHTML = pins
      .map(
        (p) => `<p><strong>${p.nextElementSibling.textContent}</strong> ${why[p.value][plan]}</p>`,
      )
      .join("");
  for (const p of $$("[name=pin]", root)) p.disabled = !p.checked && pins.length >= 2;
}
function card() {
  const first = read("first"),
    final = read("final");
  const question = $("#cy-q .cy-voice:not([hidden]) p").textContent;
  $("#cy-card").innerHTML =
    `<div class="cy-pair">${[first, final].map((plan, i) => `<figure><figcaption>${i ? "Final" : "First"} · ${names[plan]}</figcaption>${picture(plan, "card" + i)}</figure>`).join("")}</div>
 <p>Sam asked, “${question}”</p>
 <p>I ${first === final ? "kept my plan" : "changed my plan"} after considering rain. I recommend that we <strong>${names[final].toLowerCase()}</strong>.</p>
 <p>${read("need") === "cart" ? "I considered Sam’s need for a clear path." : "I considered readers who want to stay near the library."}</p>
 <ol>${facts()
   .map((f) => `<li>${f.nextElementSibling.textContent}</li>`)
   .join("")}</ol>
 <p class="cy-reason" dir="auto">${esc(note("reason").value)}</p>`;
  applyPins($("#cy-card"), facts());
}
function focusHeading(el) {
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  root.scrollIntoView({ block: "start" });
}
function render(focus = true) {
  error.textContent = "";
  status.textContent = "";
  for (const a of $$("audio", root)) a.pause();
  steps.forEach((s, i) => {
    s.hidden = i !== step;
  });
  $(".cy-grid").classList.toggle("cy-finish", step === 5);
  $("#cy-progress").textContent =
    ["Explore", "Listen", "Read", "Rehearse", "Revise", "Reflect"][step] +
    " · " +
    (step + 1) +
    " of 6";
  $("[data-back]").hidden = !step;
  $("[data-next]").textContent = [
    "Meet the neighbors",
    "Check the evidence",
    "Make a plan",
    "Hear Sam’s question",
    "Make my card",
    "Print or save PDF",
  ][step];
  $$("#cy-q .cy-voice").forEach((v, i) => {
    v.hidden = i !== (read("first") === "move" ? 1 : 0);
  });
  showMap();
  if (step === 5) card();
  if (focus) focusHeading($("h2", steps[step]));
}
function printView(view) {
  root.dataset.print = view;
  window.print();
}
window.addEventListener("afterprint", () => delete root.dataset.print);
$("[data-next]").onclick = () => {
  if (step === 5) return printView("card");
  if (!valid(step)) {
    error.textContent = [
      "",
      "Choose one need to consider.",
      "Pin two facts to take with you.",
      "Choose a plan to try.",
      "Choose a final plan and write a reason.",
    ][step];
    return;
  }
  if (step === 3 && !read("final"))
    $('input[name=final][value="' + read("first") + '"]').checked = true;
  step++;
  render();
};
$("[data-back]").onclick = () => {
  step--;
  render();
};
root.addEventListener("input", (e) => {
  status.textContent = "";
  error.textContent = "";
  if (e.target.name === "first") {
    for (const f of $("[name=final]", root).closest("section").querySelectorAll("input"))
      f.checked = false;
  }
  if (e.target.matches("input")) showMap();
});
root.addEventListener(
  "play",
  (e) => {
    for (const a of $$("audio", root)) if (a !== e.target) a.pause();
  },
  true,
);
$("[data-save]").onclick = () => {
  const data = snapshot();
  store.set(key, data);
  saved = data;
  $("#cy-resume")?.remove();
  let ok = false;
  try {
    ok = localStorage.getItem("lp:" + key) === JSON.stringify(data);
  } catch {}
  status.textContent = ok
    ? "Saved on this device. Save again after changes."
    : "This browser couldn’t save. Keep this tab open or print your card.";
};
$("[data-clear]").onclick = () => {
  store.remove(key);
  $("#cy-resume")?.remove();
  status.textContent = store.get(key)
    ? "Could not remove this copy. Check your browser’s storage settings."
    : "Saved copy removed. This tab still has your work.";
};
$("[data-teach]").onclick = (e) => {
  teacher.hidden = !teacher.hidden;
  $("#cy-work").hidden = !teacher.hidden;
  $("[data-save]").hidden = !teacher.hidden;
  e.target.textContent = teacher.hidden ? "Teacher preview" : "Return to mission";
  for (const a of $$("audio", root)) a.pause();
  focusHeading(teacher.hidden ? $("h2", steps[step]) : $("h2", teacher));
};
$("[data-paper]").onclick = () => printView("paper");
$("[data-guide]").onclick = () => printView("guide");
teacher.hidden = true;
for (const el of $$(".cy-row,[data-save],[data-teach]", root)) el.hidden = false;
root.classList.add("cy-ready");
if (Array.isArray(saved?.checks)) {
  const resume = document.createElement("button");
  resume.id = "cy-resume";
  resume.textContent = "Resume saved work";
  resume.onclick = () => {
    restore();
    resume.remove();
  };
  $("#cy-nav").append(resume);
}
render(false);

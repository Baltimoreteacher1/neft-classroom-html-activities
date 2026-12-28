// One problem on screen: prompt, model, answer control, targeted feedback. The grader decides; this file only shows.
import { btn, announce, h, icon, iconBtn } from "../dom.mjs";
import { hasKey, text } from "../i18n/i18n.mjs";
import { grade, isBlank } from "../grading/grade.mjs";
import { cue } from "../sound.mjs";
import { canSpeak, speak } from "../speech.mjs";
import { choiceInput, entryInput, orderInput, sortInput } from "./inputs.mjs";
import { createLine } from "./line.mjs";
import { createPlane } from "./plane.mjs";

export function answerMessage(item) {
  if (item.type === "pair" || item.type === "plot") return { k: "expr.pt", p: { p: { pt: item.answer } } };
  if (item.type === "choice") return item.options.find((o) => o.id === item.answer).text;
  if (item.type === "order") return { raw: both((L) => item.answer.map((a) => text({ k: "expr.num", p: { a: { q: a } } }, L)).join(item.up ? " < " : " > ")) };
  if (item.type === "sort") return { raw: both((L) => item.cards.map((c) => `${text(c.text, L)} ${text(c.truth ? "claims.true" : "claims.false", L)}`).join(" · ")) };
  if (item.type === "design") return { raw: both((L) => `${text("key.sample", L)} ${item.sample.map((p) => text({ k: "expr.pt", p: { p: { pt: p } } }, L)).join(", ")}`) };
  return { k: "expr.num", p: { a: { q: item.answer } } };
}
const both = (fn) => ({ en: fn("en"), es: fn("es") });

/** The hint for a wrong answer: the item's own note when it has one, else the shared hint for that misconception. */
export const hintFor = (item, code) => item.notes?.[code] ?? (hasKey(`h.${code}`) ? `h.${code}` : "h.check");

export const figure = (view, vertical) => (view.kind === "line" ? createLine(view, { vertical }) : createPlane(view));

/**
 * @param ctx { scene, vertical, guided, teacher, onAnswer(ok, code), onNext(ok), nextLabel(ok), heading }
 */
export function createQuestion(item, ctx) {
  const { scene } = ctx;
  let first = true;
  let done = false;
  const submit = () => check();
  const model = h("div", { class: "model" });
  let control;
  const editable = item.type === "place" || item.type === "plot" || item.type === "design";
  if (item.type === "place") {
    control = createLine(item.show, { vertical: ctx.vertical, editable: true, onEnter: submit, onChange: (v) => scene.cursor(v) });
  } else if (item.type === "plot" || item.type === "design") {
    control = createPlane(item.show, { editable: true, many: item.type === "design" ? 4 : 0, onEnter: submit, onChange: (p) => scene.cursor(p) });
  } else if (item.type === "choice") control = choiceInput(item, { onEnter: submit });
  else if (item.type === "order") control = orderInput(item);
  else if (item.type === "sort") control = sortInput(item);
  else control = entryInput(item, { onEnter: submit });

  if (editable) model.append(control.el);
  else if (item.show) model.append(figure(item.show, ctx.vertical).el);
  scene.show(item.show ?? null, ctx.vertical);
  scene.pick(editable ? (x, y) => !done && control.near(x, y) : null);

  const feedback = h("div", { class: "feedback", role: "group", "aria-live": "off" });
  const checkBtn = btn("q.check", submit, "btn primary");
  const help = h("details", { class: "help" }, h("summary", {}, icon("drop"), h("span", { msg: "q.hint" })), h("p", { msg: item.help }));
  if (ctx.guided) help.open = true;
  const read = canSpeak() ? iconBtn("speak", "q.read", () => speak(item.prompt, ...(item.options ?? []).map((o) => o.text), ...(item.cards?.[0]?.text ? item.cards.map((c) => c.text) : [])), "icon-btn soft") : null;
  const title = h("h3", { class: "prompt", tabindex: "-1", msg: item.prompt });
  const actions = h("div", { class: "actions" }, checkBtn, item.type === "design" ? btn("q.clear", () => control.clear(), "btn quiet") : null);
  const el = h("article", { class: `question type-${item.type} ${item.nil ? "by-nil" : ""}` },
    ctx.heading ? h("p", { class: "q-head", msg: ctx.heading }) : null, item.nil ? h("p", { class: "nil-tag", msg: "q.nil" }) : null,
    h("div", { class: "prompt-row" }, title, read), model, editable ? null : control.el, help, actions, feedback,
    ctx.teacher ? h("p", { class: "key" }, icon("key"), h("strong", { msg: "key.label" }), " ", h("span", { msg: answerMessage(item) })) : null);

  function check() {
    if (done) return;
    const result = grade(item, control.value());
    if (isBlank(result) || (item.type === "place" || item.type === "plot" ? !control.value() : false)) {
      const code = editable ? (item.type === "design" ? "corners" : "placing") : result.code;
      show("note", hasKey(`h.${code}`) ? `h.${code}` : "h.empty", []);
      return;
    }
    if (first) {
      first = false;
      ctx.onAnswer?.(result.ok, result.code);
    }
    control.clearMarks?.();
    control.mark?.(result.ok, result);
    if (result.ok) {
      done = true;
      control.lock();
      checkBtn.remove();
      help.remove();
      if (item.reveal) {
        model.replaceChildren(figure(item.reveal, ctx.vertical).el);
        scene.show(item.reveal, ctx.vertical);
        scene.cursor(null);
      }
      scene.celebrate("spark");
      cue("right");
      show("right", item.why, [btn(ctx.nextLabel?.(true) ?? "q.next", () => ctx.onNext(true), "btn primary")]);
    } else {
      cue("miss");
      scene.celebrate("miss");
      checkBtn.hidden = true;
      const again = btn("q.fix", () => {
        control.clearMarks?.();
        control.unlock?.();
        checkBtn.hidden = false;
        feedback.replaceChildren();
        feedback.className = "feedback";
        control.focus();
      }, "btn quiet");
      if (!editable) control.lock();
      show("miss", hintFor(item, result.code), [btn(ctx.nextLabel?.(false) ?? "q.similar", () => ctx.onNext(false), "btn primary"), again]);
    }
  }
  function show(kind, msg, buttons) {
    const headline = { right: "q.right", miss: "q.miss", note: "q.note" }[kind];
    feedback.className = `feedback ${kind}`;
    feedback.replaceChildren(h("p", { class: "fb-head" }, h("strong", { msg: headline })), h("p", { class: "fb-text", msg }), h("div", { class: "actions" }, buttons));
    announce(`${text(headline)} ${text(msg)}`);
    if (kind !== "note") buttons[0]?.focus({ preventScroll: true });
    feedback.scrollIntoView?.({ block: "nearest", behavior: "auto" });
  }
  return { el, focus: () => title.focus({ preventScroll: true }), item };
}

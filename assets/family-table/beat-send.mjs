// Send: one number measured at home. With a class code it joins the class's anonymous graph through the existing Class
// Investigation store; without one it stays on this device and the family is told what to say in class.
import { normalizeClassCode } from "../class-investigation/contract.js";
import { createStore, safeStorage } from "../class-investigation/store.js";
import { createClient, flushQueue } from "../class-investigation/sync.js";
import { getTemplate } from "../class-investigation/templates.js";
import { button, h, note, numberBox, t } from "./kit.mjs";

const RAISE = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n) => [...String(n)].map((d) => RAISE[d]).join("");
const show = (n) => n.toLocaleString("en-US");

/** The math of the family's own measurement, ready for the lesson's result sentence. */
export const RESULTS = Object.freeze({
  "paper-folds": ({ folds: n }) => ({ n, v: show(2 ** n), p: `2${sup(n)}` }),
  "big-small-steps": ({ bigSteps: a, smallSteps: b }) => ({ a, b, c: a * 2, d: b * 2 }),
  "paper-triangle": ({ base: b, height: k }) => ({ b, h: k, v: show((b * k) / 2) }),
});
const rangeWords = {
  bad: { en: "Use a number from {a} to {b}.", es: "Usen un número del {a} al {b}." },
  step: { en: "Round to the nearest half.", es: "Redondeen al medio más cercano." },
  whole: { en: "Use a whole number.", es: "Usen un número entero." },
};

export function mount(ctx) {
  const { content, common, state } = ctx;
  const c = content.send;
  const w = common.send;
  const template = getTemplate(c.template);
  const storage = safeStorage();
  const store = createStore(storage, { key: "ewl.classInvestigation.table.v1" });
  const client = createClient();
  if (store.pending().length) flushQueue(store, client);

  function ask() {
    const say = note();
    const boxes = template.fields.map((f) => ({
      f,
      box: numberBox({ label: f.label, decimal: f.step < 1, onenter: () => use() }),
    }));
    function use() {
      const values = {};
      for (const { f, box } of boxes) {
        values[f.id] = box.get();
        const one = values[f.id] == null || values[f.id] < f.min || values[f.id] > f.max;
        const off = !one && Math.abs(values[f.id] / f.step - Math.round(values[f.id] / f.step)) > 1e-9;
        box.bad(one || off);
        if (one || off) {
          say.set(one ? rangeWords.bad : f.step === 1 ? rangeWords.whole : rangeWords.step, "try", { a: f.min, b: f.max });
          box.input.focus();
          return;
        }
      }
      state.values = values;
      ctx.finish("send");
      ctx.save();
      result();
    }
    ctx.screen(
      h("h2", {}, t(content.launch.send)),
      h("h3", {}, t(w.do)),
      h("ol", { class: "ft-do" }, c.steps.map((x) => h("li", {}, t(x)))),
      h("div", { class: "ft-fields" }, boxes.map(({ f, box }) => h("div", {}, box.el, h("span", { class: "ft-unit" }, t(f.unit))))),
      say.el,
      button(t(common.nav.next), use, "ft-btn ft-btn--gold"),
    );
  }

  function result() {
    ctx.screen(
      h("h2", {}, t(w.bring)),
      h("p", { class: "ft-frame" }, t(c.result, RESULTS[c.template](state.values))),
      h("p", { class: "ft-lead" }, t(c.wonder)),
      classCode(),
      button(t(common.nav.finish), () => ctx.end(), "ft-btn ft-btn--gold"),
      button(t(w.again), ask, "ft-link"),
    );
  }

  function classCode() {
    const say = note();
    const input = h("input", { id: "ft_code", class: "ft-num ft-num--code", type: "text", autocomplete: "off", autocapitalize: "characters", maxlength: 8 });
    const known = store.state.code || homeCode(storage);
    if (known) input.value = known;
    const send = async () => {
      const code = normalizeClassCode(input.value);
      if (!code) return say.set(w.codeBad);
      go.disabled = true;
      const info = await client.info(code);
      go.disabled = false;
      if (info.status === 404) return say.set(w.codeNone);
      store.joinClass(code);
      const open = info.data?.investigations?.some((i) => i.templateId === template.id && i.status === "open");
      if (info.ok && (info.data.active !== template.id || !open)) return say.set(w.codeOther);
      store.setInvestigation(template.id, {});
      const added = store.add({ values: state.values, source: "home" });
      if (!added.ok) return say.set(w.codeFull);
      await flushQueue(store, client);
      const entry = store.state.queue.find((q) => q.entryId === added.entry.entryId);
      if (entry && entry.status === "rejected") return say.set(w.codeOther);
      go.hidden = true;
      say.set(!entry || entry.status === "sent" ? w.sent : w.offline, "good");
    };
    const go = button(t(w.codeUse), send, "ft-btn ft-btn--quiet");
    return h(
      "details",
      { class: "ft-code", open: Boolean(known) },
      h("summary", {}, t(w.code)),
      h("label", { for: "ft_code" }, t(w.codeLabel)),
      h("div", { class: "ft-row" }, input, go),
      say.el,
      h("p", { class: "ft-small" }, t(w.privacy)),
    );
  }
  if (state.values && template.fields.every((f) => Number.isFinite(state.values[f.id]))) result();
  else ask();
}

/** A class this device already joined from the Home Mission card, so nobody types the code twice. */
function homeCode(storage) {
  try {
    return normalizeClassCode(JSON.parse(storage.getItem("ewl.classInvestigation.home.v1") || "{}").code);
  } catch {
    return "";
  }
}

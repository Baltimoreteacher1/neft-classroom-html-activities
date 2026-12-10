// Enhanced ACCESS Online item interactions for WIDA Practice Tests:
//   - multi:    Select Two (accessible checkboxes, quiet "X of 2 selected" status, deterministic set grading)
//   - order:    Sequence / Order the Steps (ordered list with Move Up / Move Down buttons, exact-order grading)
//   - evidence: Select Evidence Sentence (clickable sentence buttons with aria-pressed, exact-id grading)
//
// Pure state helpers so Node unit tests can exercise every interaction without a browser.
import { html, raw } from "../util.js";

export const ENHANCED_TYPES = ["multi", "order", "evidence"];

export const isEnhancedType = (type) => ENHANCED_TYPES.includes(type);

const tHtml = (I, en, es) => (I?.T ? I.T(en, es) : en);
const tStr = (I, en, es) => (I?.S ? I.S(en, es) : en);

const closest = (target, selector) =>
  typeof target?.closest === "function" ? target.closest(selector) : null;

const readAttr = (el, attr, dataKey) =>
  (typeof el?.getAttribute === "function" ? el.getAttribute(attr) : null) ??
  el?.dataset?.[dataKey] ??
  null;

const isLockedEl = (el) =>
  Boolean(el?.disabled) || readAttr(el, "data-locked", "locked") === "1";

const optionIdsOf = (item) =>
  Array.isArray(item?.options) ? item.options.map((o) => o.id) : [];

/** Whether the learner has provided a complete answer for an enhanced item. */
export function isEnhancedAnswered(item, answer) {
  if (!item || answer == null) return false;
  if (item.type === "multi") {
    return (
      Array.isArray(answer) &&
      answer.length === 2 &&
      new Set(answer).size === 2 &&
      answer.every((id) => typeof id === "string" && id.length > 0)
    );
  }
  if (item.type === "order") {
    const expectedLen = Array.isArray(item.options) && item.options.length
      ? item.options.length
      : Array.isArray(item.answer)
        ? item.answer.length
        : 0;
    return (
      expectedLen > 0 &&
      Array.isArray(answer) &&
      answer.length === expectedLen &&
      new Set(answer).size === expectedLen &&
      answer.every((id) => typeof id === "string" && id.length > 0)
    );
  }
  if (item.type === "evidence") {
    return typeof answer === "string" && answer.length > 0;
  }
  return false;
}

/** Deterministic grading for enhanced item types. */
export function isEnhancedCorrect(item, answer) {
  if (!item || !isEnhancedAnswered(item, answer)) return false;
  if (item.type === "multi") {
    if (!Array.isArray(item.answer) || item.answer.length !== 2) return false;
    const got = [...answer].sort();
    const want = [...item.answer].sort();
    return got[0] === want[0] && got[1] === want[1];
  }
  if (item.type === "order") {
    if (!Array.isArray(item.answer) || answer.length !== item.answer.length) return false;
    return answer.every((id, i) => id === item.answer[i]);
  }
  if (item.type === "evidence") {
    return answer === item.answer;
  }
  return false;
}

/** Render the accessible interactive markup for `multi`, `order`, or `evidence`. */
export function enhancedChoiceHTML(item, chosen, locked = false, I = null) {
  if (!item) return "";
  if (item.type === "multi") return multiHTML(item, chosen, locked, I);
  if (item.type === "order") return orderHTML(item, chosen, locked, I);
  if (item.type === "evidence") return evidenceHTML(item, chosen, locked, I);
  return "";
}

function multiHTML(item, chosen, locked, I) {
  const selected = Array.isArray(chosen) ? chosen : [];
  const count = selected.length;
  const atLimit = count >= 2;
  return html`<fieldset class="wt-choices wt-multi" data-wt-multi-group="${item.id}">
    <legend class="visually-hidden">${item.stem}</legend>
    <p class="wt-multi-status" role="status" aria-live="polite">
      ${tHtml(I, `${count} of 2 selected`, `${count} de 2 seleccionadas`)}
    </p>
    ${(item.options || []).map((o, i) => {
      const checked = selected.includes(o.id);
      const disabled = locked || (!checked && atLimit);
      return html`<label class="wt-choice wt-choice-multi ${checked ? "is-selected" : ""}">
        <input
          type="checkbox"
          name="q-${item.id}"
          value="${o.id}"
          data-wt-multi="${item.id}"
          ${raw(checked ? "checked" : "")}
          ${raw(disabled ? "disabled" : "")}
          ${raw(locked ? 'data-locked="1"' : "")}
        />
        <span class="wt-choice-mark" aria-hidden="true">${"ABCDEF"[i] || i + 1}</span>
        <span class="wt-choice-text">${o.text}</span>
      </label>`;
    })}
  </fieldset>`;
}

function resolvedOrder(item, chosen) {
  const options = Array.isArray(item.options) ? item.options : [];
  const byId = new Map(options.map((o) => [o.id, o]));
  if (
    Array.isArray(chosen) &&
    chosen.length === options.length &&
    chosen.every((id) => byId.has(id))
  ) {
    return chosen.map((id) => byId.get(id));
  }
  return options;
}

function orderHTML(item, chosen, locked, I) {
  const ordered = resolvedOrder(item, chosen);
  return html`<div class="wt-order" role="group" aria-label="${item.stem}" data-wt-order="${item.id}">
    <ol class="wt-order-list">
      ${ordered.map((o, i) => {
        const upDisabled = locked || i === 0;
        const downDisabled = locked || i === ordered.length - 1;
        return html`<li class="wt-order-item" data-opt="${o.id}">
          <span class="wt-order-num" aria-hidden="true">${i + 1}</span>
          <span class="wt-order-text">${o.text}</span>
          <span class="wt-order-actions">
            <button
              type="button"
              class="wt-order-btn"
              data-wt-order-move="${item.id}"
              data-opt="${o.id}"
              data-dir="up"
              aria-label="${tStr(I, `Move "${o.text}" up`, `Subir "${o.text}"`)}"
              ${raw(upDisabled ? "disabled" : "")}
              ${raw(locked ? 'data-locked="1"' : "")}
            >
              ${tHtml(I, "Move Up", "Subir")}
            </button>
            <button
              type="button"
              class="wt-order-btn"
              data-wt-order-move="${item.id}"
              data-opt="${o.id}"
              data-dir="down"
              aria-label="${tStr(I, `Move "${o.text}" down`, `Bajar "${o.text}"`)}"
              ${raw(downDisabled ? "disabled" : "")}
              ${raw(locked ? 'data-locked="1"' : "")}
            >
              ${tHtml(I, "Move Down", "Bajar")}
            </button>
          </span>
        </li>`;
      })}
    </ol>
  </div>`;
}

function evidenceHTML(item, chosen, locked, I) {
  return html`<div
    class="wt-evidence"
    role="group"
    aria-label="${item.stem || tStr(I, "Select evidence sentence", "Selecciona la oración de evidencia")}"
    data-wt-evidence-group="${item.id}"
  >
    ${(item.options || []).map((o, i) => {
      const pressed = chosen === o.id;
      return html`<button
        type="button"
        class="wt-evidence-btn ${pressed ? "is-selected" : ""}"
        data-wt-evidence="${item.id}"
        data-opt="${o.id}"
        aria-pressed="${pressed ? "true" : "false"}"
        ${raw(locked ? 'disabled data-locked="1"' : "")}
      >
        <span class="wt-choice-mark" aria-hidden="true">${"ABCDEF"[i] || i + 1}</span>
        <span class="wt-evidence-text">${o.text}</span>
      </button>`;
    })}
  </div>`;
}

/** Pure click handler for `order` and `evidence` items. Returns `{ handled, answer }`. */
export function handleEnhancedClick(e, item, currentAnswer) {
  if (!item || !isEnhancedType(item.type)) {
    return { handled: false, answer: currentAnswer };
  }

  if (item.type === "order") {
    const btn = closest(e?.target, "[data-wt-order-move]");
    if (!btn || isLockedEl(btn)) return { handled: false, answer: currentAnswer };
    const id = readAttr(btn, "data-wt-order-move", "wtOrderMove");
    if (item.id && id && id !== item.id) return { handled: false, answer: currentAnswer };
    const optId = readAttr(btn, "data-opt", "opt");
    const dir = readAttr(btn, "data-dir", "dir");
    const ids = optionIdsOf(item);
    const base =
      Array.isArray(currentAnswer) &&
      currentAnswer.length === ids.length &&
      currentAnswer.every((x) => ids.includes(x))
        ? [...currentAnswer]
        : [...ids];
    const idx = base.indexOf(optId);
    if (idx < 0) return { handled: false, answer: currentAnswer };
    const target = dir === "up" ? idx - 1 : dir === "down" ? idx + 1 : -1;
    if (target < 0 || target >= base.length) return { handled: true, answer: base };
    [base[idx], base[target]] = [base[target], base[idx]];
    return { handled: true, answer: base };
  }

  if (item.type === "evidence") {
    const btn = closest(e?.target, "[data-wt-evidence]");
    if (!btn || isLockedEl(btn)) return { handled: false, answer: currentAnswer };
    const id = readAttr(btn, "data-wt-evidence", "wtEvidence");
    if (item.id && id && id !== item.id) return { handled: false, answer: currentAnswer };
    const optId = readAttr(btn, "data-opt", "opt") ?? btn.value ?? null;
    if (!optId) return { handled: false, answer: currentAnswer };
    return { handled: true, answer: optId };
  }

  return { handled: false, answer: currentAnswer };
}

/** Pure change handler for `multi` checkbox items. Returns `{ handled, answer }`. */
export function handleEnhancedChange(e, item, currentAnswer) {
  if (!item || item.type !== "multi") {
    return { handled: false, answer: currentAnswer };
  }
  const box = closest(e?.target, "[data-wt-multi]");
  if (!box || isLockedEl(box)) return { handled: false, answer: currentAnswer };
  const id = readAttr(box, "data-wt-multi", "wtMulti");
  if (item.id && id && id !== item.id) return { handled: false, answer: currentAnswer };
  const val = box.value ?? readAttr(box, "value", "value");
  if (!val) return { handled: false, answer: currentAnswer };

  const prev = Array.isArray(currentAnswer)
    ? currentAnswer.filter((x) => typeof x === "string" && x.length > 0)
    : [];
  const checked = Boolean(box.checked);

  if (checked) {
    if (prev.includes(val)) return { handled: true, answer: [...prev] };
    if (prev.length >= 2) return { handled: true, answer: [...prev] };
    return { handled: true, answer: [...prev, val] };
  }
  return { handled: true, answer: prev.filter((x) => x !== val) };
}

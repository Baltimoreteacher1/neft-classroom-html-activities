// A learner revises their own sentence. Exact offsets and a draft snapshot prevent a stale edit
// from replacing newer writing; versions remain the responsibility of the Writing Studio.
import { announce, html, raw, toHtml } from "../util.js";

const MOVES = [
  ["detail", "Add a detail", "Añadir un detalle", "What could your reader see, hear, or measure? Add a detail that fits your idea.", "¿Qué podría ver, oír o medir tu lector? Añade un detalle que corresponda a tu idea."],
  ["reason", "Explain why", "Explicar por qué", "Why does this happen, or why does it matter? You might connect your explanation with because.", "¿Por qué sucede o por qué importa? Puedes conectar tu explicación con because."],
  ["connect", "Connect ideas", "Conectar ideas", "How does this idea connect to the next one? Choose a link that fits: also, however, or as a result.", "¿Cómo se conecta esta idea con la siguiente? Elige un enlace adecuado: also, however o as a result."],
  ["precise", "Choose precise words", "Elegir palabras precisas", "Find a general word such as thing, good, or went. What word tells your reader exactly what you mean?", "Busca una palabra general como thing, good o went. ¿Qué palabra expresa exactamente lo que quieres decir?"],
];
const draftOf = (state) => String(state.draft ?? state.versions?.at(-1)?.text ?? "");
const disabled = (value) => raw(value ? "disabled" : "");

/** Sentence-like spans retain exact offsets, including for repeated sentences and unfinished lines. */
export function sentenceSpans(value) {
  const text = String(value ?? "");
  const spans = [];
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;
  for (const line of text.matchAll(/[^\r\n]+/g)) {
    const parts = segmenter ? [...segmenter.segment(line[0])] : [...line[0].matchAll(/.+?(?:[.!?。！？]+["'”’)]*(?=\s|$)|$)/gu)].map((m) => ({ segment: m[0], index: m.index }));
    for (const part of parts) {
      const trimmed = part.segment.trim();
      if (!trimmed) continue;
      const start = line.index + part.index + part.segment.indexOf(trimmed);
      spans.push({ start, end: start + trimmed.length, text: trimmed });
    }
  }
  return spans;
}

/** Return null when the sentence moved/changed or the replacement is blank. */
export function replaceSentence(value, span, replacement) {
  const text = String(value ?? "");
  const next = String(replacement ?? "").trim();
  if (!next || !span || !Number.isInteger(span.start) || !Number.isInteger(span.end) || span.start < 0 || span.end <= span.start || span.end > text.length || !span.text || text.slice(span.start, span.end) !== span.text) return null;
  return text.slice(0, span.start) + next + text.slice(span.end);
}

function prepare(state) {
  const text = draftOf(state);
  const w = state.workbench ||= {};
  const pending = w.selected && w.revision !== w.selected.text;
  if (w.snapshot !== text && !pending) {
    const spans = sentenceSpans(text);
    const index = Math.min(Math.max(0, w.index || 0), Math.max(0, spans.length - 1));
    w.snapshot = text;
    w.index = index;
    w.selected = spans[index] || null;
    w.revision = w.selected?.text || "";
  }
  if (!MOVES.some((m) => m[0] === w.move)) w.move = "detail";
  return w;
}

export function workbenchHTML(I, state, stage, analyzed) {
  if (stage === "independent" && !analyzed) return raw("");
  const w = prepare(state);
  const spans = sentenceSpans(w.snapshot);
  const stale = w.snapshot !== draftOf(state);
  const move = MOVES.find((m) => m[0] === w.move);
  return html`<details class="wrt-workbench no-print" id="wrt-workbench" data-workbench>
    <summary>${I.T("Sentence workbench", "Taller de oraciones")}</summary>
    <div class="wrt-workbench-body">
      <p>${I.T("Choose one sentence from your draft. Try a change, compare both versions, then decide what to keep.", "Elige una oración de tu borrador. Prueba un cambio, compara las dos versiones y decide qué conservar.")}</p>
      <details class="wrt-workbench-example"><summary>${I.T("See a revision example", "Ver un ejemplo de revisión")}</summary>
        <p lang="en"><b>${I.T("Before", "Antes")}:</b> The path was wet.</p>
        <p lang="en"><b>${I.T("After", "Después")}:</b> After the rain, puddles covered the path beside the garden.</p>
        <p>${I.T("The added details help a reader picture when and where. Add only details supported by your source or story.", "Los detalles añadidos ayudan al lector a imaginar cuándo y dónde. Añade solo detalles respaldados por tu fuente o tu historia.")}</p>
      </details>
      <label class="field"><span>${I.T("1. Choose your sentence", "1. Elige tu oración")}</span>
        <select data-workbench-pick data-nsr-ignore ${disabled(!spans.length)}>
          ${spans.length ? spans.map((span, index) => html`<option value="${index}" ${raw(index === w.index ? "selected" : "")}>${index + 1}. ${span.text}</option>`) : html`<option>${I.S("Write a sentence in your draft first.", "Primero escribe una oración en tu borrador.")}</option>`}
        </select>
      </label>
      <label class="field"><span>${I.T("2. Choose a revision move", "2. Elige un cambio")}</span>
        <select data-workbench-move data-nsr-ignore>${MOVES.map((m) => html`<option value="${m[0]}" ${raw(m[0] === w.move ? "selected" : "")}>${I.S(m[1], m[2])}</option>`)}</select>
      </label>
      <p class="wrt-workbench-hint" data-workbench-hint>${I.T(move[3], move[4])}</p>
      <div class="wrt-workbench-compare">
        <div><h3>${I.T("Before", "Antes")}</h3><blockquote data-workbench-before>${w.selected?.text || I.S("Your sentence will appear here.", "Tu oración aparecerá aquí.")}</blockquote></div>
        <div><h3>${I.T("After", "Después")}</h3><blockquote data-workbench-after>${w.revision || I.S("Your revision will appear here.", "Tu revisión aparecerá aquí.")}</blockquote></div>
      </div>
      <label class="field"><span>${I.T("3. Write your revision", "3. Escribe tu revisión")}</span>
        <textarea rows="4" data-workbench-revision data-nsr-ignore aria-describedby="wrt-workbench-status" ${disabled(!w.selected)}>${w.revision}</textarea>
      </label>
      <div class="wrt-workbench-actions">
        <button type="button" class="btn btn-primary" data-workbench-apply ${disabled(!w.selected || stale || !w.revision.trim() || w.revision.trim() === w.selected.text)}>${I.T("Use in my draft", "Usar en mi borrador")}</button>
        <button type="button" class="btn" data-workbench-reset>${I.T("Reload sentences", "Volver a cargar las oraciones")}</button>
        ${w.undo ? html`<button type="button" class="btn" data-workbench-undo>${I.T("Undo last change", "Deshacer el último cambio")}</button>` : ""}
      </div>
      <p class="fine" id="wrt-workbench-status" data-workbench-status role="status">${stale ? I.T("Your draft changed. Reload the sentences before applying this revision. Your trial wording stays here until you reload.", "Tu borrador cambió. Vuelve a cargar las oraciones antes de aplicar esta revisión. Tu prueba se queda aquí hasta que las vuelvas a cargar.") : I.T("Only the sentence you choose will change. Saved draft versions stay in your history.", "Solo cambiará la oración que elijas. Las versiones guardadas del borrador permanecen en el historial.")}</p>
    </div>
  </details>`;
}

/** Refresh after a main-draft edit without throwing away an unfinished trial sentence. */
export function refreshWorkbench(I, state) {
  const panel = document.querySelector("[data-workbench]");
  if (!panel) return;
  const open = panel.open;
  const focus = panel.contains(document.activeElement) ? [...document.activeElement.attributes].find((a) => a.name.startsWith("data-workbench-"))?.name : "";
  panel.outerHTML = toHtml(workbenchHTML(I, state, "supported", true));
  const next = document.querySelector("[data-workbench]");
  next.open = open;
  if (focus) next.querySelector(`[${focus}]`)?.focus();
}

export function onWorkbenchInput(e, I, state, save) {
  const t = e.target;
  const panel = t.closest?.("[data-workbench]");
  if (!panel) return false;
  const w = prepare(state);
  if (t.matches("[data-workbench-revision]")) {
    w.revision = t.value;
    panel.querySelector("[data-workbench-after]").textContent = t.value || I.S("Your revision will appear here.", "Tu revisión aparecerá aquí.");
    panel.querySelector("[data-workbench-apply]").disabled = w.snapshot !== draftOf(state) || !t.value.trim() || t.value.trim() === w.selected?.text;
  } else if (t.matches("[data-workbench-pick]")) {
    w.index = Number(t.value);
    w.selected = sentenceSpans(w.snapshot)[w.index] || null;
    w.revision = w.selected?.text || "";
    refreshWorkbench(I, state);
  } else if (t.matches("[data-workbench-move]")) {
    w.move = t.value;
    const move = MOVES.find((m) => m[0] === w.move) || MOVES[0];
    panel.querySelector("[data-workbench-hint]").innerHTML = toHtml(I.T(move[3], move[4]));
  } else return false;
  save();
  return true;
}

export function onWorkbenchClick(e, I, state, save) {
  const button = e.target.closest?.("[data-workbench-apply], [data-workbench-reset], [data-workbench-undo]");
  if (!button) return false;
  const w = prepare(state);
  if (button.matches("[data-workbench-reset]")) {
    w.snapshot = null;
    w.selected = null;
    prepare(state);
    refreshWorkbench(I, state);
    document.querySelector("[data-workbench-pick]")?.focus();
    save();
    announce(I.S("Sentences reloaded from your draft.", "Oraciones cargadas desde tu borrador."));
    return true;
  }
  const text = draftOf(state);
  const undoing = button.matches("[data-workbench-undo]");
  const span = undoing ? w.undo?.span : w.selected;
  const replacement = undoing ? w.undo?.original : w.revision;
  const stale = undoing ? w.undo?.snapshot !== text : w.snapshot !== text;
  const next = stale ? null : replaceSentence(text, span, replacement);
  if (next === null) {
    announce(I.S("Your draft changed. Reload the sentences to keep your newer writing safe.", "Tu borrador cambió. Vuelve a cargar las oraciones para proteger tu escritura más reciente."));
    refreshWorkbench(I, state);
    return true;
  }
  const revision = String(replacement).trim();
  w.undo = undoing ? null : { span: { start: span.start, end: span.start + revision.length, text: revision }, original: span.text, snapshot: next };
  state.draft = next;
  w.snapshot = null;
  w.selected = null;
  prepare(state);
  const draft = document.querySelector("[data-draft]");
  if (draft) {
    draft.value = next;
    draft.dispatchEvent(new Event("input", { bubbles: true }));
  }
  save();
  refreshWorkbench(I, state);
  document.querySelector("[data-workbench-revision]")?.focus();
  announce(undoing ? I.S("Last sentence change undone.", "Se deshizo el último cambio de oración.") : I.S("Your revised sentence is in your draft.", "Tu oración revisada está en tu borrador."));
  return true;
}

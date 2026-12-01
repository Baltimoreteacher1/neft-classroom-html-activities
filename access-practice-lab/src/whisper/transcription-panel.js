// Opt-in accessible UI for the local Whisper practice fallback. No transcript is persisted or submitted.
import { createLocalTranscriber } from "./local-transcription.js";

const bilingual = {
  disclosure: "Optional local transcript · Transcripción local opcional",
  privacy: "First use downloads about 60 MB: Whisper model files from Hugging Face and the runtime from this site. Your audio is processed on this device; audio and transcript are never uploaded or scored.",
  choose: "Language · Idioma",
  english: "English · Inglés",
  spanish: "Spanish · Español",
  start: "Download and transcribe on this device · Descargar y transcribir en este dispositivo",
  loading: "Loading local speech model… · Cargando el modelo de voz local…",
  processing: "Transcribing locally on this device… · Transcribiendo localmente en este dispositivo…",
  cancel: "Cancel · Cancelar",
  cancelling: "Cancelling local work… · Cancelando el proceso local…",
  cancelled: "Cancelled. Your audio was not sent. · Cancelado. No se envió el audio.",
  error: "Local transcription is unavailable. You can still type or continue without a transcript. · La transcripción local no está disponible. Puedes escribir o continuar sin transcripción.",
  draft: "Editable transcript draft · Borrador editable de transcripción",
  unscored: "This draft is unscored. Review and edit it yourself; it is not saved or submitted. · Este borrador no recibe puntuación. Revísalo y edítalo; no se guarda ni se envía.",
  placeholder: "Your words will appear here after local transcription. · Tus palabras aparecerán aquí después de la transcripción local.",
  reviewed: "I reviewed this draft; keep it unscored · Revisé este borrador; sigue sin puntuación",
  reviewedStatus: "Marked reviewed locally; still unscored. · Marcado como revisado aquí; sigue sin puntuación.",
  progress: "Model download progress · Progreso de descarga del modelo",
};

const element = (doc, name, attrs = {}, text = "") => {
  const node = doc.createElement(name);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  if (text) node.textContent = text;
  return node;
};

export function createTranscriptionPanel({ doc = document, audioBlob, onReview = () => {} } = {}) {
  const root = element(doc, "section", { class: "acc-local-transcription", "aria-labelledby": "acc-local-transcription-h" });
  const heading = element(doc, "h4", { id: "acc-local-transcription-h" }, bilingual.disclosure);
  const note = element(doc, "p", { class: "acc-hint" }, bilingual.privacy);
  const languageLabel = element(doc, "label", { for: "acc-local-transcription-language" }, bilingual.choose);
  const language = element(doc, "select", { id: "acc-local-transcription-language" });
  language.append(element(doc, "option", { value: "en" }, bilingual.english), element(doc, "option", { value: "es" }, bilingual.spanish));
  const controls = element(doc, "div", { class: "acc-actions" });
  const start = element(doc, "button", { type: "button", class: "acc-btn", textContent: bilingual.start });
  const cancel = element(doc, "button", { type: "button", class: "acc-btn", textContent: bilingual.cancel, hidden: true });
  controls.append(start, cancel);
  const status = element(doc, "p", { class: "acc-hint", role: "status", "aria-live": "polite" });
  const progress = element(doc, "progress", { max: 100, value: 0, "aria-label": bilingual.progress, hidden: true });
  const progressText = element(doc, "p", { class: "acc-hint", hidden: true });
  const draftLabel = element(doc, "label", { for: "acc-local-transcription-draft", hidden: true }, bilingual.draft);
  const draft = element(doc, "textarea", {
    id: "acc-local-transcription-draft",
    rows: 5,
    maxlength: 4000,
    spellcheck: true,
    placeholder: bilingual.placeholder,
    "aria-describedby": "acc-local-transcription-note",
    hidden: true,
  });
  const draftNote = element(doc, "p", { id: "acc-local-transcription-note", class: "acc-hint", hidden: true }, bilingual.unscored);
  const reviewed = element(doc, "button", { type: "button", class: "acc-btn", textContent: bilingual.reviewed, hidden: true });
  root.append(heading, note, languageLabel, language, controls, status, progress, progressText, draftLabel, draft, draftNote, reviewed);

  let transcriber = null;
  let reviewedValue = false;
  let disposed = false;
  const setBusy = (state) => {
    root.dataset.state = state;
    const busy = state === "loading" || state === "processing";
    start.disabled = busy;
    language.disabled = busy;
    cancel.hidden = !["loading", "processing"].includes(state);
    if (state === "loading") status.textContent = bilingual.loading;
    else if (state === "processing") status.textContent = bilingual.processing;
    else if (state === "cancelled") status.textContent = bilingual.cancelled;
    else if (state === "error") status.textContent = bilingual.error;
  };
  const updateProgress = (event) => {
    if (disposed || !event || !["progress", "download"].includes(event.status)) return;
    if (event.total > 0) {
      progress.hidden = false;
      progress.value = Math.min(100, Math.round((event.loaded / event.total) * 100));
      progressText.hidden = false;
      const file = String(event.file || "model file").split("/").at(-1);
      progressText.textContent = `${bilingual.progress}: ${file} ${progress.value}%`;
    } else if (event.progress_total != null) {
      progress.hidden = false;
      progress.value = Math.min(100, Math.round(event.progress_total));
      progressText.hidden = false;
      progressText.textContent = `${bilingual.progress}: ${progress.value}%`;
    }
  };
  start.addEventListener("click", async () => {
    start.disabled = true;
    status.textContent = bilingual.loading;
    try {
      if (!transcriber) {
        transcriber = createLocalTranscriber({
          loadModel: async (options) => {
            const { loadWhisper } = await import("./transformers-adapter.js");
            return loadWhisper(options);
          },
          onState: ({ state }) => !disposed && setBusy(state),
        });
      }
      const result = await transcriber.transcribe(audioBlob, language.value, { onProgress: updateProgress });
      if (disposed) return;
      draft.value = result.text.slice(0, 4000);
      draft.lang = result.language;
      draft.hidden = false;
      draftLabel.hidden = false;
      draftNote.hidden = false;
      reviewed.hidden = false;
      reviewedValue = false;
      reviewed.disabled = false;
      progress.value = 100;
      status.textContent = "Ready for your review. This draft is not scored. · Listo para revisar. Este borrador no recibe puntuación.";
      start.disabled = false;
    } catch (error) {
      if (!disposed && error?.name !== "AbortError") setBusy("error");
      else if (!disposed) setBusy("cancelled");
    }
  });
  cancel.addEventListener("click", () => {
    status.textContent = bilingual.cancelling;
    transcriber?.cancel();
  });
  draft.addEventListener("input", () => {
    reviewedValue = false;
    reviewed.disabled = false;
    status.textContent = "Edited draft. Still unscored and only in this tab. · Borrador editado. Sigue sin puntuación y solo está en esta pestaña.";
  });
  reviewed.addEventListener("click", () => {
    if (!draft.value.trim()) return;
    reviewedValue = true;
    reviewed.disabled = true;
    status.textContent = bilingual.reviewedStatus;
    onReview({ text: draft.value, language: draft.lang, reviewed: reviewedValue, scored: false });
  });

  return {
    element: root,
    get draft() { return draft.value; },
    get reviewed() { return reviewedValue; },
    destroy() {
      disposed = true;
      transcriber?.dispose();
      root.remove();
    },
  };
}

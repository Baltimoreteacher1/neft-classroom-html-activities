// Picture to Sentence (/early/picture-writing): a K-2 picture writing track. Say it out loud first (with an optional
// recording, device speech or typing), build or frame the sentence from picture-linked words, then write: K one
// sentence, Grade 1 an expanded sentence and 2-3 connected sentences, Grades 2-3 because/but/so, first/next/last and a
// short paragraph. Kind single-step feedback (picture-writing-check.js), save and resume, a writing book, a printable
// page with the picture, read-aloud of the student's own words, and teacher links with a support level.
//   ?task=<id>        open a task (only ids in content/early-writing/tasks.json for this band)
//   ?level=1..6       the Writing Studio's support-level parameter, folded to three levels
//   ?view=book        the writing book
// Everything stays on this device: work in localStorage through util.storage, recordings only in this tab.
import { cancelDictation, toggleDictation } from "../dictation-ui.js";
import * as recorder from "../recorder.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { BASE, announce, copyText, ensureStylesheet, html, storage } from "../util.js";
import { checkWriting } from "./picture-writing-check.js";
import { ladderFor, readDeepLink } from "./picture-writing-model.js";
import { bookHTML, chooserHTML, pieceText, stageText, taskHTML } from "./picture-writing-ui.js";

export const KEY = "accessPracticeLab:v1:early-writing";
const BOOK_MAX = 80;

let tasks = null;
let loading = null;
const st = {
  search: null,
  taskId: "",
  view: "",
  feedback: null,
  tried: {},
  showModel: false,
  micNote: "",
  printId: "",
  confirmRemove: "",
  finished: false,
};

export async function loadTasks() {
  if (tasks) return tasks;
  loading ||= fetch(`${BASE}/content/early-writing/tasks.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data) => (tasks = data.tasks || []))
    .finally(() => {
      loading = null;
    });
  return loading;
}

export function loadStore() {
  try {
    const s = JSON.parse(storage.get(KEY) || "{}") || {};
    return {
      work: s.work && typeof s.work === "object" ? s.work : {},
      book: Array.isArray(s.book) ? s.book : [],
    };
  } catch {
    return { work: {}, book: [] };
  }
}
const saveStore = (s) => storage.set(KEY, JSON.stringify(s));
const blankWork = () => ({
  stage: 0,
  support: 1,
  said: false,
  idea: "",
  built: [],
  end: "",
  label: "",
  text: {},
  hint: 0,
});
function workFor(store, id) {
  store.work[id] = { ...blankWork(), ...(store.work[id] || {}) };
  return store.work[id];
}
const currentTask = () => (tasks || []).find((t) => t.id === st.taskId) || null;

/** Reads the deep link when the address changes, so Back, a teacher link and a refresh all land where they say. */
function applyLink(band) {
  const search = typeof location === "undefined" ? "" : location.search;
  if (search === st.search) return;
  st.search = search;
  const link = readDeepLink(search, tasks, band);
  Object.assign(st, {
    taskId: link.taskId,
    view: link.view,
    feedback: null,
    showModel: false,
    micNote: "",
    finished: false,
    confirmRemove: "",
    printId: "",
  });
  if (link.taskId && link.support) {
    const store = loadStore();
    workFor(store, link.taskId).support = link.support;
    saveStore(store);
  }
}

export async function render(ctx, I) {
  // The page stylesheet loads with the page (util.ensureStylesheet; sw.js keeps it offline).
  await ensureStylesheet("early-writing.css");
  try {
    await loadTasks();
  } catch {
    return {
      title: I.S("Picture to Sentence", "Del dibujo a la oración"),
      html: html`<section class="panel empty-state">
        <h1 tabindex="-1">${I.T("The pictures did not load.", "Los dibujos no cargaron.")}</h1>
        <p>
          ${I.T("Check the connection and try again.", "Revisa la conexión e inténtalo otra vez.")}
        </p>
      </section>`,
    };
  }
  applyLink(ctx.band);
  const store = loadStore();
  const title = I.S("Picture to Sentence", "Del dibujo a la oración");
  if (st.view === "book")
    return {
      title: I.S("My writing book", "Mi libro de escritura"),
      html: bookHTML(ctx, I, tasks, store, st),
    };
  const task = currentTask();
  if (!task) return { title, html: chooserHTML(ctx, I, tasks, store) };
  const work = workFor(store, task.id);
  const key = `pw-say:${task.id}`;
  const flags = {
    ...st,
    tried: Boolean(st.tried[`${task.id}:${work.stage}`]),
    canRecord: recorder.canRecord(),
    recording: recorder.isRecording(key),
    takes: recorder.takesFor(key),
  };
  return { title: `${task.title[0]} · ${title}`, html: taskHTML(ctx, I, task, work, flags) };
}

function update(fn) {
  const store = loadStore();
  const task = currentTask();
  const work = task ? workFor(store, task.id) : null;
  fn(work, store, task);
  if (work) work.updatedAt = new Date().toISOString();
  saveStore(store);
  return { store, work, task };
}

function insertIntoBox(text) {
  const box = document.querySelector("#pwText");
  if (!box) return;
  const before = box.value;
  const join = before && !/\s$/.test(before) ? " " : "";
  box.value = `${before}${join}${text}`;
  box.focus();
  box.dispatchEvent(new Event("input", { bubbles: true }));
}

function dictate(id, selector, I, ctx) {
  const preview = document.querySelector(`[data-say-preview="${id}"]`);
  toggleDictation(id, {
    I,
    onText: (words) => {
      if (preview) preview.textContent = words;
    },
    onDone: (words) => {
      const said = String(words || "").trim();
      const box = document.querySelector(selector);
      if (said && box) {
        const before = box.value.trim();
        const start =
          !before || /[.!?]["”']?$/.test(before) ? said[0].toUpperCase() + said.slice(1) : said;
        box.value = before ? `${before} ${start}` : start;
        box.dispatchEvent(new Event("input", { bubbles: true }));
        announce(
          I.S(
            "Added to your writing. Check the words and fix any the device heard wrong.",
            "Agregado a tu escritura. Revisa las palabras y corrige las que el dispositivo oyó mal.",
          ),
        );
      }
      if (preview) preview.textContent = "";
      ctx.rerender();
    },
  }).then(() => ctx.rerender());
}

async function printNow(ctx) {
  await ctx.rerender();
  document.documentElement.classList.add("early-printing");
  try {
    window.print?.();
  } finally {
    setTimeout(() => document.documentElement.classList.remove("early-printing"), 500);
  }
}

export function onClick(e, ctx, I) {
  const t = e.target;
  const rate = ctx.prefs?.rate || 0.85;
  const say = (text) => text && speak(text, { rate, persona: "guide" });
  const task = currentTask();
  const store = loadStore();
  const hit = (sel) => t.closest?.(sel);

  const copy = hit("[data-pw-copy]");
  if (copy) {
    copyText(copy.dataset.pwCopy);
    return true;
  }
  const readPiece = hit("[data-pw-read-piece]");
  if (readPiece) {
    say(store.book.find((p) => p.id === readPiece.dataset.pwReadPiece)?.text);
    return true;
  }
  const printPiece = hit("[data-pw-print-piece]");
  if (printPiece) {
    st.printId = printPiece.dataset.pwPrintPiece;
    printNow(ctx);
    return true;
  }
  const askRemove = hit("[data-pw-ask-remove]");
  if (askRemove || hit("[data-pw-keep]")) {
    st.confirmRemove = askRemove ? askRemove.dataset.pwAskRemove : "";
    ctx.rerender();
    return true;
  }
  const remove = hit("[data-pw-remove]");
  if (remove) {
    store.book = store.book.filter((p) => p.id !== remove.dataset.pwRemove);
    saveStore(store);
    st.confirmRemove = "";
    announce(I.S("Taken out of your book.", "Se quitó de tu libro."));
    ctx.rerender();
    return true;
  }
  if (!task) return false;
  const ladder = ladderFor(task.band);
  const work = workFor(store, task.id);
  const stage = ladder[work.stage] || ladder[0];

  if (hit("[data-pw-hear-prompt]")) return say(task.say[I.mode === "es" ? 1 : 0]) || true;
  const ask = hit("[data-pw-hear-ask]");
  if (ask) return say(task.ask[Number(ask.dataset.pwHearAsk)]?.[I.mode === "es" ? 2 : 1]) || true;
  const word = hit("[data-pw-hear-word]");
  if (word) return say(task.bank[Number(word.dataset.pwHearWord)]?.[0]) || true;
  const add = hit("[data-pw-add-word]");
  if (add) {
    insertIntoBox(task.bank[Number(add.dataset.pwAddWord)]?.[0] || "");
    return true;
  }
  const go = (to) => {
    stopSpeech();
    cancelDictation();
    update((w) => {
      w.stage = Math.max(0, Math.min(ladder.length - 1, to));
    });
    Object.assign(st, { feedback: null, showModel: false, finished: false });
    ctx.rerender();
    requestAnimationFrame?.(() => document.querySelector("#pwStageTitle")?.focus?.());
  };
  const stageBtn = hit("[data-pw-stage]");
  if (stageBtn) {
    go(Number(stageBtn.dataset.pwStage));
    return true;
  }
  const step = hit("[data-pw-go]");
  if (step) {
    go(work.stage + Number(step.dataset.pwGo));
    return true;
  }
  const sup = hit("[data-pw-support]");
  if (sup) {
    update((w) => {
      w.support = Number(sup.dataset.pwSupport) || 1;
    });
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-said]")) {
    update((w) => {
      w.said = true;
    });
    announce(
      I.S(
        "Great talking! Now go to the next step.",
        "¡Muy bien dicho! Ahora ve al siguiente paso.",
      ),
    );
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-record]")) {
    const key = `pw-say:${task.id}`;
    if (recorder.isRecording(key)) {
      recorder.stop();
      return true;
    }
    st.micNote = "";
    recorder
      .start(key, { onStop: () => ctx.rerender() })
      .then(() => ctx.rerender())
      .catch(() => {
        st.micNote = I.S(
          "The microphone is not available. That is OK: say it to a grown-up or a friend, or type your idea below.",
          "El micrófono no está disponible. Está bien: dilo a un adulto o a un amigo, o escribe tu idea abajo.",
        );
        ctx.rerender();
      });
    return true;
  }
  if (hit('[data-dictate="pw-idea"]')) {
    dictate("pw-idea", "#pwIdea", I, ctx);
    return true;
  }
  if (hit('[data-dictate="pw-write"]')) {
    dictate("pw-write", "#pwText", I, ctx);
    return true;
  }
  const tile = hit("[data-pw-tile]");
  if (tile) {
    const [g, i] = tile.dataset.pwTile.split(":");
    update((w) => {
      w.built = [...w.built, [g, Number(i)]];
    });
    say(task.tiles[g]?.[Number(i)]);
    ctx.rerender();
    return true;
  }
  const end = hit("[data-pw-end]");
  if (end) {
    update((w) => {
      w.end = end.dataset.pwEnd;
    });
    ctx.rerender();
    return true;
  }
  const move = hit("[data-pw-move]");
  if (move) {
    const [i, d] = move.dataset.pwMove.split(":").map(Number);
    update((w) => {
      const j = i + d;
      if (j < 0 || j >= w.built.length) return;
      const b = [...w.built];
      [b[i], b[j]] = [b[j], b[i]];
      w.built = b;
    });
    ctx.rerender();
    return true;
  }
  const unpick = hit("[data-pw-unpick]");
  if (unpick) {
    update((w) => {
      w.built = w.built.filter((_, k) => k !== Number(unpick.dataset.pwUnpick));
    });
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-clear-built]")) {
    update((w) => {
      w.built = [];
      w.end = "";
    });
    ctx.rerender();
    return true;
  }
  const label = hit("[data-pw-label]");
  if (label) {
    update((w) => {
      w.label = label.dataset.pwLabel;
    });
    say(label.dataset.pwLabel);
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-use-frame]")) {
    const frame = task.frames[String(work.support || 1)]?.[stage.frame] || "";
    insertIntoBox(frame.replace(/\s*\.\.\.$/, " ").replace(/\s+$/, " "));
    return true;
  }
  if (hit("[data-pw-use-prev]")) {
    const prev = ladder[work.stage - 1];
    insertIntoBox(prev ? stageText(task, work, prev.id) : "");
    return true;
  }
  if (hit("[data-pw-read]")) {
    const box = document.querySelector("#pwText, #pwLabel");
    say(box ? box.value : stageText(task, work, stage.id));
    return true;
  }
  if (hit("[data-pw-check]")) {
    st.feedback = checkWriting(stageText(task, work, stage.id), {
      band: task.band,
      stage: stage.id,
      task,
    });
    st.tried[`${task.id}:${work.stage}`] = true;
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-hint]")) {
    update((w) => {
      w.hint = Math.min(task.hints.length, (w.hint || 0) + 1);
    });
    say(task.hints[Math.min(task.hints.length, (work.hint || 0) + 1) - 1]);
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-model]")) {
    st.showModel = !st.showModel;
    ctx.rerender();
    return true;
  }
  if (hit("[data-pw-print]")) {
    printNow(ctx);
    return true;
  }
  if (hit("[data-pw-finish]")) {
    const text = pieceText(task, work);
    if (!text) {
      st.feedback = checkWriting("", { band: task.band, stage: stage.id, task });
      ctx.rerender();
      return true;
    }
    update((w, s) => {
      w.done = true;
      s.book = [
        ...s.book,
        {
          id: `${task.id}-${Date.now().toString(36)}`,
          taskId: task.id,
          band: task.band,
          text,
          at: new Date().toISOString(),
        },
      ].slice(-BOOK_MAX);
    });
    st.finished = true;
    announce(I.S("Saved in your writing book.", "Guardado en tu libro de escritura."));
    ctx.rerender();
    return true;
  }
  return false;
}

/** Typing saves as it goes; nothing re-renders, so the cursor stays put. */
export function onInput(e) {
  const field = e.target.closest?.("[data-pw-field]");
  if (!field || !currentTask()) return false;
  const [name, sub] = field.dataset.pwField.split(":");
  update((w) => {
    if (name === "text") w.text = { ...w.text, [sub]: field.value };
    else if (name === "idea" || name === "label") w[name] = field.value;
  });
  return true;
}

export function unmount() {
  stopSpeech();
  cancelDictation();
  recorder.stop();
}

/** Test hook: forget the cached tasks and the last address read. */
export function _reset(list = null) {
  tasks = list;
  st.search = null;
  st.tried = {};
}

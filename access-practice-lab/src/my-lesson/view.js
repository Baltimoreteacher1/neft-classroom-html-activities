// /my-lesson#l=<the lesson>: a lesson a teacher made in the Classroom kit (or Topic Studio), opened from a link or a QR
// code. Five short steps: meet the words, connect them on a map, say it, tell Sol (who missed class and knows only what
// the student says), and a page to hand in. /my-lesson/board#l=… is the same lesson for the projector (board.js).
//
// Practices the WIDA Key Language Use the teacher chose (Narrate, Inform, Explain, Argue, or Compare). Nothing leaves the
// device unless a student who joined a class presses "Share with my teacher" (src/intel/share.js, the class review queue).
import { i18nFor } from "../i18n.js";
import { inClass, shareWithClass } from "../intel/share.js";
import { printSheet } from "../print-sheet.js";
import * as recorder from "../recorder.js";
import { speak, stop as stopSpeech } from "../speech.js";
import { createCharacter } from "../ui/character-state.js";
import { $, announce, ensureStylesheet, html } from "../util.js";
import { boardHTML, boardKey, boardMove, closeBoard, openBoard } from "./board.js";
import { MAX_ANSWER, MAX_LINKS, goalLinks, solReply, workText } from "./engine.js";
import { codeInHash, decodeLesson, lessonId, questionFor } from "./lesson.js";
import { doneHTML, firstLine, mapHTML, openHTML, printHTML, sayHTML, tellHTML, topHTML, wordsHTML } from "./parts.js";
import { addDraft, cleanWork, keep, lessonById, lessons } from "./store.js";

let now = null; // { id, lesson, work, question } for the lesson on screen
let picked = ""; // a saved lesson opened from the list, when the link holds none
const ui = { pick: null, peek: false, recording: false, take: "", micError: false, share: "", note: "", question: "", inClass: false, canRecord: false };

const save = () => now && keep(now.lesson, now.work);
const freshPick = () => ({ a: "", link: -1, b: "", line: "" });

async function current() {
  const code = codeInHash(location.hash);
  const lesson = code ? await decodeLesson(code) : picked ? lessonById(picked)?.lesson : null;
  if (!lesson) return null;
  const id = lessonId(lesson);
  if (now?.id !== id) {
    now = { id, lesson, work: lessonById(id)?.work || cleanWork(null, lesson), question: questionFor(lesson) };
    Object.assign(ui, { pick: freshPick(), peek: false, take: "", micError: false, share: "", note: "" });
  }
  return now;
}

const reached = ({ lesson, work }) => ({
  words: Object.keys(work.sort).length === lesson.words.length,
  map: work.links.length >= goalLinks(lesson),
  say: work.said.help && work.said.own,
  tell: solReply(lesson, work.drafts.at(-1) || "").kind === "clear",
  done: false,
});

export async function render(ctx) {
  const I = i18nFor(ctx);
  await Promise.all([ensureStylesheet("my-lesson.css"), ensureStylesheet("living.css")]);
  const here = await current();
  if (!here) return { title: I.S("My lessons", "Mis lecciones"), html: html`<div class="ml">${openHTML(I, lessons(), Boolean(location.hash))}</div>` };
  Object.assign(ui, { question: here.question, inClass: inClass(), canRecord: recorder.canRecord() });
  if (ctx.route.id === "board") return { title: here.lesson.topic, html: boardHTML(I, here.lesson, here.question) };
  const { lesson, work } = here;
  const step = { words: wordsHTML, map: (i, l, w) => mapHTML(i, l, w, ui.pick), say: sayHTML, tell: tellHTML, done: doneHTML }[work.step];
  return { title: lesson.topic, html: html`<div class="ml">${topHTML(I, lesson, here.question, work, reached(here))}${step(I, lesson, work, ui)}</div>` };
}

let onHash = null;
export function mount(root, ctx) {
  // A second link opened in the same tab changes only the part after "#", which reloads nothing by itself.
  if (!onHash) {
    onHash = () => {
      now = null;
      ctx.rerender();
    };
    window.addEventListener("hashchange", onHash);
  }
  // A scanned link spells the lesson in digits. Show and copy the shorter spelling of the same lesson.
  if (/^#n=/.test(location.hash)) history.replaceState(history.state, "", `${location.pathname}${location.search}#l=${codeInHash(location.hash)}`);
  if (ctx.route.id === "board" && now) openBoard(root);
  createCharacter(root.querySelector("[data-character]"), i18nFor(ctx));
}
export function unmount() {
  if (onHash) window.removeEventListener("hashchange", onHash);
  onHash = null;
  stopSpeech();
  recorder.stop();
  closeBoard();
  if (now) recorder.clear(`ml-${now.id}`);
  now = null;
  picked = "";
}

/** Redraw, then put the keyboard (and the top of the new step) where the student should look next. */
async function redraw(ctx, focus = "", { top = false } = {}) {
  save();
  await ctx.rerender();
  const el = focus && $(focus);
  if (!el) return;
  if (!el.matches("button,input,textarea,select,a")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  if (top) el.scrollIntoView({ block: "start" });
}

const ACT = {
  step: (t, ctx) => {
    stopSpeech();
    recorder.stop();
    now.work.step = t.dataset.step;
    ui.note = "";
    return redraw(ctx, "#mlH", { top: true });
  },
  say: (t) => speak(t.dataset.text),
  "say-line": () => speak(ui.pick.line),
  node: (t, ctx) => {
    const w = t.dataset.word;
    const p = ui.pick;
    // The first tap picks the first word, the next one the second; a tap on a picked word lets it go.
    if (p.a === w) p.a = "";
    else if (p.b === w) p.b = "";
    else if (!p.a) p.a = w;
    else p.b = w;
    p.line = firstLine(now.lesson, p);
    return redraw(ctx, `#${t.id}`);
  },
  add: (_t, ctx, I) => {
    const p = ui.pick;
    const s = p.line.trim();
    if (!s || !p.a || !p.b || p.a === p.b) return announce(I.S("Choose two different words and a connection first.", "Primero elige dos palabras diferentes y una conexión."));
    if (now.work.links.some((l) => l.s.toLowerCase() === s.toLowerCase())) return announce(I.S("That sentence is already on your map.", "Esa oración ya está en tu mapa."));
    if (now.work.links.length >= MAX_LINKS) return announce(I.S("Your map is full. Remove one to add another.", "Tu mapa está lleno. Quita una para agregar otra."));
    now.work.links.push({ a: p.a, b: p.b, s });
    ui.pick = freshPick();
    return redraw(ctx, "#mlSel-a");
  },
  drop: (t, ctx) => {
    now.work.links.splice(Number(t.dataset.i), 1);
    return redraw(ctx, "#mlH");
  },
  level: (t, ctx) => {
    now.work.level = t.dataset.level;
    return redraw(ctx, `#${t.id}`);
  },
  peek: (_t, ctx) => {
    ui.peek = true;
    return redraw(ctx, "#mlH");
  },
  "said-help": (_t, ctx) => {
    now.work.said.help = true;
    ui.peek = false;
    return redraw(ctx, "#mlH", { top: true });
  },
  "said-own": (_t, ctx) => {
    now.work.said.own = true;
    now.work.step = "tell";
    recorder.stop();
    return redraw(ctx, "#mlH", { top: true });
  },
  rec: async (_t, ctx) => {
    ui.micError = false;
    try {
      stopSpeech();
      await recorder.start(`ml-${now.id}`, {
        maxSeconds: 90,
        onStop: (takes) => {
          ui.recording = false;
          ui.take = takes.at(-1)?.url || "";
          if (now?.work.step === "say") redraw(ctx, "#mlRec");
        },
      });
      ui.recording = true;
    } catch {
      ui.micError = true;
    }
    return redraw(ctx, "#mlRec");
  },
  "rec-stop": () => recorder.stop(),
  insert: (t) => {
    const box = $("#mlDraft");
    if (!box) return;
    const add = t.dataset.text.replaceAll("___", "…");
    const at = box.selectionStart ?? box.value.length;
    const before = box.value.slice(0, at);
    const gap = !before || /[\s(“"]$/.test(before) ? "" : t.dataset.new ? (/[.!?]$/.test(before.trim()) ? " " : "\n") : " ";
    const next = (before + gap + add + box.value.slice(at)).slice(0, MAX_ANSWER);
    box.value = next;
    now.work.draft = next;
    const caret = Math.min(next.length, before.length + gap.length + add.length);
    box.focus();
    box.setSelectionRange(caret, caret);
    save();
  },
  tell: (_t, ctx, I) => {
    const text = now.work.draft.trim();
    if (!text) {
      $("#mlDraft")?.focus();
      return announce(I.S("Write something to Sol first.", "Primero escribe algo para Sol."));
    }
    now.work.drafts = addDraft(now.work, text);
    const fresh = Object.keys(now.work.sort).filter((w) => now.work.sort[w] === "new");
    const [en, es] = solReply(now.lesson, text, { fresh }).line;
    announce(`Sol: ${I.S(en, es)}`, { toast: false });
    return redraw(ctx, "#mlDraft").then(() => $("[data-character]")?.scrollIntoView({ block: "nearest" }));
  },
  print: () => printSheet(printHTML(now.lesson, now.work, now.question)),
  copy: async (_t, ctx, I) => {
    try {
      await navigator.clipboard.writeText(workText(now.lesson, now.work, now.question));
      ui.note = I.S("Copied. Paste it where your teacher asked.", "Copiado. Pégalo donde te pidió tu docente.");
    } catch {
      ui.note = I.S("Copy is blocked here. Print your page instead.", "Aquí no se puede copiar. Imprime tu página.");
    }
    return redraw(ctx);
  },
  share: async (_t, ctx, I) => {
    const sent = await shareWithClass({ label: `Lesson: ${now.lesson.topic}`, text: workText(now.lesson, now.work, now.question) });
    ui.share = sent.ok ? "ok" : "";
    ui.note = sent.ok ? I.S("Your teacher can read it now.", "Tu docente ya lo puede leer.") : I.S("It was not sent. Try again, or copy your work.", "No se envió. Intenta otra vez o copia tu trabajo.");
    return redraw(ctx);
  },
  again: (t, ctx, I) => {
    // Two presses, in the page: the first one says what will happen.
    if (!t.dataset.sure) {
      t.dataset.sure = "1";
      t.textContent = I.S("Press again to erase this lesson's work", "Presiona otra vez para borrar el trabajo de esta lección");
      return;
    }
    now.work = cleanWork(null, now.lesson);
    ui.pick = freshPick();
    ui.share = "";
    return redraw(ctx, "#mlH", { top: true });
  },
  open: (t, ctx) => {
    picked = t.dataset.id;
    history.replaceState(history.state, "", location.pathname + location.search);
    now = null;
    return ctx.rerender();
  },
};

export async function onClick(e, ctx) {
  if (boardMove(e)) return true;
  const t = e.target.closest?.("[data-ml]");
  if (!t || (!now && t.dataset.ml !== "open")) return false;
  await ACT[t.dataset.ml]?.(t, ctx, i18nFor(ctx));
  return true;
}
export const onKey = (e) => boardKey(e);

export function onInput(e) {
  const t = e.target;
  const field = t.dataset?.mlField;
  if (!now || !field) return;
  if (field === "draft") now.work.draft = t.value.slice(0, MAX_ANSWER);
  else if (field === "mean") now.work.mean[t.dataset.word] = t.value;
  else if (field === "ask") now.work.ask = t.value;
  else if (field === "line") ui.pick.line = t.value;
  else return;
  if (field !== "line") save();
}
export function onChange(e, ctx) {
  const t = e.target;
  const field = t.dataset?.mlField;
  if (!now || !field) return;
  if (field === "sort" || field === "later") {
    now.work[field][t.dataset.word] = t.value;
    redraw(ctx, `#${t.id}`);
  } else if (field === "a" || field === "b" || field === "link") {
    ui.pick[field] = field === "link" ? Number(t.value) : t.value;
    ui.pick.line = firstLine(now.lesson, ui.pick);
    redraw(ctx, `#${t.id}`);
  }
}

// Math Literacy Studio: keeps one Thinking Board alive for the Language Quest page. The quest view re-renders its
// station on every answer, so the board element lives here, is put back into the page after each render, and saves
// its work on this device only (accessPracticeLab:v1:mls-board, the last few skills). It never touches quest progress.
import { storage } from "../util.js";
import { emptyBoard, restore, serialize } from "./board-model.js";
import { createBoard } from "./board-ui.js";

const KEY = "accessPracticeLab:v1:mls-board";
const KEEP = 12;
let live = null; // { id, lang, api }
let timer = 0;
let inline = false; // a board slot is in the page right now (the Language Quest listening station)
const watchers = new Set();
const setInline = (v) => {
  if (inline === v) return;
  inline = v;
  for (const fn of watchers) fn(v);
};
/** True while the page itself shows the board, so the floating launcher steps aside. */
export const hasInlineBoard = () => inline;
export const onInlineChange = (fn) => (watchers.add(fn), () => watchers.delete(fn));

function readAll() {
  try {
    const v = JSON.parse(storage.get(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function flush() {
  clearTimeout(timer);
  timer = 0;
  if (!live) return;
  const all = readAll();
  const json = serialize(live.api.getBoard());
  if (json) all[live.id] = { at: Date.now(), b: json };
  else delete all[live.id];
  const keep = Object.entries(all)
    .sort((a, z) => (z[1].at || 0) - (a[1].at || 0))
    .slice(0, KEEP);
  try {
    storage.set(KEY, JSON.stringify(Object.fromEntries(keep)));
  } catch {
    // Storage full or blocked: the board still works for this visit.
  }
}
const queueSave = () => {
  clearTimeout(timer);
  timer = setTimeout(flush, 500);
};

/** The quest view's inline board: use the page's [data-mlq-board-slot] when it has one. */
export function attachBoard(root, args) {
  const slot = root.querySelector("[data-mlq-board-slot]");
  setInline(!!slot);
  if (slot) attachBoardTo(slot, args);
}

/** Put the board for this skill or page into `slot`, creating or rebuilding it when needed. */
export function attachBoardTo(slot, { skillId, grade, S }) {
  const lang = S("en", "es");
  if (!live || live.id !== skillId || live.lang !== lang) {
    let start = live?.id === skillId ? live.api.getBoard() : restore(readAll()[skillId]?.b);
    if (live) (flush(), live.api.destroy());
    start = start || emptyBoard();
    live = { id: skillId, lang, api: createBoard({ board: start, grade, T: S, S, onChange: queueSave }) };
  }
  if (live.api.el.parentNode !== slot) {
    slot.replaceChildren(live.api.el);
    live.api.refit();
  }
}

/** The listening audio started or stopped: the board changes its prompt and stays quiet for screen readers. */
export const setBoardListening = (on) => live?.api.setListening(on);

/** The learner left the quest: save and let go. */
export function releaseBoard() {
  setInline(false);
  flush();
  live?.api.destroy();
  live = null;
}

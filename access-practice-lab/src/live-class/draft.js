// How another page hands questions to Live Mode. The questions stay in this tab until the teacher opens the room.
//
// Quick Builder, for a set saved on the teacher's device:
//   const { runLive } = await import("../live-class/draft.js");
//   runLive(ctx, { title: set.title, items: liveItemsFromSet(set) });
import { BASE, safeJson } from "../util.js";
import { cleanLiveItems } from "./items.js";

const DRAFT = "accessPracticeLab:v1:liveDraft";
const HOST = "accessPracticeLab:v1:liveHost";
const read = (key) => {
  try {
    return safeJson(sessionStorage.getItem(key), null);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

/** Opens the Live setup page with these questions. Returns how many of them a room can ask. */
export function runLive(ctx, { title = "", items }) {
  const clean = cleanLiveItems(items);
  if (clean.length && write(DRAFT, { title: String(title).slice(0, 80), items: clean })) ctx.navigate(`${BASE}/live-class?from=draft`);
  return clean.length;
}
export const readDraft = () => read(DRAFT);

/** The room this tab is hosting: { code, token }. It lets the teacher reload the presenter page. */
export const readHost = () => read(HOST);
export const saveHost = (host) => write(HOST, host);

/** Equal Fractions: a fraction wall to tap or drag across, and a game of finding every match. */
import { $, app, changed } from "./core.js";
import { WALL, wallMatches } from "./lab-math.js";
import { whyEqual } from "./walk.js";

const wall = $("wall");
/** Targets for the game, easiest first. */
const QUESTS = [{ n: 1, d: 2 }, { n: 2, d: 3 }, { n: 3, d: 4 }, { n: 1, d: 3 }, { n: 1, d: 4 }];
let quest = null; // { i, found: ["2/4", …], last: the piece just tried } while playing. Not saved: a game is quick.
const key = (x) => `${x.n}/${x.d}`;
const target = () => QUESTS[quest.i];
const wanted = () => wallMatches(target()).filter((m) => m.d !== target().d);

wall.insertAdjacentHTML(
  "afterbegin",
  WALL.map((d) => `<div class="wall-row">${Array.from({ length: d }, (_, i) => `<button type="button" data-n="${i + 1}" data-d="${d}"><span data-d="${d}"></span></button>`).join("")}</div>`).join(""),
);
export function drawWall() {
  const { t, frac, rich } = app;
  const { n, d } = app.state.wall;
  const all = quest ? [target(), ...quest.found.map((x) => ({ n: Number(x.split("/")[0]), d: Number(x.split("/")[1]) }))] : wallMatches({ n, d });
  const main = quest ? target() : { n, d };
  const match = new Map(all.map((m) => [m.d, m.n]));
  for (const el of wall.querySelectorAll("button")) {
    const [pn, pd] = [Number(el.dataset.n), Number(el.dataset.d)];
    el.className = match.has(pd) && pn <= match.get(pd) ? (pd === main.d ? "on pick" : "on") : "";
    const here = pn === n && pd === d;
    el.tabIndex = here ? 0 : -1;
    el.setAttribute("aria-pressed", String(here));
    el.setAttribute("aria-label", t.wallPiece(pn, pd));
  }
  $("wall-mark").style.left = `${(main.n / main.d) * 100}%`;
  $("quest").textContent = quest ? t.questStop : t.questStart;
  $("quest-next").hidden = !quest || quest.found.length < wanted().length;
  $("quest-next").textContent = t.questNext;
  if (quest) {
    $("wall-say").innerHTML = `<span>${rich(t.questAsk(target()))}</span>`;
    sayQuest();
    return;
  }
  const others = [...match].filter(([md]) => md !== d);
  $("wall-say").innerHTML = others.length
    ? `${frac(n, d)}${others.map(([md, mn]) => ` = <button type="button" data-n="${mn}" data-d="${md}" aria-pressed="false">${frac(mn, md)}</button>`).join("")}`
    : rich(t.wallNone(app.state.wall));
  $("wall-why").textContent = others.length ? t.whyTap : "";
}
/** What the last try showed. Written only when it changes, so it is read aloud once. */
function sayQuest() {
  const { t, rich } = app;
  const { found, last: m } = quest;
  const x = target();
  const [mine, line] = m ? [m.n * x.d, x.n * m.d] : [0, 0];
  const count = t.questCount(found.length, wanted().length);
  const all = found.length === wanted().length;
  const text = !m ? count : mine < line ? t.questLess(m, x) : mine > line ? t.questMore(m, x) : all ? t.questDone(x) : `${t.questHit(m, x)} ${count}`;
  if (quest.said === text) return;
  quest.said = text;
  $("wall-why").innerHTML = rich(text);
}
function pickWall(n, d, focus) {
  app.state.wall = { n, d };
  drawWall();
  if (focus) wall.querySelector('[tabindex="0"]').focus({ preventScroll: true });
  changed();
}
function guess(m) {
  const x = target();
  const [mine, line] = [m.n * x.d, x.n * m.d];
  if (m.d === x.d && mine === line) return;
  if (mine === line && !quest.found.includes(key(m))) quest.found.push(key(m));
  quest.last = m;
  drawWall();
}
function startQuest(i) {
  quest = { i, found: [] };
  drawWall();
}
$("quest").addEventListener("click", () => {
  if (!quest) return startQuest(0);
  quest = null;
  drawWall();
});
$("quest-next").addEventListener("click", () => {
  startQuest((quest.i + 1) % QUESTS.length);
  $("quest").focus();
});
$("wall-say").addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const m = { n: Number(el.dataset.n), d: Number(el.dataset.d) };
  for (const x of $("wall-say").querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === el));
  for (const x of wall.querySelectorAll("button")) x.classList.toggle("why", Number(x.dataset.d) === m.d && Number(x.dataset.n) <= m.n);
  $("wall-why").innerHTML = app.rich(whyEqual(app.state.wall, m, app.t));
});
const pieceOf = (el) => el && { n: Number(el.dataset.n), d: Number(el.dataset.d) };
wall.addEventListener("click", (e) => {
  const m = pieceOf(e.target.closest("button"));
  if (!m) return;
  pickWall(m.n, m.d, true);
  if (quest) guess(m);
});
// Sliding a finger or mouse along the wall picks the piece under it.
wall.addEventListener("pointermove", (e) => {
  if (!e.buttons || quest) return;
  const m = pieceOf(document.elementFromPoint(e.clientX, e.clientY)?.closest("#wall button"));
  if (m && key(m) !== key(app.state.wall)) pickWall(m.n, m.d, false);
});
wall.addEventListener("keydown", (e) => {
  const { n, d } = app.state.wall;
  const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  const row = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!side && !row) return;
  e.preventDefault();
  if (side) return pickWall(Math.min(d, Math.max(1, n + side)), d, true);
  const nd = WALL[WALL.indexOf(d) + row];
  if (nd) pickWall(Math.min(nd, Math.max(1, Math.round((n / d) * nd))), nd, true);
});

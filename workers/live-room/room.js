// The rules of one live class room: no sockets, no storage, no clock (callers pass `now`). worker.js moves the messages.
//
//   lobby -> question -> revealed -> question -> ... -> ended
//
// Who sees what:
//   hostView     counts and charts for the presenter screen. It names who is in the room, never who answered what.
//   studentView  the question and the student's own answer. The key, the reason and a listening script are added only
//                after the reveal.
import {
  cleanLiveItems,
  JUDGED,
  LIVE_LIMITS,
  pickCount,
} from "../../access-practice-lab/src/live-class/items.js";
import { validateAlias } from "../../shared/class-platform/contract.js";
import { blockedText, blockedWord } from "./words.js";

export const PHASES = Object.freeze(["lobby", "question", "revealed", "ended"]);
export const ROOM = Object.freeze({
  people: 60,
  lifeMs: 3 * 60 * 60 * 1000,
  clipBytes: 600 * 1024,
  clipSeconds: 20,
  clips: 40,
  cloudWords: 40,
  timer: [15, 600],
});
export const TEAM_IDS = Object.freeze(["circle", "triangle", "square", "star"]);

const COLORS = [
  "Blue",
  "Green",
  "Gold",
  "Silver",
  "Orange",
  "Teal",
  "Red",
  "Sunny",
  "Rainy",
  "Snowy",
  "Bright",
  "Quick",
];
const ANIMALS = [
  "Otter",
  "Owl",
  "Fox",
  "Turtle",
  "Dolphin",
  "Panda",
  "Robin",
  "Tiger",
  "Koala",
  "Rabbit",
  "Falcon",
  "Penguin",
  "Lynx",
  "Heron",
  "Beaver",
  "Gecko",
];
const ok = (more = {}) => ({ ok: true, ...more });
const no = (error) => ({ ok: false, error });
const present = (p) => p.on || p.answered > 0;

export function makeRoom({
  code,
  hostHash,
  title = "",
  items,
  names = "assigned",
  teams = 0,
  now,
}) {
  const clean = cleanLiveItems(items);
  if (!clean.length) return no("no-items");
  return ok({
    room: {
      v: 1,
      code,
      hostHash,
      title: String(title).slice(0, 80),
      names: names === "choice" ? "choice" : "assigned",
      teams: [2, 3, 4].includes(teams) ? teams : 0,
      phase: "lobby",
      index: -1,
      items: clean,
      people: {},
      answers: clean.map(() => ({})),
      points: {},
      hiddenWords: [],
      timer: null,
      nextId: 1,
      createdAt: now,
      expiresAt: now + ROOM.lifeMs,
    },
  });
}

export const current = (room) => room.items[room.index] || null;
const people = (room) => Object.values(room.people);
const PERSON_ID = /^p\d{1,4}$/;
const own = (set, id) => PERSON_ID.test(String(id)) && Object.hasOwn(set, id);
/** Frees the oldest seat that is offline and never answered (a closed tab), so ghosts cannot fill the room. */
function freeGhost(room, name = "") {
  const ghost = people(room)
    .filter(
      (p) =>
        !p.removed &&
        !p.on &&
        !p.answered &&
        (!name || p.name.toLowerCase() === name.toLowerCase()),
    )
    .sort((a, b) => a.joinedAt - b.joinedAt)[0];
  if (ghost) delete room.people[ghost.id];
  return Boolean(ghost);
}
const inRoom = (room) => people(room).filter((p) => !p.removed);

function assignedName(room, random) {
  const taken = new Set(people(room).map((p) => p.name));
  const at = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 200; i++) {
    const name = `${at(COLORS)} ${at(ANIMALS)} ${1 + Math.floor(random() * 9)}`;
    if (!taken.has(name)) return name;
  }
  return `Student ${room.nextId}`;
}

function smallestTeam(room) {
  const counts = TEAM_IDS.slice(0, room.teams).map((id) => [
    id,
    inRoom(room).filter((p) => p.team === id).length,
  ]);
  return counts.sort((a, b) => a[1] - b[1])[0]?.[0] || "";
}

/** `name` is used only when the teacher allows nicknames. `sessionHash` lets the same tab come back. */
export function join(room, { name = "", sessionHash, random = Math.random, now }) {
  if (room.phase === "ended") return no("ended");
  if (inRoom(room).length >= ROOM.people && !freeGhost(room)) return no("full");
  let alias;
  if (room.names === "choice") {
    const checked = validateAlias(name);
    if (!checked.ok) return no(checked.error);
    if (blockedText(checked.alias)) return no("alias-blocked");
    freeGhost(room, checked.alias);
    // A removed student's name stays taken, so they cannot walk back in under it.
    if (people(room).some((p) => p.name.toLowerCase() === checked.alias.toLowerCase()))
      return no("alias-taken");
    alias = checked.alias;
  } else alias = assignedName(room, random);
  const id = `p${room.nextId++}`;
  room.people[id] = {
    id,
    name: alias,
    sessionHash,
    team: smallestTeam(room),
    on: true,
    answered: 0,
    joinedAt: now,
  };
  return ok({ id });
}

export function rejoin(room, sessionHash) {
  const person = people(room).find((p) => p.sessionHash === sessionHash);
  if (!person) return no("no-seat");
  if (person.removed) return no("removed");
  person.on = true;
  return ok({ id: person.id });
}

export function leave(room, id) {
  if (room.people[id]) room.people[id].on = false;
}

/** Takes a person out and drops what they sent. Their seat cannot be used again from that tab. */
export function remove(room, id) {
  if (!own(room.people, id)) return no("no-person");
  const person = room.people[id];
  person.removed = true;
  person.on = false;
  for (const set of room.answers) delete set[id];
  return ok();
}

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
export function judge(item, value) {
  if (item.kind === "choice") return value[0] === item.answer;
  if (item.kind === "multi" || item.pickAll) return sameSet(value, item.answer);
  if (item.kind === "evidence") return item.answer.includes(value[0]);
  return null;
}

function readAnswer(item, raw) {
  if (item.kind === "text") {
    if (typeof raw !== "string") return null;
    const text = [...raw]
      .map((c) => (c < " " ? " " : c))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    return text && text.length <= LIVE_LIMITS.answerText ? text : null;
  }
  if (item.kind === "speak") return raw === true ? true : null;
  const ids = new Set((item.options || item.sentences).map((o) => o.id));
  const picked = [...new Set([].concat(raw ?? []).map(String))];
  return picked.length && picked.length <= pickCount(item) && picked.every((id) => ids.has(id))
    ? picked
    : null;
}

/** One answer per person and question; it may be changed until the reveal. `itemId` refuses an answer that arrives late. */
export function submit(room, id, { itemId, value, now }) {
  const person = room.people[id];
  const item = current(room);
  if (!person || person.removed) return no("removed");
  if (room.phase !== "question" || !item || item.id !== itemId) return no("closed");
  if (room.timer && now > room.timer.endsAt + 1500) return no("closed");
  const answer = readAnswer(item, value);
  if (answer === null) return no("bad-answer");
  const set = room.answers[room.index];
  if (!set[id]) person.answered++;
  set[id] = {
    v: answer,
    right: judge(item, answer),
    ...(item.kind === "text" && blockedText(answer) ? { hidden: true } : {}),
  };
  return ok();
}

/** Opens question `index`. Any question can be opened, so a teacher can go back or skip. */
export function open(room, index) {
  if (room.phase === "ended" || !room.items[index]) return no("no-item");
  room.index = index;
  room.phase = "question";
  room.answers[index] = {};
  delete room.points[index];
  room.hiddenWords = [];
  room.timer = null;
  return ok();
}

export function reveal(room) {
  if (room.phase !== "question") return no("closed");
  room.phase = "revealed";
  room.timer = null;
  const item = current(room);
  if (room.teams && JUDGED.includes(item.kind)) {
    const set = room.answers[room.index];
    room.points[room.index] = Object.fromEntries(
      TEAM_IDS.slice(0, room.teams).map((team) => {
        const members = inRoom(room).filter((p) => p.team === team && (p.on || set[p.id]));
        const right = members.filter((p) => set[p.id]?.right).length;
        return [team, members.length ? Math.round((100 * right) / members.length) : 0];
      }),
    );
  }
  return ok();
}

/** Teams can start or stop at any time. Everyone gets a team of about the same size. */
export function setTeams(room, count) {
  if (![0, 2, 3, 4].includes(count)) return no("bad-teams");
  room.teams = count;
  room.points = {};
  for (const p of people(room)) p.team = "";
  if (count) for (const p of inRoom(room)) p.team = smallestTeam(room);
  return ok();
}

export function setTimer(room, seconds, now) {
  if (!seconds) return (room.timer = null), ok();
  const [min, max] = ROOM.timer;
  if (room.phase !== "question" || !Number.isInteger(seconds) || seconds < min || seconds > max)
    return no("bad-timer");
  room.timer = { total: seconds, endsAt: now + seconds * 1000 };
  return ok();
}

export function hideAnswer(room, id) {
  const set = room.answers[room.index];
  if (!set || !own(set, id)) return no("no-answer");
  const answer = set[id];
  answer.hidden = true;
  return ok();
}

export function hideWord(room, word) {
  const clean = String(word).toLowerCase().slice(0, 40);
  if (clean && !room.hiddenWords.includes(clean) && room.hiddenWords.length < 200)
    room.hiddenWords.push(clean);
  return ok();
}

export function end(room) {
  room.phase = "ended";
  room.timer = null;
  return ok();
}

// ── what each side sees ──────────────────────────────────────────────────────
// Words that carry no meaning on their own. A cloud of "the" teaches nothing.
const SMALL = new Set(
  "a an the and or but so of to in on at for with by from as is are was were be been am i me my we our you your he she it its they them their his her this that these those do does did have has had will would can could not no yes if then than there here what which who how when where why because very just also".split(
    " ",
  ),
);

/** [word, count] pairs for the text wall, most used first. */
export function cloud(room) {
  const counts = new Map();
  for (const answer of Object.values(room.answers[room.index] || {})) {
    if (answer.hidden || typeof answer.v !== "string") continue;
    const words = new Set(answer.v.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) || []);
    for (const w of words)
      if (
        w.length > 1 &&
        w.length <= 24 &&
        !SMALL.has(w) &&
        !room.hiddenWords.includes(w) &&
        !blockedWord(w)
      )
        counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, ROOM.cloudWords);
}

export function tally(room, index = room.index) {
  const item = room.items[index];
  const counts = Object.fromEntries((item?.options || item?.sentences || []).map((o) => [o.id, 0]));
  for (const a of Object.values(room.answers[index] || {}))
    if (Array.isArray(a.v)) for (const id of a.v) counts[id]++;
  return counts;
}

/** Team totals: the average share of the team that answered right, over the judged questions revealed so far. */
export function teamScores(room) {
  const rounds = Object.values(room.points);
  return TEAM_IDS.slice(0, room.teams).map((id) => ({
    id,
    size: inRoom(room).filter((p) => p.team === id).length,
    last: room.points[room.index]?.[id] ?? null,
    total: rounds.reduce((sum, r) => sum + (r[id] || 0), 0),
  }));
}

/** The full questions, sent to the host once. */
export const hostSetup = (room) => ({
  code: room.code,
  title: room.title,
  items: room.items,
  names: room.names,
  expiresAt: room.expiresAt,
});

export function hostView(room) {
  const set = room.answers[room.index] || {};
  const item = current(room);
  const shown = room.phase === "revealed";
  const open = Object.entries(set).filter(([, a]) => !a.hidden);
  return {
    phase: room.phase,
    index: room.index,
    timer: room.timer,
    teams: room.teams ? teamScores(room) : [],
    people: inRoom(room).map((p) => ({ id: p.id, name: p.name, on: p.on, team: p.team })),
    answered: Object.keys(set).length,
    waiting: inRoom(room).filter((p) => p.on && !set[p.id]).length,
    ...(shown && (item.options || item.sentences) ? { counts: tally(room) } : {}),
    ...(shown && item.kind === "text"
      ? { cloud: cloud(room), texts: open.map(([id, a]) => ({ id, text: a.v })) }
      : {}),
    // Clips are listed as soon as they arrive so the wall can fill, but they are played only after the reveal.
    ...(item?.kind === "speak" ? { clips: open.map(([id]) => id) } : {}),
  };
}

export function studentView(room, id) {
  const person = room.people[id];
  const item = current(room);
  const base = {
    phase: room.phase,
    name: person?.name || "",
    team: person?.team || "",
    index: room.index,
    of: room.items.length,
    timer: room.timer,
  };
  if (!item || room.phase === "lobby" || room.phase === "ended") return base;
  const mine = room.answers[room.index]?.[id];
  const { prompt, kind, passage, picture, options, sentences, frames, domain } = item;
  const question = {
    id: item.id,
    kind,
    prompt,
    passage,
    picture,
    options,
    sentences,
    frames,
    domain,
    pick: pickCount(item),
    listen: Boolean(item.script),
  };
  const view = { ...base, item: question, mine: mine ? mine.v : null };
  if (room.phase !== "revealed") return view;
  const wrong =
    mine?.right === false && Array.isArray(mine.v) ? mine.v.find((v) => item.notes?.[v]) : null;
  return {
    ...view,
    right: mine?.right ?? null,
    answer: item.answer ? [].concat(item.answer) : null,
    why: item.why || "",
    note: wrong ? item.notes[wrong] : "",
    script: item.script || "",
  };
}

/** Totals for the teacher's last screen. No names, no lists of who missed what. */
export function summary(room) {
  const rows = room.items.map((item, i) => {
    const answers = Object.values(room.answers[i]);
    const judged = JUDGED.includes(item.kind);
    const right = answers.filter((a) => a.right).length;
    const row = {
      id: item.id,
      kind: item.kind,
      prompt: item.prompt,
      skill: item.skill,
      domain: item.domain,
      href: item.href,
      asked: answers.length > 0,
      answered: answers.length,
    };
    if (!judged || !answers.length) return row;
    const keys = [].concat(item.answer);
    const miss = Object.entries(tally(room, i))
      .filter(([id, n]) => n && !keys.includes(id))
      .sort((a, b) => b[1] - a[1])[0];
    const missText = miss && (item.options || item.sentences).find((o) => o.id === miss[0]).text;
    return {
      ...row,
      percent: Math.round((100 * right) / answers.length),
      ...(miss ? { miss: { text: missText, count: miss[1] } } : {}),
    };
  });
  return {
    title: room.title,
    people: people(room).filter((p) => present(p) && !p.removed).length,
    rows,
  };
}

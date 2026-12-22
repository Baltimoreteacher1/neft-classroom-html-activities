// Versioned, migration-safe storage for the Math Gaming Runtime.
//
// Three records, all local to the device and free of personal information:
//   ewl-universe:v1:game:<gameId>   level progress, last checkpoint, timeline, evidence
//   ewl-universe:v1:companion       Ori's concept states (shared by every game)
//   ewl-universe:v1:settings        language, volumes, access options, key bindings
//
// Every record carries `v`. MIGRATIONS[n] upgrades a record from version n to
// n + 1, so an older save is walked forward instead of being thrown away, and a
// save from a NEWER build than this page is left untouched and not loaded.
// Storage can be blocked (private windows, managed devices): every call fails
// soft into memory and `persistent` turns false so the shell can say so.

export const SAVE_VERSION = 1;
const PREFIX = "ewl-universe:v1:";

/** @type {Record<number, (record: any) => any>} */
export const MIGRATIONS = {};

const memory = new Map();
export const saveStatus = { persistent: true };

function read(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? (memory.get(key) ?? null) : JSON.parse(raw);
  } catch {
    saveStatus.persistent = false;
    return memory.get(key) ?? null;
  }
}

function write(key, value) {
  memory.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Quota or blocked storage: keep playing from memory.
    saveStatus.persistent = false;
  }
}

/** Walk a record forward to SAVE_VERSION; null when it cannot be used. */
export function migrate(record) {
  if (!record || typeof record !== "object" || typeof record.v !== "number") return null;
  let r = record;
  while (r.v < SAVE_VERSION) {
    const step = MIGRATIONS[r.v];
    if (!step) return null;
    r = step(r);
  }
  return r.v === SAVE_VERSION ? r : null;
}

export function emptyGameSave(gameId) {
  return {
    v: SAVE_VERSION,
    gameId,
    level: 0, // index of the level in play
    levelId: "", // the same level by id, which survives levels being added around it
    unlocked: 0, // highest level index opened
    completed: [], // level ids finished at least once
    checkpoint: null, // { level, id, snapshot, seed }
    timeline: null, // Timeline.serialize()
    evidence: null, // EvidenceLog.serialize()
    objects: {}, // student-created mathematical objects, by stable id
    achievements: [],
  };
}

export function loadGame(gameId) {
  const r = migrate(read(`game:${gameId}`));
  return r && r.gameId === gameId ? { ...emptyGameSave(gameId), ...r } : emptyGameSave(gameId);
}

/**
 * The level order of games that have since gained levels between the old ones.
 * A save written before `levelId` existed holds positions in these lists.
 * @type {Record<string, string[]>}
 */
export const FORMER_LEVELS = {
  "power-plant": ["cold-start", "coil-budget", "sequencer-hall", "helix-core"],
  "expression-factory": ["word-crates", "assembly-line", "twin-lines", "streamline"],
  "final-reality": ["the-unraveling", "encore"],
};

/**
 * Games whose level worlds were replaced while keeping level ids. A checkpoint is a copy of a
 * world, so one without this mark cannot be read; the level itself and all progress are kept.
 * @type {Record<string, string>}
 */
export const LAYOUT = { "expression-factory": "3", "final-reality": "3" };

/**
 * Put a saved game's positions onto this build's level list, by level id.
 * A checkpoint from a former layout is a world this build cannot read, so it is dropped.
 * @param {ReturnType<typeof emptyGameSave>} save @param {{ id: string }[]} levels
 */
export function settleLevels(saved, levels) {
  const stale = saved.checkpoint && saved.checkpoint.layout !== LAYOUT[saved.gameId];
  const save = LAYOUT[saved.gameId] && stale ? { ...saved, checkpoint: null } : saved;
  const at = (id) => levels.findIndex((l) => l.id === id);
  if (save.levelId) {
    const i = at(save.levelId);
    if (i < 0) return { ...save, checkpoint: null };
    const checkpoint = save.checkpoint?.level === save.level ? { ...save.checkpoint, level: i } : null;
    return { ...save, level: i, unlocked: Math.max(save.unlocked, i), checkpoint };
  }
  const former = FORMER_LEVELS[save.gameId];
  const played = save.completed.length > 0 || save.unlocked > 0 || save.checkpoint;
  if (!former || !played) return save;
  const move = (i) => Math.max(0, at(former[Math.min(i, former.length - 1)]));
  const level = move(save.level);
  const unlocked = Math.max(level, move(save.unlocked));
  return { ...save, level, levelId: levels[level].id, unlocked, checkpoint: null };
}

export function saveGame(record) {
  write(`game:${record.gameId}`, { ...record, v: SAVE_VERSION });
}

export function loadCompanion() {
  const r = read("companion");
  return r && r.v === 1 && r.concepts ? r : null;
}

export function saveCompanion(state) {
  write("companion", state);
}

export const DEFAULT_SETTINGS = {
  v: SAVE_VERSION,
  lang: "",
  sfx: 0.8,
  music: 0.45,
  voice: 0,
  reduced: false,
  lowfx: false,
  contrast: false,
  guide: false,
  keys: null,
};

export function loadSettings() {
  const r = migrate(read("settings"));
  return { ...DEFAULT_SETTINGS, ...(r || {}) };
}

export function saveSettings(settings) {
  write("settings", { ...settings, v: SAVE_VERSION });
}

const isLang = (v) => v === "en" || v === "es";

/** The language chosen elsewhere on the site: the curriculum shell's, then the lesson tools'. */
export function siteLang() {
  const get = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null; // storage blocked: no site choice to honour
    }
  };
  return [get("edu_lang"), get("nt-lang")].find(isLang) || "";
}

/**
 * ?lang, then the student's own choice in a game, then the site's, then English.
 * `settings.lang` is "" until the student uses the language button (DEFAULT_SETTINGS),
 * in every save ever written, so changing a volume never counts as choosing English.
 * @param {string | null} url @param {string} own @param {string} site
 */
export function pickLang(url, own, site) {
  return [url, own, site].find(isLang) || "en";
}

/** Every game's progress, for the arcade map. */
export function loadAll(gameIds) {
  return gameIds.map((id) => loadGame(id));
}

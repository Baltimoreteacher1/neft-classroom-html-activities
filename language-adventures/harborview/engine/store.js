// Local-only persistence for Harborview. No network, no analytics, no identity.
// The teacher and family pages read the same key from this origin.

import { MISSIONS, MISSIONS_BY_ID, currentMission } from "./content.js";

export const SAVE_KEY = "harborview.save.v1";
export const SAVE_VERSION = 1;

export const DEFAULT_SETTINGS = {
  captions: true,
  voice: true,
  rate: 0.95,
  reduceMotion: false,
  textScale: 1,
  contrast: false,
  haptics: false,
};

export const DEFAULT_AVATAR = {
  skin: "#c58c62",
  hair: "wave",
  hairColor: "#2b1c14",
  shirt: "#1fa6a2",
  pants: "#17324d",
  body: "medium",
  accessory: "none",
};

export function freshState() {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    profile: {
      name: "",
      avatar: { ...DEFAULT_AVATAR },
      band: "3-5",
      level: 2,
      domains: { listening: 2, speaking: 1, reading: 3, writing: 2 },
    },
    position: { x: -2.1, z: 15.4, district: "home" },
    progress: {},
    evidence: [],
    journal: [],
    phone: [],
    coins: 12,
    relations: {},
    flags: {},
    settings: { ...DEFAULT_SETTINGS },
    clock: 9,
  };
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function migrate(raw) {
  const base = freshState();
  if (!raw || typeof raw !== "object") return base;
  const state = {
    ...base,
    ...raw,
    profile: {
      ...base.profile,
      ...(raw.profile || {}),
      avatar: { ...base.profile.avatar, ...(raw.profile?.avatar || {}) },
      domains: { ...base.profile.domains, ...(raw.profile?.domains || {}) },
    },
    settings: { ...base.settings, ...(raw.settings || {}) },
    progress: raw.progress && typeof raw.progress === "object" ? raw.progress : {},
    evidence: Array.isArray(raw.evidence) ? raw.evidence : [],
    journal: Array.isArray(raw.journal) ? raw.journal : [],
    phone: Array.isArray(raw.phone) ? raw.phone : [],
    relations: raw.relations && typeof raw.relations === "object" ? raw.relations : {},
    flags: raw.flags && typeof raw.flags === "object" ? raw.flags : {},
  };
  state.version = SAVE_VERSION;
  state.profile.level = clamp(Number(state.profile.level) || 2, 1, 6);
  for (const key of ["listening", "speaking", "reading", "writing"]) {
    state.profile.domains[key] = clamp(Number(state.profile.domains[key]) || 2, 1, 6);
  }
  state.settings.textScale = clamp(Number(state.settings.textScale) || 1, 0.9, 1.5);
  state.settings.rate = clamp(Number(state.settings.rate) || 0.95, 0.6, 1.2);
  state.coins = Number.isFinite(state.coins) ? state.coins : base.coins;
  state.clock = Number.isFinite(state.clock) ? state.clock : 9;
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshState();
    return migrate(JSON.parse(raw));
  } catch {
    return freshState();
  }
}

export function saveState(state) {
  state.updatedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* storage can be unavailable in private modes */
  }
  return freshState();
}

export function exportState(state) {
  return JSON.stringify(state, null, 2);
}

export function importState(text) {
  const parsed = JSON.parse(text);
  return migrate(parsed);
}

const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function recordEvidence(state, entry) {
  const ev = {
    id: id(),
    at: Date.now(),
    missionId: entry.missionId ?? "",
    missionTitle: entry.missionTitle ?? "",
    stepId: entry.stepId ?? "",
    domain: entry.domain ?? "speaking",
    fn: entry.fn ?? "",
    outcome: entry.outcome ?? "success",
    support: clamp(Number(entry.support) || 0, 0, 3),
    confidence: entry.confidence ?? "observed",
    band: state.profile.band,
    level: state.profile.level,
    text: typeof entry.text === "string" ? entry.text.slice(0, 1200) : "",
    revision: Boolean(entry.revision),
    transfer: Boolean(entry.transfer),
  };
  state.evidence.push(ev);
  if (state.evidence.length > 400) state.evidence.splice(0, state.evidence.length - 400);
  return ev;
}

export function addJournal(state, phrase, note = "", missionId = "") {
  const clean = phrase.trim().slice(0, 220);
  if (!clean) return null;
  const existing = state.journal.find((entry) => entry.phrase.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  const entry = { id: id(), at: Date.now(), phrase: clean, note: note.slice(0, 220), missionId };
  state.journal.push(entry);
  return entry;
}

export function addPhone(state, from, text) {
  const entry = { id: id(), at: Date.now(), from, text: text.slice(0, 300), read: false };
  state.phone.push(entry);
  if (state.phone.length > 40) state.phone.splice(0, state.phone.length - 40);
  return entry;
}

export function setProgress(state, missionId, patch) {
  const previous = state.progress[missionId] || { status: "active", step: 0, attempts: 0 };
  state.progress[missionId] = { ...previous, ...patch, updatedAt: Date.now() };
  return state.progress[missionId];
}

export function summarise(state) {
  const domains = {
    listening: { attempts: 0, success: 0, support: 0 },
    speaking: { attempts: 0, success: 0, support: 0 },
    reading: { attempts: 0, success: 0, support: 0 },
    writing: { attempts: 0, success: 0, support: 0 },
  };
  const supports = [0, 0, 0, 0];
  for (const ev of state.evidence) {
    const bucket = domains[ev.domain] || (domains[ev.domain] = { attempts: 0, success: 0, support: 0 });
    bucket.attempts += 1;
    if (ev.outcome === "success") bucket.success += 1;
    bucket.support += ev.support;
    supports[clamp(Number(ev.support) || 0, 0, 3)] += 1;
  }
  const done = MISSIONS.filter((m) => state.progress[m.id]?.status === "done");
  const active = MISSIONS.filter((m) => state.progress[m.id]?.status === "active");
  const samples = state.evidence
    .filter((ev) => ev.text)
    .slice(-8)
    .reverse()
    .map((ev) => ({
      at: ev.at,
      mission: ev.missionTitle,
      domain: ev.domain,
      outcome: ev.outcome,
      support: ev.support,
      transfer: ev.transfer,
      text: ev.text,
    }));
  const next = currentMission(state);
  return {
    name: state.profile.name || "Guest",
    band: state.profile.band,
    level: state.profile.level,
    domains: state.profile.domains,
    missionsDone: done.map((m) => ({ id: m.id, title: m.title, campaign: m.campaign })),
    missionsActive: active.map((m) => ({ id: m.id, title: m.title, step: state.progress[m.id].step })),
    missionsTotal: MISSIONS.length,
    domainEvidence: domains,
    supports,
    samples,
    journal: state.journal.length,
    phoneUnread: state.phone.filter((m) => !m.read).length,
    nextMission: next ? { id: next.id, title: next.title } : null,
    coins: state.coins,
    minutes: Math.max(1, Math.round((Date.now() - state.createdAt) / 60000)),
  };
}

export function missionById(missionId) {
  return MISSIONS_BY_ID[missionId] || null;
}

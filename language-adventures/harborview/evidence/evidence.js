// Teacher evidence page. Local-only: reads this browser's Harborview save.
import {
  loadState,
  saveState,
  summarise,
  exportState,
  importState,
  resetState,
  SAVE_KEY,
} from "../engine/store.js";
import { MISSIONS, BANDS, LEVELS } from "../engine/content.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOMAINS = ["listening", "speaking", "reading", "writing"];
const SUPPORT_LABELS = ["Independent", "Clue", "Word help", "Model and revise"];
const DOMAIN_NOTES = {
  listening: "Understanding spoken requests and directions.",
  speaking: "Taking part in a conversation.",
  reading: "Using signs, labels, recipes and sources.",
  writing: "Producing invitations, reasons and summaries.",
};

let state = null;
let assignmentEls = null;

const $ = (id) => document.getElementById(id);

function setStatus(message) {
  const el = $("status");
  if (el) el.textContent = message;
}

function when(timestamp) {
  const date = new Date(Number(timestamp) || Date.now());
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today ${time}`;
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${time}`;
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function pill(text, extra = "") {
  const span = document.createElement("span");
  span.className = `pill${extra ? ` ${extra}` : ""}`;
  span.textContent = text;
  return span;
}

/* ── Renderers ───────────────────────────────────────────────────────── */

function renderWho(summary) {
  setText("who-name", summary.name);
  const band = BANDS[summary.band]?.label ?? summary.band;
  setText("who-band", band);
  const level = LEVELS[summary.level] ?? LEVELS[2];
  setText("who-level", `Level ${summary.level} · ${level.label}`);
  setText("who-minutes", `${summary.minutes} min`);
  setText(
    "who-missions",
    `${summary.missionsDone.length} of ${summary.missionsTotal}`,
  );
  setText("who-journal", `${summary.journal}`);
}

function renderDomains(summary) {
  const host = $("domains");
  if (!host) return;
  host.replaceChildren();
  for (const domain of DOMAINS) {
    const evidence = summary.domainEvidence[domain] || { attempts: 0, success: 0, support: 0 };
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.domain = domain;

    const heading = document.createElement("h3");
    heading.textContent = domain;
    card.append(heading);

    if (!evidence.attempts) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "No evidence yet.";
      card.append(empty);
    } else {
      const big = document.createElement("p");
      big.className = "big";
      big.textContent = `${evidence.success} of ${evidence.attempts}`;
      card.append(big);

      const sub = document.createElement("p");
      sub.className = "sub";
      const average = evidence.support / evidence.attempts;
      sub.textContent = `Average scaffold tier across ${evidence.attempts} attempt${evidence.attempts === 1 ? "" : "s"}: ${average.toFixed(1)}`;
      card.append(sub);

      const profile = summary.domains?.[domain];
      if (profile) {
        const levelPill = document.createElement("p");
        levelPill.className = "sub";
        levelPill.textContent = `Profile: Level ${profile} · ${LEVELS[profile]?.label ?? ""}`;
        card.append(levelPill);
      }
    }

    const note = document.createElement("p");
    note.className = "sub";
    note.textContent = DOMAIN_NOTES[domain];
    card.append(note);
    host.append(card);
  }
}

function renderSupports(summary) {
  const body = $("supports");
  if (!body) return;
  body.replaceChildren();
  const counts = summary.supports || [0, 0, 0, 0];
  SUPPORT_LABELS.forEach((label, tier) => {
    const row = document.createElement("tr");
    const tierCell = document.createElement("td");
    tierCell.textContent = String(tier);
    const labelCell = document.createElement("td");
    labelCell.textContent = label;
    const countCell = document.createElement("td");
    countCell.className = "num";
    countCell.textContent = String(counts[tier] || 0);
    row.append(tierCell, labelCell, countCell);
    body.append(row);
  });
}

function renderSamples(summary) {
  const host = $("samples");
  if (!host) return;
  host.replaceChildren();
  if (!summary.samples.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent =
      "No written or spoken samples yet. They appear after the player answers a question in their own words.";
    host.append(empty);
    return;
  }
  for (const sample of summary.samples) {
    const item = document.createElement("li");
    item.className = "sample";

    const meta = document.createElement("div");
    meta.className = "sample-meta";
    const mission = document.createElement("strong");
    mission.textContent = sample.mission || "Practice";
    meta.append(mission, pill(sample.domain), pill(SUPPORT_LABELS[sample.support] || "Independent", "support"));
    if (sample.outcome === "clarified") meta.append(pill("clarified"));
    if (sample.transfer) meta.append(pill("new context", "transfer"));
    const time = document.createElement("span");
    time.textContent = when(sample.at);
    meta.append(time);
    item.append(meta);

    const quote = document.createElement("blockquote");
    quote.textContent = sample.text;
    item.append(quote);
    host.append(item);
  }
}

function missionStates() {
  const byId = new Map(MISSIONS.map((mission) => [mission.id, mission]));
  const predecessor = new Map();
  for (const mission of MISSIONS) {
    if (mission.next && byId.has(mission.next)) predecessor.set(mission.next, mission.id);
  }
  return MISSIONS.map((mission) => {
    const progress = state.progress?.[mission.id];
    if (progress?.status === "done") return { mission, state: "done" };
    if (progress?.status === "active") return { mission, state: "active" };
    const previousId = predecessor.get(mission.id);
    if (previousId && state.progress?.[previousId]?.status !== "done") {
      return { mission, state: "locked" };
    }
    return { mission, state: "available" };
  });
}

function renderQueue(summary) {
  const nextHost = $("next-mission");
  if (nextHost) {
    nextHost.textContent = summary.nextMission
      ? `Suggested next: ${summary.nextMission.title}`
      : "Every mission in the vertical slice is complete. Repeat one for fluency, or try a new grade band.";
  }

  const queue = $("queue");
  if (!queue) return;
  queue.replaceChildren();
  const states = missionStates();
  const order = { active: 0, available: 1, locked: 2, done: 3 };
  states.sort((a, b) => order[a.state] - order[b.state]);
  for (const { mission, state: status } of states) {
    const item = document.createElement("li");
    item.dataset.state = status;
    const title = document.createElement("strong");
    title.textContent = mission.title;
    const campaign = document.createElement("span");
    campaign.textContent = mission.campaign;
    const stateLabel = document.createElement("span");
    stateLabel.className = "state";
    stateLabel.textContent = status;
    item.append(title, campaign, stateLabel);
    queue.append(item);
  }
}

/* ── Assignment builder ──────────────────────────────────────────────── */

function baseUrl() {
  const path = location.pathname.replace(/evidence\/?$/, "");
  return `${location.origin}${path}`;
}

function updateLink() {
  if (!assignmentEls) return;
  const { band, level, mission, url, open } = assignmentEls;
  const params = new URLSearchParams({ mission: mission.value, band: band.value, level: level.value });
  const href = `${baseUrl()}?${params.toString()}`;
  url.value = href;
  open.href = href;
}

function buildAssignment(summary) {
  const band = $("assign-band");
  const level = $("assign-level");
  const mission = $("assign-mission");
  if (!band || !level || !mission) return;

  band.replaceChildren();
  for (const [id, meta] of Object.entries(BANDS)) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = meta.label;
    band.append(option);
  }

  level.replaceChildren();
  for (const [value, meta] of Object.entries(LEVELS)) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = `Level ${value} · ${meta.label}`;
    level.append(option);
  }

  mission.replaceChildren();
  for (const entry of MISSIONS) {
    const option = document.createElement("option");
    option.value = entry.id;
    option.textContent = `${entry.campaign}: ${entry.title}`;
    mission.append(option);
  }

  band.value = BANDS[summary.band] ? summary.band : "3-5";
  level.value = String(LEVELS[summary.level] ? summary.level : 2);
  const suggestion = summary.nextMission?.id || MISSIONS[0].id;
  mission.value = suggestion;

  assignmentEls = { band, level, mission, url: $("assign-url"), open: $("open-link") };
  for (const control of [band, level, mission]) {
    control.addEventListener("change", updateLink);
  }
  updateLink();
}

async function copyLink() {
  if (!assignmentEls) return;
  const value = assignmentEls.url.value;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
    } else {
      assignmentEls.url.removeAttribute("readonly");
      assignmentEls.url.select();
      document.execCommand("copy");
      assignmentEls.url.setAttribute("readonly", "readonly");
    }
    setStatus("Link copied.");
  } catch {
    assignmentEls.url.focus();
    assignmentEls.url.select();
    setStatus("Copy did not work. The link is selected: press Control and C.");
  }
}

/* ── Data controls ───────────────────────────────────────────────────── */

function download() {
  const blob = new Blob([exportState(state)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "harborview-evidence.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  setStatus("Downloaded harborview-evidence.json.");
}

function importFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = importState(String(reader.result));
      saveState(imported);
      state = imported;
      render();
      setStatus(`Imported ${file.name}. This page now shows that save.`);
    } catch {
      setStatus("That file is not a Harborview save. Nothing changed.");
    }
  };
  reader.onerror = () => setStatus("The file could not be read. Nothing changed.");
  reader.readAsText(file);
}

function deleteSave() {
  const ok = window.confirm(
    "Delete this browser's Harborview save? Mission progress and samples will be gone. Download a JSON copy first if you need it.",
  );
  if (!ok) return;
  state = resetState();
  render();
  setStatus("Local save deleted. The game starts fresh.");
}

/* ── Boot ────────────────────────────────────────────────────────────── */

function render() {
  const summary = summarise(state);
  renderWho(summary);
  renderDomains(summary);
  renderSupports(summary);
  renderSamples(summary);
  renderQueue(summary);
  if (!assignmentEls) buildAssignment(summary);
  else {
    assignmentEls.band.value = BANDS[summary.band] ? summary.band : assignmentEls.band.value;
    assignmentEls.level.value = String(LEVELS[summary.level] ? summary.level : assignmentEls.level.value);
    updateLink();
  }
}

function start() {
  state = loadState();
  render();
  $("copy-link")?.addEventListener("click", copyLink);
  $("download")?.addEventListener("click", download);
  $("delete")?.addEventListener("click", deleteSave);
  $("import-button")?.addEventListener("click", () => $("import-file")?.click());
  $("import-file")?.addEventListener("change", (event) => importFile(event.target.files?.[0]));
  const stored = (() => {
    try {
      return localStorage.getItem(SAVE_KEY) ? "" : "No save yet. The game writes one on first launch.";
    } catch {
      return "This browser blocks local storage, so this page cannot show a save.";
    }
  })();
  if (stored) setStatus(stored);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
}

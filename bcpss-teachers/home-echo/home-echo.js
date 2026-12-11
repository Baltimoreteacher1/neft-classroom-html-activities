// Home Echo teacher panel: intake (paste, scan, #fragment), on-device storage, counts, next steps, Impact Brief,
// and the opt-in Beta Usage total. Pure logic lives in aggregate.js; this file only touches the DOM, storage,
// the camera and (on an explicit button press) the shared signals client. No Echo field ever leaves the device.
import { isoWeek } from "../../lp/assets/teachback/codec.js";
import { reportOptIn } from "../../shared/signals/client.js";
import { MAX_EVENTS_PER_REQUEST } from "../../shared/signals/vocab.js";
import { createExportCard } from "../export-bar.js";
import {
  emptyStore,
  ingest,
  LANG_LABELS,
  markReported,
  nextSteps,
  OPT_IN_ID,
  PATTERN_MIN,
  parseStore,
  percent,
  REFLECTION_LABELS,
  STORE_KEY,
  serializeStore,
  summarize,
  unreportedThisWeek,
} from "./aggregate.js";

const CATALOG_URL = "/lp/assets/teachback/catalog.json";
const $ = (id) => document.getElementById(id);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const weekLabel = (w) => `week ${Number(w.slice(2))} of 20${w.slice(0, 2)}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

let catalog = null;
let storage = "ok"; // ok | blocked | full
let store = load();

/* ---------- storage ---------- */

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? parseStore(raw) : emptyStore();
  } catch {
    storage = "blocked";
    return emptyStore();
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, serializeStore(store));
    storage = "ok";
  } catch (error) {
    storage = error?.name === "QuotaExceededError" || error?.code === 22 ? "full" : "blocked";
  }
  paintStorage();
}

function paintStorage() {
  const el = $("heStorage");
  const text = {
    blocked:
      "This browser is not letting the page save. Codes you add are counted until you close this tab, then they are gone. Print the Impact Brief before you leave.",
    full: "This browser's storage is full, so the newest codes were not saved. They are counted until you close this tab. Print the Impact Brief before you leave.",
  }[storage];
  el.hidden = !text;
  el.textContent = text || "";
}

/* ---------- intake ---------- */

const STATUS_TEXT = { added: "Counted", duplicate: "Already counted", invalid: "Not counted" };

function add(text) {
  const { store: next, results } = ingest(store, text, { week: isoWeek() });
  if (!results.length) return;
  store = next;
  if (results.some((r) => r.status === "added")) save();
  const list = $("heResults");
  list.innerHTML = results
    .map(
      (r) => `<li class="he-result he-result--${r.status}">
        <span class="he-result__status">${STATUS_TEXT[r.status]}</span>
        <code class="he-result__code">${esc(r.code || r.input)}</code>
        <span class="he-result__why">${esc(r.message)}</span></li>`,
    )
    .join("");
  $("heResultsWrap").hidden = false;
  const n = (s) => results.filter((r) => r.status === s).length;
  $("heAnnounce").textContent =
    `${plural(n("added"), "code", "codes")} counted, ${n("duplicate")} already counted, ${n("invalid")} not counted.`;
  render();
}

function readHash() {
  const hash = location.hash.slice(1);
  if (!hash) return;
  try {
    let text = hash;
    try {
      text = decodeURIComponent(hash);
    } catch {
      /* a malformed %-escape: the decoder reports the raw text as not a code */
    }
    add(text);
  } finally {
    // The code was read; keep it out of the address bar, history and any copied link.
    history.replaceState(null, "", location.pathname + location.search);
  }
}

/* ---------- scanning (BarcodeDetector + camera, where the browser has both) ---------- */

let stream = null;
let scanTimer = 0;

async function canScan() {
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) return false;
  try {
    const formats = await window.BarcodeDetector.getSupportedFormats?.();
    return !formats || formats.includes("qr_code");
  } catch {
    return false;
  }
}

function stopScan() {
  clearTimeout(scanTimer);
  for (const t of stream?.getTracks() || []) t.stop();
  stream = null;
  $("heScan").hidden = true;
  $("heVideo").srcObject = null;
}

async function startScan() {
  const note = $("heScanNote");
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
  } catch {
    note.textContent =
      "The camera is not available or was not allowed. Pasting the code works on every device.";
    return;
  }
  const video = $("heVideo");
  video.srcObject = stream;
  $("heScan").hidden = false;
  await video.play().catch(() => {});
  const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
  note.textContent = "Hold the Echo QR code in front of the camera.";
  const tick = async () => {
    if (!stream) return;
    try {
      const [hit] = await detector.detect(video);
      if (hit?.rawValue) {
        stopScan();
        note.textContent = "Code read. Scan another, or paste more codes.";
        add(hit.rawValue);
        $("heScanBtn").focus();
        return;
      }
    } catch {
      /* a frame that could not be read: try the next one */
    }
    scanTimer = setTimeout(tick, 350);
  };
  tick();
}

/* ---------- counts ---------- */

function table(caption, rows, total) {
  return `<div class="in-panel he-table-panel"><table class="he-table">
    <caption>${esc(caption)}</caption>
    <thead><tr><th scope="col">Answer</th><th scope="col">Echoes</th><th scope="col">Share</th></tr></thead>
    <tbody>${rows
      .map(
        ([label, n]) =>
          `<tr><th scope="row">${esc(label)}</th><td>${n}</td><td>${percent(n, total)}%</td></tr>`,
      )
      .join("")}</tbody></table></div>`;
}

function countsHtml(s, { top = 5 } = {}) {
  const kpi = (label, value, note = "", hook = "") =>
    `<div class="in-kpi"><p class="in-kpi-label">${esc(label)}</p><p class="in-kpi-value"${hook ? ` data-tb="${hook}"` : ""}>${esc(value)}</p>${
      note ? `<p class="he-kpi-note">${esc(note)}</p>` : ""
    }</div>`;
  const activities = s.activities.slice(0, top);
  return `<div class="in-kpi-row he-kpis">
      ${kpi("Echoes received this week", s.thisWeek, `entered in ISO ${weekLabel(s.week)}`, "families-reached")}
      ${kpi("Echoes received, all time", s.total, "distinct codes on this device")}
      ${kpi("Completed the activity", `${percent(s.completed, s.total)}%`, `${s.completed} of ${s.total}`)}
    </div>
    <div class="in-grid he-grid">
      ${table(
        "Language used at home",
        Object.entries(LANG_LABELS).map(([k, l]) => [l, s.langs[k]]),
        s.total,
      )}
      ${table(
        "What families said",
        Object.entries(REFLECTION_LABELS).map(([k, l]) => [l, s.reflections[k]]),
        s.total,
      )}
      <div class="in-panel he-table-panel"><table class="he-table">
        <caption>Top activities</caption>
        <thead><tr><th scope="col">Activity</th><th scope="col">Echoes</th><th scope="col">Asked for help</th></tr></thead>
        <tbody>${
          activities.length
            ? activities
                .map(
                  (a) =>
                    `<tr><th scope="row">${esc(a.title)}${a.title === a.key ? "" : ` <span class="he-key">${esc(a.key)}</span>`}</th><td>${a.count}</td><td>${a.moreHelp}</td></tr>`,
                )
                .join("")
            : `<tr><td colspan="3">No Echoes yet.</td></tr>`
        }</tbody></table></div>
      ${table(
        "Grade band (optional answer)",
        Object.entries(s.grades).map(([k, n]) => [
          k === "not given" ? "Not given" : `Grades ${k}`,
          n,
        ]),
        s.total,
      )}
    </div>`;
}

function stepsHtml(steps) {
  return steps
    .map(
      (st) =>
        `<li class="he-step he-step--${st.id}"><p>${esc(st.text)}${
          st.href ? ` <a href="${esc(st.href)}">${esc(st.linkText)}</a>` : ""
        }</p>${st.words?.length ? `<p class="he-hint">Key words to use in the warm-up: ${esc(st.words.join(", "))}</p>` : ""}</li>`,
    )
    .join("");
}

/* ---------- Impact Brief ---------- */

function briefHtml(s) {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return `<p class="he-brief__meta">Prepared ${esc(today)} · ISO ${esc(weekLabel(s.week))} · anonymous counts only</p>
    <h3 class="he-h3">Counts</h3>
    ${countsHtml(s, { top: 5 })}
    <h3 class="he-h3">Method</h3>
    <ul>
      <li><strong>What an Echo is.</strong> After a Teach-Back Postcard, a family taps four answers on the postcard page: whether they did the activity, the language they used at home, one of four fixed reflections, and an optional grade band. The page turns those answers into a short code that the child brings back on paper or as a QR code. The code holds no name, no free text and no device id.</li>
      <li><strong>Counting once.</strong> Each code is counted once. Entering the same code again does not add to the count. Each code also carries four random characters, so two families who gave the same answers still count as two.</li>
      <li><strong>On the teacher's device.</strong> The teacher adds codes on this panel. They are read and counted in the teacher's browser and kept in its storage. No server receives the codes.</li>
    </ul>
    <h3 class="he-h3">Honest limits</h3>
    <ul>
      <li>This is a pilot, not district-wide evidence.</li>
      <li>Every answer is self-report from families, and no one checks it.</li>
      <li>There are no names, so these counts cannot say which families answered or follow anyone over time.</li>
      <li>Families who did not return a code are invisible here. A low count may mean a code got lost, not that nothing happened at home.</li>
      <li>These counts are not learning outcomes. They show that families took part and what they said, not what students learned.</li>
      <li>A family can send back more than one Echo, one for each postcard, so these counts are Echoes, not separate households.</li>
      ${s.total < PATTERN_MIN ? `<li>With ${plural(s.total, "Echo", "Echoes")} so far, there are not enough to see a pattern.</li>` : ""}
    </ul>`;
}

/* ---------- opt-in total ---------- */

function paintOptIn() {
  const pending = unreportedThisWeek(store, { week: isoWeek() }).length;
  $("heOptinPending").textContent = pending
    ? `${plural(pending, "Echo", "Echoes")} from this week ${pending === 1 ? "has" : "have"} not been added to the total yet.`
    : "Every Echo from this week is already in the total, or there are none yet.";
  $("heOptinBtn").disabled = pending === 0;
}

const OPT_IN_REASON = {
  browser:
    "Nothing was sent: this browser asks sites not to count visits (Global Privacy Control or Do Not Track).",
  device: "Nothing was sent: this device is set to not count visits.",
  host: "Nothing was sent: the anonymous total is kept only on thelanguagepage.com.",
  gesture: "Nothing was sent. Press the button again.",
};

function onOptIn(event) {
  const codes = unreportedThisWeek(store, { week: isoWeek(), cap: MAX_EVENTS_PER_REQUEST });
  if (!codes.length) return paintOptIn();
  const { sent, reason } = reportOptIn(OPT_IN_ID, codes.length, event);
  const status = $("heOptinStatus");
  if (!sent) {
    status.textContent = OPT_IN_REASON[reason] || "Nothing was sent.";
    return;
  }
  store = markReported(store, codes.slice(0, sent));
  save();
  status.textContent = `Added ${sent} to the anonymous Beta Usage total. Only the number was sent.`;
  paintOptIn();
}

/* ---------- reset (two steps, no browser dialog) ---------- */

function resetArm(on) {
  const btn = $("heResetBtn");
  btn.dataset.armed = on ? "1" : "";
  btn.textContent = on
    ? `Yes, remove all ${plural(Object.keys(store.echoes).length, "Echo", "Echoes")}`
    : "Reset this class";
  $("heResetCancel").hidden = !on;
  $("heResetStatus").textContent = on ? "Press again to remove them, or keep them." : "";
}

function onReset() {
  if (!$("heResetBtn").dataset.armed) return resetArm(true);
  store = emptyStore();
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    /* storage blocked: the in-memory copy is already empty */
  }
  resetArm(false);
  $("heResultsWrap").hidden = true;
  $("heResetStatus").textContent = "All Echoes on this device were removed.";
  render();
}

/* ---------- render ---------- */

function render() {
  const s = summarize(store, { week: isoWeek(), catalog });
  $("heCounts").innerHTML = countsHtml(s, { top: 8 });
  $("heSteps").innerHTML = stepsHtml(nextSteps(s, catalog));
  $("heBriefBody").innerHTML = briefHtml(s);
  paintOptIn();
}

async function loadCatalog() {
  try {
    const res = await fetch(CATALOG_URL, { credentials: "omit" });
    if (res.ok) catalog = await res.json();
  } catch {
    catalog = null; // offline or not built yet: activity keys are shown instead of titles
  }
  render();
}

function init() {
  paintStorage();
  $("heForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("heInput");
    add(input.value);
    input.value = "";
  });
  $("heOptinBtn").addEventListener("click", onOptIn);
  $("heResetBtn").addEventListener("click", onReset);
  $("heResetCancel").addEventListener("click", () => {
    resetArm(false);
    $("heResetBtn").focus();
  });
  $("heScanBtn").addEventListener("click", startScan);
  $("heScanStop").addEventListener("click", () => {
    stopScan();
    $("heScanBtn").focus();
  });
  addEventListener("pagehide", stopScan);
  addEventListener("hashchange", readHash);
  canScan().then((yes) => {
    $("heScanBtn").hidden = !yes;
    if (!yes)
      $("heScanNote").textContent =
        "This browser cannot scan QR codes here. Pasting works on every device.";
  });
  $("heExport").append(
    createExportCard({
      title: "Impact Brief",
      subtitle: "Print it, save it as a PDF, or download a Word file. Anonymous counts only.",
      getFallbackTitle: () => "Home Echo Impact Brief",
      getFallbackRoot: () => $("heBriefBody"),
    }),
  );
  render();
  readHash();
  loadCatalog();
  // Keep this page usable offline through the studio's existing service worker (network-first, same origin).
  import("../offline-mode.js").then((m) => m.registerOfflineWorker()).catch(() => {});
}

init();

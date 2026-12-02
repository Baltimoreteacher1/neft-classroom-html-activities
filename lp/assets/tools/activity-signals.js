// Owner report on anonymous activity counts. Reads /api/signals/summary and /api/signals/export.csv with the site
// teacher key typed into the page (kept in a variable, sent as the x-teacher-key header, never stored or put in a URL).
const form = document.querySelector("[data-sig-form]");
const statusEl = document.querySelector("[data-sig-status]");
const wrap = document.querySelector("[data-sig-table]");
const body = document.querySelector("[data-sig-rows]");
const csvBtn = document.querySelector("[data-sig-csv]");

const pct = (x) => (x === null || x === undefined ? "n/a" : `${Math.round(x * 100)}%`);
const leaveAt = (step) => (step === null || step === undefined ? "not enough data" : `${step * 10}–${step * 10 + 10}% through`);

function query() {
  const w = form.elements["sig-window"].value;
  const params = new URLSearchParams({ sort: form.elements["sig-sort"].value });
  if (w === "week") params.set("granularity", "week");
  else params.set("days", w);
  return params.toString();
}

async function call(path) {
  const key = form.elements.key.value.trim();
  return fetch(`${path}?${query()}`, { headers: { "x-teacher-key": key }, credentials: "omit", cache: "no-store" });
}

function cell(text, label) {
  const td = document.createElement("td");
  td.textContent = text;
  if (label) td.dataset.label = label;
  return td;
}

function draw(report) {
  body.replaceChildren();
  for (const r of report.rows) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = r.activityId;
    tr.append(th, cell(r.surface), cell(String(r.starts)), cell(pct(r.completionRate)), cell(r.hintsPerStart.toFixed(2)), cell(pct(r.quitRate)), cell(leaveAt(r.dropOffStep)), cell(String(r.daysCounted)));
    body.append(tr);
  }
  wrap.hidden = report.rows.length === 0;
  const hidden = report.hidden ? ` ${report.hidden} more had too few events to show.` : "";
  statusEl.textContent = report.rows.length
    ? `${report.rows.length} activities shown.${hidden}`
    : `Nothing to show yet.${hidden || " No activity has reached 10 events in a day."}`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.textContent = "Loading…";
  csvBtn.disabled = true;
  try {
    const res = await call("/api/signals/summary");
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("That key was not accepted.");
    if (res.status === 503) throw new Error("The report is not set up on this site yet.");
    if (!res.ok) throw new Error("The report could not be loaded.");
    if (data.available === false) {
      wrap.hidden = true;
      statusEl.textContent = "Counting has not started: the database table has not been created yet.";
      return;
    }
    draw(data);
    csvBtn.disabled = false;
  } catch (err) {
    wrap.hidden = true;
    statusEl.textContent = err.message;
  }
});

csvBtn.addEventListener("click", async () => {
  const res = await call("/api/signals/export.csv");
  if (!res.ok) {
    statusEl.textContent = "The CSV could not be downloaded.";
    return;
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = "activity-signals.csv";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

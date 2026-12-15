// Teacher Hub "My class" widgets for Strategy Studio: saved strategies, class snapshot, goals due.
// Read-only views of the same browser storage Strategy Studio writes (lp/assets/strategies/data.js). Nothing is sent
// anywhere. Storage belongs to the site's address, so on a host other than thelanguagepage.com the widgets show the
// empty state with a link to Strategy Studio there.
import { createStore } from "/lp/assets/strategies/data.js";
import { dueSoon, goalStatus, snapshot } from "/lp/assets/strategies/engine.js";

const HOME =
  /(^|\.)thelanguagepage\.com$/.test(location.hostname) || location.hostname === "localhost"
    ? ""
    : "https://thelanguagepage.com";
const SS = `${HOME}/strategies/`;
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

async function titles() {
  try {
    const r = await fetch("/lp/assets/strategies/index.json");
    return r.ok ? new Map((await r.json()).map((a) => [a.slug, a.title.en])) : new Map();
  } catch {
    return new Map();
  }
}

function card(title, body, href, link) {
  return `<section class="th-card ss-widget"><h3>${esc(title)}</h3>${body}<div class="th-card-actions"><a class="btn" href="${href}">${esc(link)}</a></div></section>`;
}

async function render() {
  const host = document.getElementById("thHome");
  if (!host) return;
  let box = document.getElementById("ssWidgets");
  if (!box) {
    box = document.createElement("div");
    box.id = "ssWidgets";
    box.className = "th-home ss-widgets";
    box.setAttribute("aria-label", "Strategy Studio");
    host.after(box);
  }
  const store = createStore();
  const st = store.state;
  const names = await titles();
  const saved = st.saved.slice(-5).reverse();
  const savedBody = saved.length
    ? `<ul>${saved.map((s) => `<li><a href="${SS}${esc(s)}/">${esc(names.get(s) || s)}</a></li>`).join("")}</ul>`
    : `<p>No saved strategies yet. Save one from the strategy library and it shows here.</p>`;
  const students = store.students();
  const snap = snapshot(students, today());
  const snapBody = students.length
    ? `<ul><li>${snap.active} active students</li><li>${snap.newcomers} newcomers</li><li>${snap.longTerm} long-term English learners (6+ years)</li><li>${snap.recentlyExited} exited in the last two years</li></ul>`
    : `<p>No students in My Class yet. Add them by nickname in Strategy Studio.</p>`;
  const goals = st.goals.filter((g) => goalStatus(g, today()) !== "met");
  const due = goals.filter((g) => dueSoon(g, today()) || goalStatus(g, today()) === "at-risk");
  const byId = new Map(students.map((s) => [s.id, s.alias]));
  const goalBody = goals.length
    ? due.length
      ? `<ul>${due
          .slice(0, 5)
          .map(
            (g) =>
              `<li>${esc(byId.get(g.studentId) || "")}: ${esc(g.text)} <em>(${goalStatus(g, today()) === "at-risk" ? "at risk" : `due ${esc(g.due)}`})</em></li>`,
          )
          .join("")}</ul>`
      : `<p>No language goals are due in the next two weeks.</p>`
    : `<p>No language goals yet.</p>`;
  box.innerHTML = [
    card("Saved strategies", savedBody, `${SS}library/?show=saved`, "Open the library"),
    card("Class snapshot", snapBody, `${SS}class/snapshot/`, "Open the snapshot"),
    card("Goals due", goalBody, `${SS}goals/`, "Open goals"),
  ].join("");
}

render();
addEventListener("storage", (e) => {
  if (e.key && /^(lp:strategies|accessTeacher:v1:)/.test(e.key)) render();
});

// Browser Back and Forward for the lab. Each tab change is one history entry, and the address keeps the view
// (tab, student, subject, year, demo) so a refresh or a shared link lands in the same place. Student and subject
// changes inside a tab replace the entry instead of piling up. Nothing but ids and labels ever enters the address.
const TAB_IDS = [
  "easy",
  "workspace",
  "subject",
  "plan",
  "groups",
  "progress",
  "evidence",
  "methods",
];

function address(ws) {
  const p = new URLSearchParams();
  p.set("tab", ws.tab);
  if (ws.mode === "demo") p.set("demo", "1");
  if (ws.studentId) p.set("student", ws.studentId);
  p.set("subject", ws.subject);
  p.set("year", ws.year);
  return `${location.pathname}?${p}`;
}

/** Call before a tab change to give it its own history entry. */
export function pushNav(ws) {
  const url = address(ws);
  if (url !== location.pathname + location.search) history.pushState({ msx: 1 }, "", url);
}

/** Call after every render so the address always matches what is on screen. */
export function syncNav(ws) {
  history.replaceState(history.state || { msx: 1 }, "", address(ws));
}

/** Back and Forward restore the tab, student, subject and year from the address, then redraw. */
export function installNav(ctl) {
  window.addEventListener("popstate", () => {
    const p = new URLSearchParams(location.search);
    const { ws } = ctl;
    if (TAB_IDS.includes(p.get("tab"))) ws.tab = p.get("tab");
    if (ctl.subjectIds.includes(p.get("subject"))) ws.subject = p.get("subject");
    if (ctl.years.includes(p.get("year"))) ws.year = p.get("year");
    const sid = p.get("student");
    if (sid === ctl.CLASS || ws.students.some((s) => s.id === sid)) ws.studentId = sid;
    ws.bundles.clear();
    ctl.render();
    document.querySelector("#msxPanel h2")?.setAttribute("tabindex", "-1");
    document.querySelector("#msxPanel h2")?.focus({ preventScroll: false });
  });
}

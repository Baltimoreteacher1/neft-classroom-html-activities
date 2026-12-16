// /connect/admin/: the site owner's page. Counts and account references only. No student name or work is ever sent here.
import {
  $,
  api,
  download,
  esc,
  field,
  focusOn,
  onLanguage,
  problem,
  say,
  sending,
  t,
  when,
} from "./kit.js";

const app = $("#acct");
let data = null;
let coverage = null;
const num = (n) => new Intl.NumberFormat().format(n ?? 0);
const FLAG = {
  join_requests: "Students can ask to join with a class code",
  student_sync: "Saved work goes to accounts",
  submissions: "Students can turn work in",
};
const STATUS = { requested: "Waiting", approved: "Approved", suspended: "Suspended" };
const table = (head, rows) =>
  `<table class="ac-table"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td data-label="${head[i]}">${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;

function draw() {
  const { totals: n, teachers, orgs, security, flags, cost, audit } = data;
  const orgOptions = orgs
    .map((o) => `<option value="${esc(o.id)}">${esc(o.name)}</option>`)
    .join("");
  app.innerHTML = `<p class="ac-note">${data.realStudents ? "Real student accounts are ON for organizations marked authorized." : "Real student accounts are OFF. Every class holds made-up students only. Turning them on is a release step: see docs/language-page/accounts/README.md."}</p>
  <section><h2 id="view-title" tabindex="-1">Today</h2><dl class="ac-counts">${[
    ["Students", n.students],
    ["Active this week", n.activeThisWeek],
    ["Classes", n.classes],
    ["Teacher accounts", n.teacherAccounts],
    ["Family accounts", n.familyAccounts],
    ["Turned in this week", n.submissionsThisWeek],
  ]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${num(v)}</dd></div>`)
    .join("")}</dl></section>
  <section><h2>Teachers</h2>${
    teachers.length
      ? `<ul class="ac-rows">${teachers.map((x) => `<li class="ac-row"><div><strong>${esc(x.label)}</strong><span class="ac-meta">${STATUS[x.status]} · ${esc(orgs.find((o) => o.id === x.orgId)?.name ?? "no organization")} · ${x.classes} classes · ${when(x.updatedAt)}</span></div><form data-form="teacher" data-id="${esc(x.id)}" class="ac-inline">${x.status !== "approved" ? `<label class="ac-field"><span>Organization</span><select name="orgId">${orgOptions}</select></label><button class="btn small" type="submit" value="approved"${orgs.length ? "" : " disabled"}>Approve</button>` : `<button class="btn small secondary" type="submit" value="suspended">Suspend</button>`}</form></li>`).join("")}</ul>`
      : "<p>No teacher has asked yet.</p>"
  }<p class="muted">The name is what the teacher typed. Check who they are by another way before you approve.</p></section>
  <section><h2>Organizations</h2>${orgs
    .map(
      (
        o,
      ) => `<article class="ac-panel"><h3>${esc(o.name)}</h3><p class="ac-meta">${o.dataMode === "authorized" ? `Real students allowed since ${when(o.authorizedAt)}` : "Made-up students only"} · ${o.teachers} teachers · ${o.students} students · unused accounts deleted after ${o.retentionDays} days</p>${o.note ? `<p class="ac-keep">${esc(o.note)}</p>` : ""}
    <details><summary>Allow real students</summary>${data.realStudents ? `<form data-form="authorize" data-id="${esc(o.id)}" class="ac-form"><label class="ac-field"><span>Who authorized it, when, and where the signed agreement is kept</span><textarea name="note" rows="3" minlength="20" maxlength="500" required></textarea></label><label class="ac-check"><input type="checkbox" name="confirm" required> <span>The signed school agreement is on file.</span></label><button class="btn small" type="submit">Allow real students</button></form>` : "<p>The site switch CONNECT_REAL_STUDENTS is off.</p>"}</details></article>`,
    )
    .join("")}
    <form data-form="org" class="ac-form ac-panel"><h3>Add an organization</h3>${field("Name", "name", { attrs: 'required maxlength="80"' })}${field("Delete unused student accounts after (days)", "retentionDays", { type: "number", value: "400", attrs: 'min="30" max="1100" required' })}<button class="btn small" type="submit">Add organization</button></form></section>
  <section><h2>Switches</h2><ul class="ac-rows">${flags.map((f) => `<li class="ac-row"><div><strong>${FLAG[f.name]}</strong><span class="ac-meta">${f.on ? "On" : "Off"}</span></div><button type="button" class="btn small secondary" data-flag="${f.name}" data-on="${f.on ? "0" : "1"}" aria-label="Turn ${f.on ? "off" : "on"}: ${FLAG[f.name]}">Turn ${f.on ? "off" : "on"}</button></li>`).join("")}</ul></section>
  <section><h2>Sign-in safety, last 24 hours</h2><p>${num(security.wrongTries)} wrong tries on ${num(security.names)} login names. ${num(security.locked)} locked now.</p></section>
  <section><h2>Storage and cost</h2><p>${num(n.savedItems)} saved items, ${(n.savedBytes / 1e6).toFixed(1)} MB. About ${num(cost.monthlyWrites)} database writes a month at this week’s pace. Estimated cost above the plan’s included amount: $${cost.aboveIncluded.toFixed(2)} a month.</p><p class="muted">An estimate from this week’s saves and Cloudflare D1 list prices. The Cloudflare bill is the real number.</p></section>
  <section><h2>Activity coverage</h2>${coverage ? `<p>${num(coverage.totals.experiences)} activities and places. ${num(coverage.totals.full)} save and show answers to teachers. ${num(coverage.totals.save)} save the student’s place. ${num(coverage.totals.open)} open only and save nothing.</p>` : "<p>The coverage list did not load.</p>"}</section>
  <section><h2>Records</h2><p>Last clean-up: ${data.lastSweep ? when(data.lastSweep) : "never"}.</p><button type="button" class="btn small secondary" data-sweep>Delete expired records now</button>
    <form data-form="data" class="ac-form ac-panel"><h3>Answer a written data request</h3>${field("Student login name", "loginId", { attrs: 'required autocomplete="off"' })}${field("To delete, type the login name again", "confirm", { attrs: 'autocomplete="off"' })}<div class="ac-actions"><button class="btn small" type="submit" value="export">Download the record</button><button class="btn small secondary" type="submit" value="delete">Delete the record</button></div></form></section>
  <section><h2>Audit history</h2>${table(
    ["When", "Who", "What"],
    audit.map((a) => [when(a.at), esc(a.role), esc(a.action)]),
  )}<button type="button" class="btn small secondary" data-audit>Download the last 200 entries</button></section>`;
}
async function load(words = "") {
  const result = await api("admin/overview");
  if (!result.ok) {
    app.innerHTML = `<section class="ac-panel ac-panel-main"><h2>Site owner</h2><p>${result.error === "sign-in-again" ? "For safety, sign in again. This page opens for two hours after a sign-in." : "This page is for the site owner. Sign in with the owner’s Google account."}</p><a class="btn" href="/api/connect/auth/start?role=teacher&return=admin">${t("Sign in with Google", "Iniciar sesión con Google")}</a></section>`;
    return;
  }
  data = result;
  draw();
  if (words) {
    say(words);
    focusOn($("#view-title"));
  }
}
const run = async (path, body, words) => {
  const result = await api(path, body);
  if (!result.ok)
    return ($("[data-acct-error]").textContent =
      ADMIN_ERRORS[result.error] ?? (problem(result.error), $("[data-acct-error]").textContent));
  await load(words);
};
const ADMIN_ERRORS = {
  "org-has-students":
    "This organization already has students. Made-up and real students never mix, so make a new organization.",
  "teacher-has-classes": "This teacher has classes in another organization.",
  "authorization-needed": "Write at least 20 characters and check the box.",
  "learner-unavailable": "No student has that login name.",
};
app.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button?.dataset.flag)
    void run(
      "admin/flag",
      { name: button.dataset.flag, on: button.dataset.on === "1" },
      "Switch changed.",
    );
  if (button && "sweep" in button.dataset) void run("admin/sweep", {}, "Clean-up done.");
  if (button && "audit" in button.dataset)
    void api("admin/audit").then((r) =>
      r.ok ? download("audit.json", JSON.stringify(r.audit, null, 2)) : problem(r.error),
    );
});
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const body = Object.fromEntries(new FormData(form));
  const pressed = event.submitter?.value;
  void sending(form, async () => {
    if (form.dataset.form === "teacher")
      await run(
        "admin/teacher",
        { teacherId: form.dataset.id, status: pressed, orgId: body.orgId },
        "Teacher updated.",
      );
    if (form.dataset.form === "org")
      await run(
        "admin/org",
        { name: body.name, retentionDays: Number(body.retentionDays) },
        "Organization added.",
      );
    if (form.dataset.form === "authorize")
      await run(
        "admin/authorize",
        {
          orgId: form.dataset.id,
          authorized: true,
          note: body.note,
          confirm: body.confirm ? "school agreement on file" : "",
        },
        "Real students allowed for this organization.",
      );
    if (form.dataset.form === "data") {
      if (pressed === "delete")
        return run("admin/data", { action: "delete", ...body }, "Record deleted.");
      const result = await api("admin/data", { action: "export", loginId: body.loginId });
      if (!result.ok) return problem(result.error);
      download("student-record.json", JSON.stringify(result, null, 2));
    }
  });
});
coverage = await fetch("/shared/accounts/activities.json")
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
await load();
onLanguage(() => data && draw());

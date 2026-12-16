// The roster, adding students by hand or from a file, groups, and one student's page.
import { ask, change, confirmHtml, draw, go, requestsHtml, s } from "./classroom.js";
import {
  api,
  className,
  DOMAIN,
  day,
  download,
  esc,
  field,
  message,
  problem,
  say,
  t,
  when,
} from "./kit.js";

const PART = 30;
const validName = (name) =>
  /^[\p{L}\p{M}][\p{L}\p{M}\p{N} .'’-]{0,29}$/u.test(name) &&
  !/\d{3}/.test(name) &&
  name.split(" ").length <= 2;

function shown() {
  const { q = "", group = "", state = "" } = s.filter;
  return s.detail.students.filter(
    (p) =>
      (!q || p.alias.toLowerCase().includes(q.toLowerCase())) &&
      (!group || p.groups.includes(group)) &&
      (!state || (state === "new" ? !p.lastActiveAt : p.status === state)),
  );
}
const rowsHtml = () =>
  shown()
    .map(
      (
        p,
      ) => `<tr><th scope="row"><label class="ac-check"><input type="checkbox" data-change="pick" value="${esc(p.id)}"${s.picked?.has(p.id) ? " checked" : ""}><span class="visually-hidden">${t("Choose", "Elegir")} ${esc(p.alias)}</span></label><button type="button" class="ac-link" data-act="profile" data-id="${esc(p.id)}">${esc(p.alias)}</button></th>
      <td data-label="${t("Login name", "Nombre de acceso")}" class="ac-code">${p.canReset ? esc(p.loginId ?? "") : t("other class", "otra clase")}</td>
      <td data-label="${t("Status", "Estado")}">${p.status === "archived" ? t("Archived", "Archivado") : p.lastActiveAt ? t("Active", "Activo") : t("Not signed in yet", "Aún no ha entrado")}</td>
      <td data-label="${t("Last here", "Última vez")}">${p.lastActiveAt ? day(p.lastActiveAt) : "–"}</td>
      <td data-label="${t("Turned in", "Entregas")}">${p.turnedIn} / ${p.assigned}</td><td data-label="${t("Finished", "Terminadas")}">${p.finished}</td></tr>`,
    )
    .join("");

export function studentsView() {
  const { students, groups, requests, madeUp, classroom } = s.detail;
  s.picked ??= new Set();
  const n = s.picked.size;
  return `<h2 id="view-title" tabindex="-1">${t("Students", "Estudiantes")}</h2>
  ${requests.length ? `<section><h3>${t("Asking to join", "Piden unirse")}</h3>${requestsHtml()}</section>` : ""}
  <details class="ac-panel"${students.length ? "" : " open"}><summary>${t("Add students", "Agregar estudiantes")}</summary>${
    madeUp
      ? `<form data-form="madeUp" class="ac-form">${field(t("How many made-up students?", "¿Cuántos estudiantes ficticios?"), "count", { type: "number", value: "5", attrs: 'min="1" max="30" required' })}<button class="btn" type="submit">${t("Add made-up students", "Agregar estudiantes ficticios")}</button></form>`
      : `<form data-form="names" class="ac-form"><label class="ac-field"><span>${t("Names, one on each line", "Nombres, uno por línea")}</span><small>${t("First name, nickname or initials. No last names.", "Nombre, apodo o iniciales. Sin apellidos.")}</small><textarea name="names" rows="6">${esc(s.draftNames ?? "")}</textarea></label>
      <label class="ac-field"><span>${t("Or choose a CSV file with a name column", "O elija un archivo CSV con una columna de nombre")}</span><input type="file" accept=".csv,text/csv,text/plain" data-change="csv"></label>
      <button class="btn" type="submit">${t("Check the list", "Revisar la lista")}</button></form>${s.preview ? previewHtml() : ""}`
  }</details>
  ${
    students.length
      ? `<div class="ac-tools"><label class="ac-field"><span>${t("Find a student", "Buscar estudiante")}</span><input type="search" data-input="search" value="${esc(s.filter.q ?? "")}"></label>
    <label class="ac-field"><span>${t("Show", "Mostrar")}</span><select data-change="state"><option value="">${t("Everyone", "Todos")}</option>${[
      ["active", t("Active", "Activos")],
      ["new", t("Not signed in yet", "Aún no han entrado")],
      ["archived", t("Archived", "Archivados")],
    ]
      .map(
        ([v, l]) => `<option value="${v}"${s.filter.state === v ? " selected" : ""}>${l}</option>`,
      )
      .join("")}</select></label>
    ${groups.length ? `<label class="ac-field"><span>${t("Group", "Grupo")}</span><select data-change="group"><option value="">${t("All groups", "Todos los grupos")}</option>${groups.map((g) => `<option value="${esc(g.id)}"${s.filter.group === g.id ? " selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>` : ""}
    <button type="button" class="btn small secondary" data-act="exportRoster">${t("Download list (CSV)", "Descargar lista (CSV)")}</button></div>
  <div class="ac-actions ac-picked"><span data-picked>${pickedText(n)}</span><button type="button" class="btn small secondary" data-act="pickAll">${t("Choose all shown", "Elegir todos los visibles")}</button>
    <button type="button" class="btn small" data-act="reset" data-needs-pick${n ? "" : " disabled"}>${t("New PINs and cards", "PIN y tarjetas nuevas")}</button></div>${confirmHtml("reset")}
  <table class="ac-table"><caption class="visually-hidden">${esc(className(classroom))}</caption><thead><tr><th scope="col">${t("Student", "Estudiante")}</th><th scope="col">${t("Login name", "Nombre de acceso")}</th><th scope="col">${t("Status", "Estado")}</th><th scope="col">${t("Last here", "Última vez")}</th><th scope="col">${t("Turned in", "Entregas")}</th><th scope="col">${t("Finished", "Terminadas")}</th></tr></thead><tbody data-rows>${rowsHtml()}</tbody></table>
  <section class="ac-panel"><h3>${t("Groups", "Grupos")}</h3><p>${t("Choose students in the list, name the group, and save. You can assign work to a group.", "Elija estudiantes en la lista, dé nombre al grupo y guarde. Puede asignar trabajo a un grupo.")}</p>
    ${
      groups.length
        ? `<ul class="ac-rows">${groups
            .map(
              (g) =>
                `<li class="ac-row"><div><strong>${esc(g.name)}</strong><span class="ac-meta">${esc(
                  students
                    .filter((p) => p.groups.includes(g.id))
                    .map((p) => p.alias)
                    .join(", "),
                )}</span></div><button type="button" class="btn small secondary" data-act="groupRemove" data-id="${esc(g.id)}" aria-label="${esc(`${t("Delete group", "Eliminar grupo")} ${g.name}`)}">${t("Delete group", "Eliminar grupo")}</button></li>`,
            )
            .join("")}</ul>`
        : ""
    }
    <form data-form="group" class="ac-form">${field(t("Group name", "Nombre del grupo"), "name", { attrs: 'required maxlength="40" autocomplete="off"' })}<button class="btn secondary" type="submit">${t("Save group", "Guardar grupo")}</button></form></section>`
      : ""
  }`;
}
const pickedText = (n) => t(`${n} chosen`, `${n} elegidos`);

/* ---------- adding from a list or file ---------- */
/** Names from pasted lines or a CSV. With a header row, the column called name, student, alias or nombre is used. */
export function readNames(text) {
  const rows = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) =>
        (m[1]?.replaceAll('""', '"') ?? m[2] ?? "").trim(),
      ),
    )
    .filter((cells) => cells.some(Boolean));
  const column =
    rows[0]?.findIndex((cell) =>
      /^(?:student ?)?(?:name|first ?name|alias|nickname|student|nombre|estudiante|display ?name)$/i.test(
        cell,
      ),
    ) ?? -1;
  return rows
    .slice(column >= 0 ? 1 : 0)
    .map((cells) => (cells[Math.max(0, column)] ?? "").replace(/\s+/g, " "));
}
export function checkNames(names, existing) {
  const seen = new Set(existing.map((name) => name.toLowerCase()));
  return names.filter(Boolean).map((name) => {
    const key = name.toLowerCase();
    const state = !validName(name) ? "invalid-alias" : seen.has(key) ? "duplicate-name" : "";
    seen.add(key);
    return { name, state };
  });
}
function previewHtml() {
  const good = s.preview.filter((r) => !r.state).length;
  return `<div class="ac-preview"><h3 id="preview-title" tabindex="-1">${t("Check before adding", "Revise antes de agregar")}</h3><p>${t(`${good} ready. ${s.preview.length - good} will be skipped.`, `${good} listos. ${s.preview.length - good} se omitirán.`)}</p>
    <ul class="ac-rows">${s.preview.map((r) => `<li class="ac-row"><strong>${esc(r.name)}</strong><span class="ac-meta">${r.state ? message(r.state) : t("Ready", "Listo")}</span></li>`).join("")}</ul>
    <button type="button" class="btn" data-act="addNames"${good ? "" : " disabled"}>${t(`Add ${good} and make cards`, `Agregar ${good} y crear tarjetas`)}</button></div>`;
}
/** A spreadsheet runs a cell that starts with = + - or @, so those get a leading quote. */
const cell = (value) =>
  `"${String(value ?? "")
    .replace(/^[=+\-@\t]/, "'$&")
    .replaceAll('"', '""')}"`;

/* ---------- one student ---------- */
export function profileView() {
  const { learner, evidence, assignments, submissions } = s.open;
  const row = s.detail.students.find((p) => p.id === learner.id) ?? {};
  const own = row.canReset;
  const skills = ["listening", "speaking", "reading", "writing"].map((d) => {
    const rows = evidence.filter((e) => e.domain === d);
    const scored = rows.filter((e) => e.total);
    return {
      d,
      started: rows.length,
      finished: rows.filter((e) => e.completedAt).length,
      right: scored.reduce((n, e) => n + e.correct, 0),
      of: scored.reduce((n, e) => n + e.total, 0),
    };
  });
  const least = (evidence.length ? [...skills] : []).sort((a, b) => a.finished - b.finished)[0];
  const steps = [
    ...submissions
      .filter((x) => x.status === "submitted")
      .slice(0, 1)
      .map((x) => `${t("Read", "Leer")}: ${x.title}`),
    ...(least
      ? [
          t(
            `Fewest finished activities are in ${DOMAIN[least.d]().toLowerCase()}. Assign one, or ask about it.`,
            `Tiene menos actividades terminadas en ${DOMAIN[least.d]().toLowerCase()}. Asigne una o pregúntele.`,
          ),
        ]
      : [
          t(
            "Nothing recorded yet. Help them sign in and start one activity.",
            "Aún no hay registros. Ayúdele a entrar y empezar una actividad.",
          ),
        ]),
  ];
  const others = s.home.classes.filter((c) => c.isOwner && !c.archivedAt && c.id !== s.classId);
  return `<p><button type="button" class="ac-link" data-tab="students">${t("Back to students", "Volver a estudiantes")}</button></p><h2 id="view-title" tabindex="-1">${esc(learner.alias)}</h2>
  <section><h3>${t("What the records show", "Lo que muestran los registros")}</h3><table class="ac-table"><thead><tr><th scope="col">${t("Skill", "Destreza")}</th><th scope="col">${t("Started", "Empezadas")}</th><th scope="col">${t("Finished", "Terminadas")}</th><th scope="col">${t("Right answers", "Respuestas correctas")}</th></tr></thead><tbody>${skills.map((x) => `<tr><th scope="row">${DOMAIN[x.d]()}</th><td data-label="${t("Started", "Empezadas")}">${x.started}</td><td data-label="${t("Finished", "Terminadas")}">${x.finished}</td><td data-label="${t("Right answers", "Respuestas correctas")}">${x.of ? `${x.right} ${t("of", "de")} ${x.of}` : t("not scored", "sin puntaje")}</td></tr>`).join("")}</tbody></table>
    <p class="muted">${t("Counted from saved work since this student joined your class. Not a WIDA score and not a level.", "Contado a partir del trabajo guardado desde que se unió a su clase. No es un puntaje WIDA ni un nivel.")}</p></section>
  <section class="ac-note"><h3>${t("Ideas for next steps", "Ideas para los próximos pasos")}</h3><ul>${steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="muted">${t("Suggestions from the counts above. You decide.", "Sugerencias a partir de los datos de arriba. Usted decide.")}</p></section>
  <section><h3>${t("Assignments", "Actividades")}</h3>${assignments.length ? `<p>${assignments.filter((a) => a.submissionId || a.completedAt).length} ${t("of", "de")} ${assignments.length} ${t("done", "hechas")}</p>` : `<p>${t("None yet.", "Ninguna todavía.")}</p>`}
    ${submissions.length ? `<ul class="ac-rows">${submissions.map((x) => `<li class="ac-row"><div><strong>${esc(x.title)}</strong><span class="ac-meta">${t("version", "versión")} ${x.attempt} · ${when(x.submittedAt)} · ${STATUS[x.status]()}</span></div><button type="button" class="btn small secondary" data-act="openWork" data-id="${esc(x.id)}" aria-label="${esc(`${t("Open", "Abrir")}: ${x.title}, ${x.attempt}`)}">${t("Open", "Abrir")}</button></li>`).join("")}</ul>` : ""}</section>
  <section><h3>${t("Activity history", "Historial de actividades")}</h3>${
    evidence.length
      ? `<ul class="ac-rows">${evidence
          .slice(0, 40)
          .map(
            (e) =>
              `<li class="ac-row"><div><strong>${esc(s.names?.get(e.activityId) ?? e.title)}</strong><span class="ac-meta">${[DOMAIN[e.domain]?.(), e.completedAt ? t("finished", "terminada") : t("started", "empezada"), e.total ? `${e.correct} ${t("of", "de")} ${e.total}` : "", `${e.attempts} ${e.attempts === 1 ? t("try", "intento") : t("tries", "intentos")}`, day(e.updatedAt)].filter(Boolean).join(" · ")}</span></div></li>`,
          )
          .join("")}</ul>`
      : `<p>${t("No saved activities yet.", "Todavía no hay actividades guardadas.")}</p>`
  }</section>
  <section class="ac-panel"><h3>${t("Account", "Cuenta")}</h3>${confirmHtml("account")}${
    own
      ? `<div class="ac-actions"><button type="button" class="btn small" data-act="resetOne" data-id="${esc(learner.id)}">${t("New PIN and card", "PIN y tarjeta nuevos")}</button>
      <button type="button" class="btn small secondary" data-act="${row.status === "archived" ? "unarchive" : "archiveOne"}" data-id="${esc(learner.id)}">${row.status === "archived" ? t("Turn account back on", "Reactivar la cuenta") : t("Archive account", "Archivar cuenta")}</button>
      <button type="button" class="btn small secondary" data-act="exportOne" data-id="${esc(learner.id)}">${t("Download record", "Descargar registro")}</button>
      <button type="button" class="btn small secondary" data-act="removeOne" data-id="${esc(learner.id)}">${t("Delete account", "Eliminar cuenta")}</button></div>
      ${others.length ? `<form data-form="move" class="ac-form"><label class="ac-field"><span>${t("Move to another class", "Pasar a otra clase")}</span><select name="toClassroomId">${others.map((c) => `<option value="${esc(c.id)}">${esc(className(c))}</option>`).join("")}</select></label><button class="btn small secondary" type="submit">${t("Move", "Pasar")}</button></form>` : ""}`
      : `<p>${t("This account belongs to another class or a family. You can take it off your list.", "Esta cuenta es de otra clase o de una familia. Puede quitarla de su lista.")}</p><button type="button" class="btn small secondary" data-act="removeOne" data-id="${esc(learner.id)}">${t("Take off my list", "Quitar de mi lista")}</button>`
  }</section>
  ${
    s.features.family && !s.detail.madeUp
      ? `<section class="ac-panel"><h3>${t("Family access", "Acceso de la familia")}</h3><p>${t("The login card already lets a family see saved work at home. To give a guardian their own sign-in, type the Google email they use. We do not keep the address.", "La tarjeta ya permite a la familia ver el trabajo en casa. Para dar a un tutor su propio acceso, escriba el correo de Google que usa. No guardamos la dirección.")}</p>
    ${s.guardians?.length ? `<ul class="ac-rows">${s.guardians.map((g, i) => `<li class="ac-row"><strong>${t("Guardian", "Tutor")} ${i + 1}</strong><button type="button" class="btn small secondary" data-act="guardianRemove" data-id="${esc(g.id)}">${t("Remove access", "Quitar acceso")}</button></li>`).join("")}</ul>` : ""}
    ${s.invite ? `<div class="ac-note"><p>${t("Give them this code and the address", "Dé este código y la dirección")} ${esc(location.host)}/connect/family/</p><p class="ac-code ac-wrap">${esc(s.invite.code)}</p><p>${t("It works once, until", "Sirve una vez, hasta")} ${day(s.invite.expiresAt)}.</p></div>` : ""}
    <form data-form="guardian" class="ac-form">${field(t("Guardian’s Google email", "Correo de Google del tutor"), "email", { type: "email", attrs: 'required maxlength="254" autocomplete="off"' })}<button class="btn small secondary" type="submit">${t("Make an invitation", "Crear una invitación")}</button></form></section>`
      : ""
  }`;
}
export const STATUS = {
  submitted: () => t("to read", "por leer"),
  revise: () => t("sent back", "devuelto"),
  reviewed: () => t("read", "leído"),
};

async function openProfile(id) {
  const query = new URLSearchParams({ classroomId: s.classId, learnerId: id });
  const [profile, family] = await Promise.all([
    api(`teach/student?${query}`),
    s.features.family ? api(`teach/guardians?${query}`) : { ok: true, guardians: [] },
  ]);
  if (!profile.ok) return problem(profile.error);
  s.names ??= new Map(
    (
      await fetch("/shared/accounts/activities.json")
        .then((r) => r.json())
        .catch(() => ({ items: [] }))
    ).items,
  );
  await go("profile", { open: profile, guardians: family.guardians ?? [], invite: null });
}
const redraw = () => {
  document.querySelector("[data-rows]").innerHTML = rowsHtml();
};
const student = (action, learnerId, words, extra = {}) =>
  change("teach/student", { learnerId, action, ...extra }, words, { home: true });

export const actions = {
  profile: (d) => openProfile(d.id),
  search: (_, input) => {
    s.filter.q = input.value;
    redraw();
  },
  state: (_, input) => {
    s.filter.state = input.value;
    redraw();
  },
  group: (_, input) => {
    s.filter.group = input.value;
    redraw();
  },
  pick: (_, input) => {
    s.picked[input.checked ? "add" : "delete"](input.value);
    document.querySelector("[data-picked]").textContent = pickedText(s.picked.size);
    document.querySelector("[data-needs-pick]").disabled = !s.picked.size;
  },
  pickAll: () => {
    for (const p of shown()) s.picked.add(p.id);
    draw("[data-needs-pick]");
  },
  reset: () =>
    ask(
      "reset",
      t(
        "Make new PINs? The old PINs stop working and these students are signed out everywhere.",
        "¿Crear PIN nuevos? Los anteriores dejan de funcionar y se cierra la sesión de estos estudiantes en todas partes.",
      ),
      () => {
        const learnerIds = [...s.picked];
        s.picked = new Set();
        return change(
          "teach/reset",
          { learnerIds },
          t(
            "New cards are ready. Print them now.",
            "Las tarjetas nuevas están listas. Imprímalas ahora.",
          ),
        );
      },
      t("Make new PINs", "Crear PIN nuevos"),
    ),
  resetOne: (d) =>
    change(
      "teach/reset",
      { learnerIds: [d.id] },
      t("New card is ready.", "La tarjeta nueva está lista."),
    ),
  archiveOne: (d) =>
    student(
      "archive",
      d.id,
      t("Archived. The student cannot sign in.", "Archivado. El estudiante no puede entrar."),
    ),
  unarchive: (d) =>
    student("restore", d.id, t("The account is on again.", "La cuenta está activa de nuevo.")),
  removeOne: (d) =>
    ask(
      "account",
      s.detail.students.find((p) => p.id === d.id)?.canReset
        ? t(
            "Delete this account and all of its work? This cannot be undone.",
            "¿Eliminar esta cuenta y todo su trabajo? No se puede deshacer.",
          )
        : t("Take this student off your list?", "¿Quitar a este estudiante de su lista?"),
      async () => {
        const result = await api("teach/student", {
          classroomId: s.classId,
          learnerId: d.id,
          action: "remove",
        });
        if (!result.ok) return problem(result.error);
        s.picked?.delete(d.id);
        await go("students");
        say(t("Done.", "Listo."));
      },
      t("Yes", "Sí"),
    ),
  exportOne: async (d) => {
    const result = await api(
      `teach/export?${new URLSearchParams({ classroomId: s.classId, learnerId: d.id })}`,
    );
    if (!result.ok) return problem(result.error);
    download("student-record.json", JSON.stringify(result, null, 2));
  },
  exportRoster: () => {
    const head = [
      "Student",
      "Login name",
      "Status",
      "Last here",
      "Turned in",
      "Assigned",
      "Finished",
    ];
    const rows = shown().map((p) => [
      p.alias,
      p.loginId,
      p.status,
      p.lastActiveAt ? new Date(p.lastActiveAt).toISOString().slice(0, 10) : "",
      p.turnedIn,
      p.assigned,
      p.finished,
    ]);
    download(
      "class-list.csv",
      `﻿${[head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}`,
      "text/csv",
    );
  },
  csv: async (_, input) => {
    const file = input.files[0];
    if (!file || file.size > 200_000) return problem("invalid-alias");
    s.draftNames = readNames(await file.text()).join("\n");
    document.querySelector('[data-form="names"] textarea').value = s.draftNames;
    say(t("File read. Check the list next.", "Archivo leído. Ahora revise la lista."));
  },
  addNames: async (_, button) => {
    button.disabled = true;
    const names = s.preview.filter((r) => !r.state).map((r) => r.name);
    s.preview = null;
    for (let i = 0; i < names.length; i += PART)
      if (
        !(await change(
          "teach/students",
          { names: names.slice(i, i + PART) },
          t(
            "Students added. Print the cards now.",
            "Estudiantes agregados. Imprima las tarjetas ahora.",
          ),
        ))
      ) {
        // Keep the names that were not added, so nobody is left out without notice.
        s.draftNames = names.slice(i).join("\n");
        draw();
        return problem("class-full");
      }
    s.draftNames = "";
  },
  groupRemove: (d) =>
    change("teach/group", { groupId: d.id, remove: true }, t("Group deleted.", "Grupo eliminado.")),
  guardianRemove: async (d) => {
    const learnerId = s.open.learner.id;
    const result = await api("teach/guardian-remove", {
      classroomId: s.classId,
      learnerId,
      familyId: d.id,
    });
    if (!result.ok) return problem(result.error);
    await openProfile(learnerId);
    say(t("Access removed.", "Acceso eliminado."));
  },
};
export const forms = {
  madeUp: (body) =>
    change(
      "teach/students",
      { count: Number(body.count) },
      t("Made-up students added.", "Estudiantes ficticios agregados."),
    ),
  names: (body) => {
    s.draftNames = body.names;
    s.preview = checkNames(
      readNames(body.names),
      s.detail.students.map((p) => p.alias),
    );
    if (!s.preview.length) {
      s.preview = null;
      return problem("invalid-alias");
    }
    draw("#preview-title");
  },
  group: (body) =>
    change(
      "teach/group",
      { name: body.name, learnerIds: [...s.picked] },
      t("Group saved.", "Grupo guardado."),
    ),
  move: async (body) => {
    const result = await api("teach/student", {
      classroomId: s.classId,
      learnerId: s.open.learner.id,
      action: "transfer",
      ...body,
    });
    if (!result.ok) return problem(result.error);
    await go("students");
    say(t("Moved.", "Traslado hecho."));
  },
  guardian: async (body) => {
    const result = await api("teach/guardian", {
      classroomId: s.classId,
      learnerId: s.open.learner.id,
      email: body.email,
    });
    if (!result.ok) return problem(result.error);
    s.invite = result;
    draw();
    say(t("Invitation ready.", "Invitación lista."));
  },
};

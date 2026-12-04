// Dialog panels for the teacher-tools dock (assets/tt-kit/panels.js): class list, backup and restore, jump to a tool.
import { TEACHER_TOOLS, toolHref } from "/access-teacher/tools-catalog.js";
import { downloadBackup, inspectBackup, restoreBackup } from "./backup.js";
import {
  activeClass,
  addClass,
  parseRosterText,
  readRoster,
  removeClass,
  setActive,
  studentsToText,
  updateClass,
} from "./roster.js";

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** Each panel is { id, label, render(host, ctx) } where ctx = { toast, close }. */
export const rosterPanel = {
  id: "class",
  label: "My class",
  render(host, ctx) {
    const draw = () => {
      const r = readRoster();
      const cls = activeClass(r);
      host.innerHTML = `
        <p class="tt-note">Type your class list once and every tool on this page can use it. It stays in this browser; nothing is uploaded.</p>
        <div class="tt-row">
          <label class="tt-label" style="flex:1 1 12rem">Class
            <select class="tt-field" data-act="pick">${r.classes
              .map(
                (c) =>
                  `<option value="${esc(c.id)}"${c.id === r.activeId ? " selected" : ""}>${esc(c.name)} (${c.students.length})</option>`,
              )
              .join(
                "",
              )}${r.classes.length ? "" : "<option value=''>No class yet</option>"}</select></label>
        </div>
        <form class="tt-row" data-act="create">
          <label class="tt-label" style="flex:1 1 12rem">${cls ? "Add another class" : "Name your first class"}
            <input class="tt-field" name="name" maxlength="60" placeholder="Period 3 ESOL" autocomplete="off" /></label>
          <button type="submit" class="tt-btn${cls ? "" : " is-primary"}" style="align-self:end">Create class</button>
        </form>
        ${
          cls
            ? `<label class="tt-label">Class name<input class="tt-field" data-act="rename" value="${esc(cls.name)}" maxlength="60" /></label>
        <label class="tt-label">Students
          <small>One per line. Optional columns after the name, separated by a comma or tab: WIDA level (1-6), home language, note.</small>
          <textarea class="tt-field" data-act="students" rows="9" placeholder="Maria Lopez, 2, Spanish&#10;Ahmed Hassan, 3, Arabic">${esc(studentsToText(cls.students))}</textarea></label>
        <div class="tt-row"><button type="button" class="tt-btn is-primary" data-act="save">Save class list</button>
          <button type="button" class="tt-btn is-danger" data-act="delete">Delete this class</button></div>`
            : `<p class="tt-note">After you create it, paste your student names here. Add a WIDA level or home language if you want tools to use them.</p>`
        }`;
    };
    host.onclick = (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      const cls = activeClass();
      if (act === "save" && cls) {
        const students = parseRosterText(host.querySelector("[data-act=students]").value);
        const name = host.querySelector("[data-act=rename]").value.trim() || cls.name;
        updateClass(cls.id, { name, students });
        ctx.toast(`Saved ${students.length} student${students.length === 1 ? "" : "s"}.`);
        draw();
      } else if (
        act === "delete" &&
        cls &&
        confirm(`Delete "${cls.name}" and its student list from this browser?`)
      ) {
        removeClass(cls.id);
        draw();
      }
    };
    host.onchange = (e) => {
      if (e.target.dataset.act === "pick") {
        setActive(e.target.value);
        draw();
      }
    };
    host.onsubmit = (e) => {
      e.preventDefault();
      if (e.target.dataset.act !== "create") return;
      addClass(e.target.elements.name.value.trim() || "My class", []);
      draw();
      host.querySelector("[data-act=students]")?.focus();
    };
    draw();
  },
};

export const backupPanel = {
  id: "backup",
  label: "Back up & restore",
  render(host, ctx) {
    host.innerHTML = `
      <p class="tt-note">Your tools keep their work in this browser, and each website has its own storage. Save a backup file to move your work to another device or website, or to keep a copy. Passwords and teacher keys are never included.</p>
      <div class="tt-row"><button type="button" class="tt-btn is-primary" data-act="export">Download backup</button></div>
      <label class="tt-label">Restore from a backup file
        <input class="tt-field" type="file" accept="application/json,.json" data-act="file" /></label>
      <div class="tt-row" role="group" aria-label="When a saved item already exists">
        <label><input type="radio" name="tt-mode" value="replace" checked /> Replace what is here</label>
        <label><input type="radio" name="tt-mode" value="keep" /> Keep what is here, add the rest</label>
      </div>
      <p class="tt-note" data-act="result" role="status"></p>`;
    const result = host.querySelector("[data-act=result]");
    host.onclick = (e) => {
      if (e.target.closest("[data-act=export]"))
        ctx.toast(`Saved ${downloadBackup()} items to a file.`);
    };
    host.onchange = async (e) => {
      if (e.target.dataset.act !== "file" || !e.target.files[0]) return;
      try {
        const obj = JSON.parse(await e.target.files[0].text());
        const info = inspectBackup(obj);
        if (!info.ok) {
          result.textContent = info.error;
          return;
        }
        const mode = host.querySelector("[name=tt-mode]:checked").value;
        const done = restoreBackup(obj, mode);
        result.textContent = done.ok
          ? `Restored ${done.written} of ${info.keys.length} items. Reload any open tool to see them.`
          : done.error;
        if (done.ok) dispatchEvent(new CustomEvent("ttkit:roster"));
      } catch {
        result.textContent = "That file could not be read as a backup.";
      }
    };
  },
};

export const jumpPanel = {
  id: "jump",
  label: "Go to a tool",
  render(host) {
    host.innerHTML = `<label class="tt-label">Find a tool<input class="tt-field" type="search" data-act="q" placeholder="groups, plan, log, family…" autocomplete="off" /></label>
      <ul class="tt-jump-list" data-act="list"></ul>`;
    const list = host.querySelector("[data-act=list]");
    const draw = (q = "") => {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = TEACHER_TOOLS.filter((t) =>
        words.every((w) => `${t.title} ${t.blurb} ${t.keywords}`.toLowerCase().includes(w)),
      );
      list.innerHTML = shown.length
        ? shown
            .map(
              (t) =>
                `<li><a href="${esc(toolHref(t))}"><strong>${esc(t.title)}</strong><small>${esc(t.blurb)}</small></a></li>`,
            )
            .join("")
        : `<li class="tt-empty">No tool matches.</li>`;
    };
    host.oninput = (e) => e.target.dataset.act === "q" && draw(e.target.value);
    draw();
    queueMicrotask(() => host.querySelector("[data-act=q]")?.focus());
  },
};

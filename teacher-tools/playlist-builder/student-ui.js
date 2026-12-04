// Student view: opened from a #p= link. Check-offs are kept in this browser only.
import { $, chipLine, h } from "./dom.js";
import {
  BANDS,
  encodePlaylist,
  GRADE_LABEL,
  levelHint,
  resolveHref,
  timeText,
} from "./playlist-core.js";
import { PROGRESS_PREFIX, readJson, writeJson } from "./store.js";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function startStudent(payload, byId) {
  const host = location.hostname;
  document.body.classList.add("student");
  $("builderRoot").hidden = true;
  $("studentRoot").hidden = false;

  const list = payload.items.map((id) => byId.get(id)).filter(Boolean);
  const missing = payload.items.length - list.length;
  const band = BANDS.find((b) => b.id === payload.g);

  document.title = `${payload.title || "Your playlist"} · Neft Teacher`;
  $("topTitle").textContent = payload.title || "Your playlist";
  const rule = payload.mode === "choice" ? `Choose any ${payload.pick}.` : "Do these in order.";
  $("topSub").textContent = [
    payload.date,
    list.length ? timeText(list) : "",
    rule,
    "Tap Open to start. Check each one off when you finish.",
  ]
    .filter(Boolean)
    .join(" · ");
  if (payload.note) Object.assign($("studentNote"), { hidden: false, textContent: payload.note });
  if (band) {
    Object.assign($("studentLevel"), {
      hidden: false,
      textContent: `This link is set for ${band.label}. Each practice set tells you where to start.`,
    });
  }

  const ol = $("studentList");
  if (!list.length) {
    ol.replaceChildren(
      h(
        "li",
        { class: "tt-empty" },
        "None of the activities in this link are available any more. Ask your teacher for a new link.",
      ),
    );
    $("progressFill").style.width = "0%";
    $("progressLabel").textContent = "0 of 0 done";
    $("resetProgressBtn").hidden = true;
    return;
  }

  const key = PROGRESS_PREFIX + encodePlaylist({ t: payload.title, i: payload.items }).slice(0, 64);
  let done = readJson(key, {});
  const target = payload.mode === "choice" ? Math.min(payload.pick, list.length) : list.length;

  function progress() {
    const count = list.filter((it) => done[it.id]).length;
    const shown = Math.min(count, target);
    const pct = Math.round((shown / target) * 100);
    const label =
      payload.mode === "choice"
        ? `${shown} of ${target} chosen done`
        : `${shown} of ${target} done`;
    $("progressFill").style.width = `${pct}%`;
    $("progressLabel").textContent = count >= target ? `${label}. Nice work.` : label;
    const bar = $("progressBar");
    bar.setAttribute("aria-valuenow", String(pct));
    bar.setAttribute("aria-valuetext", label);
  }

  ol.replaceChildren(
    ...list.map((it, i) => {
      const hint = levelHint(it, payload.g);
      const li = h("li", { class: `pb-scard${done[it.id] ? " done" : ""}` });
      const check = h("button", {
        class: "tt-btn pb-check",
        type: "button",
        "aria-pressed": String(!!done[it.id]),
        text: done[it.id] ? "✓ Done" : "Mark done",
        "aria-label": `Mark ${it.title} done`,
        onclick: () => {
          done[it.id] = !done[it.id];
          li.classList.toggle("done", !!done[it.id]);
          check.setAttribute("aria-pressed", String(!!done[it.id]));
          check.textContent = done[it.id] ? "✓ Done" : "Mark done";
          if (!writeJson(key, done)) $("progressLabel").dataset.unsaved = "1";
          progress();
        },
      });
      li.append(
        h("span", { class: "pb-num", text: String(i + 1), "aria-hidden": "true" }),
        h("div", { class: "pb-main" }, [
          h("h2", { class: "pb-stitle", text: it.title }),
          chipLine(
            it.skill ? cap(it.skill) : it.kind,
            GRADE_LABEL[it.grade] || it.gradeLevel,
            it.minutes && `${it.minutes} min`,
          ),
          hint && h("p", { class: "pb-hint", text: hint }),
        ]),
        h("div", { class: "pb-sact tt-noprint" }, [
          h("a", {
            class: "tt-btn is-primary",
            href: resolveHref(it, host),
            target: "_blank",
            rel: "noopener",
            text: "Open",
            "aria-label": `Open ${it.title} in a new tab`,
          }),
          check,
        ]),
      );
      return li;
    }),
  );
  if (missing) {
    ol.append(
      h("li", {
        class: "tt-note",
        text: `${missing} activit${missing === 1 ? "y" : "ies"} in this link ${missing === 1 ? "is" : "are"} no longer available.`,
      }),
    );
  }

  $("resetProgressBtn").addEventListener("click", () => {
    if (!confirm("Clear your check-offs for this playlist?")) return;
    done = {};
    writeJson(key, done);
    for (const li of ol.querySelectorAll(".pb-scard")) li.classList.remove("done");
    for (const b of ol.querySelectorAll(".pb-check")) {
      b.textContent = "Mark done";
      b.setAttribute("aria-pressed", "false");
    }
    progress();
  });
  $("printBtn").addEventListener("click", () => window.print());
  progress();
}

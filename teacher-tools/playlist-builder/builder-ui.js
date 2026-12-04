// Teacher side of the Playlist Builder: catalog filters, playlist, sharing, saved playlists, roster note, choice board.
import { activeClass, onRoster } from "/assets/tt-kit/roster.js";
import { $, chipLine, copyText, download, h, toast } from "./dom.js";
import { renderBoard } from "./print-board.js";
import {
  assignmentNote,
  duplicateInLibrary,
  emptyDraft,
  encodePlaylist,
  facetValues,
  filterCatalog,
  GRADE_LABEL,
  GRADES,
  groupStudents,
  hasFilters,
  moveItem,
  normalizeDraft,
  payloadOf,
  playlistToCsv,
  playlistToText,
  removeFromLibrary,
  resolveHref,
  saveToLibrary,
  SKILLS,
  STARTER,
  TIME_BUCKETS,
  timeText,
} from "./playlist-core.js";
import { DRAFT_KEY, readJson, readSaved, writeJson, writeSaved } from "./store.js";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function startBuilder(catalog) {
  const items = catalog.items;
  const byId = new Map(items.map((i) => [i.id, i]));
  const host = location.hostname;
  const filters = { query: "", skills: [], grades: [], time: "", topic: "", use: "" };
  const loaded = normalizeDraft(readJson(DRAFT_KEY, {}), (id) => byId.has(id));
  const dropped = loaded.dropped;
  let draft = loaded.draft;
  let saved = readSaved();
  let students = [];
  let storageOk = true;

  const chosen = () => draft.items.map((id) => byId.get(id)).filter(Boolean);
  const linkFor = (band = "") =>
    `${location.href.split("#")[0]}#p=${encodePlaylist(payloadOf(draft, band))}`;

  // ---- persistence ----
  function persist() {
    storageOk = writeJson(DRAFT_KEY, { ...draft });
    if (draft.id && saved.lists.some((l) => l.id === draft.id)) {
      const res = saveToLibrary(saved, draft);
      if (res) {
        saved = res.library;
        storageOk = writeSaved(saved) && storageOk;
      }
    }
    $("draftStatus").textContent = !storageOk
      ? "This browser is blocking storage, so nothing is saved. Copy the link to keep your playlist."
      : draft.id
        ? "Saved in My playlists. Changes save automatically."
        : "Your work is kept in this browser. Press Save to add it to My playlists.";
  }

  function changed() {
    persist();
    renderPlaylist();
    renderCatalog();
    renderSaved();
  }

  // ---- filters ----
  function buildFilters() {
    const box = $("filters");
    const group = (label, key, values, text) =>
      h("div", { class: "tt-row", role: "group", "aria-label": label }, [
        h("span", { class: "pb-flabel", text: label }),
        values.map((v) =>
          h("button", {
            class: "tt-chip",
            type: "button",
            "aria-pressed": "false",
            "data-key": key,
            "data-val": v,
            text: text(v),
            onclick: (e) => {
              const list = filters[key];
              const i = list.indexOf(v);
              if (i < 0) list.push(v);
              else list.splice(i, 1);
              e.currentTarget.setAttribute("aria-pressed", String(i < 0));
              renderCatalog();
            },
          }),
        ),
      ]);
    const select = (label, key, options) =>
      h("label", { class: "tt-label pb-select" }, label, [
        h(
          "select",
          {
            class: "tt-field",
            onchange: (e) => ((filters[key] = e.target.value), renderCatalog()),
            "data-key": key,
          },
          h("option", { value: "", text: "Any" }),
          options.map(([v, t]) => h("option", { value: v, text: t })),
        ),
      ]);
    box.append(
      group("Skill", "skills", SKILLS, cap),
      group("Grades", "grades", GRADES, (g) => GRADE_LABEL[g]),
      h("div", { class: "pb-selects" }, [
        select(
          "Time",
          "time",
          TIME_BUCKETS.map((b) => [b.id, b.label]),
        ),
        select(
          "Topic",
          "topic",
          facetValues(items, "topic").map((v) => [v, v]),
        ),
        select(
          "Language use",
          "use",
          facetValues(items, "use").map((v) => [v, v]),
        ),
        h("button", {
          class: "tt-btn is-quiet",
          id: "clearFilters",
          type: "button",
          text: "Clear filters",
          onclick: resetFilters,
        }),
      ]),
    );
  }

  function resetFilters() {
    Object.assign(filters, { query: "", skills: [], grades: [], time: "", topic: "", use: "" });
    $("search").value = "";
    $("filters")
      .querySelectorAll("[aria-pressed]")
      .forEach((b) => b.setAttribute("aria-pressed", "false"));
    $("filters")
      .querySelectorAll("select")
      .forEach((s) => (s.value = ""));
    renderCatalog();
    $("search").focus();
  }

  // ---- catalog ----
  function itemMeta(it) {
    return chipLine(
      it.skill ? cap(it.skill) : it.kind,
      GRADE_LABEL[it.grade] || it.gradeLevel,
      it.minutes ? `${it.minutes} min` : "",
      it.topic,
      it.use,
    );
  }

  function renderCatalog() {
    const results = filterCatalog(items, filters);
    const inList = new Set(draft.items);
    $("clearFilters").hidden = !hasFilters(filters);
    $("catalogStatus").textContent =
      `${plural(results.length, "activity", "activities")} shown of ${items.length}.`;
    const list = $("catalogList");
    list.replaceChildren(
      ...(results.length
        ? results.map((it) => {
            const on = inList.has(it.id);
            return h("li", { class: `pb-row${on ? " is-added" : ""}` }, [
              h("div", { class: "pb-main" }, [
                h("strong", { text: it.title }),
                itemMeta(it),
                it.summary && h("p", { class: "pb-sum", text: it.summary }),
                h("a", {
                  class: "pb-open",
                  href: resolveHref(it, host),
                  target: "_blank",
                  rel: "noopener",
                  text: "Open to look ↗",
                  "aria-label": `Open ${it.title} in a new tab`,
                }),
                it.site === "edu" &&
                  host.endsWith("thelanguagepage.com") &&
                  h("span", { class: "tt-note", text: " Opens on eduwonderlab.com." }),
              ]),
              h("button", {
                class: `tt-btn${on ? "" : " is-primary"}`,
                type: "button",
                text: on ? "Remove" : "Add",
                "aria-label": `${on ? "Remove" : "Add"} ${it.title}`,
                onclick: () => (
                  (draft.items = on
                    ? draft.items.filter((x) => x !== it.id)
                    : [...draft.items, it.id]),
                  changed()
                ),
              }),
            ]);
          })
        : [
            h(
              "li",
              { class: "tt-empty" },
              "Nothing matches. ",
              h("button", {
                class: "tt-btn",
                type: "button",
                text: "Clear filters",
                onclick: resetFilters,
              }),
            ),
          ]),
    );
  }

  // ---- playlist ----
  function renderPlaylist(focus) {
    const list = chosen();
    const ul = $("playlistItems");
    $("startCard").hidden = list.length > 0;
    $("playlistEmpty").hidden = list.length > 0;
    $("shareBox").hidden = $("assignBox").hidden = !list.length;
    $("clearBtn").hidden = !list.length;
    $("plSummary").textContent = list.length
      ? `${plural(list.length, "activity", "activities")}, ${timeText(list)}`
      : "";
    ul.replaceChildren(
      ...list.map((it, i) =>
        h(
          "li",
          { class: "pb-row", tabindex: "0", "data-id": it.id, onkeydown: (e) => rowKey(e, it, i) },
          [
            h("span", { class: "pb-num", text: String(i + 1), "aria-hidden": "true" }),
            h("div", { class: "pb-main" }, [h("strong", { text: it.title }), itemMeta(it)]),
            h("div", { class: "pb-ctl" }, [
              ctl("Up", "↑", `Move ${it.title} up`, i === 0, () => move(it.id, -1)),
              ctl("Down", "↓", `Move ${it.title} down`, i === list.length - 1, () =>
                move(it.id, 1),
              ),
              ctl("Remove", "✕", `Remove ${it.title}`, false, () => remove(it.id)),
            ]),
          ],
        ),
      ),
    );
    if (focus) {
      const row = ul.querySelector(`[data-id="${focus.id}"]`);
      const btn = row?.querySelector(`[data-ctl="${focus.ctl}"]:not([disabled])`);
      (btn || row)?.focus();
    }
    updateShare();
  }

  const ctl = (name, glyph, label, disabled, fn) =>
    h("button", {
      class: "tt-btn pb-icon",
      type: "button",
      "data-ctl": name,
      text: glyph,
      "aria-label": label,
      disabled,
      onclick: fn,
    });

  function move(id, delta, ctlName = delta < 0 ? "Up" : "Down") {
    const from = draft.items.indexOf(id);
    const next = moveItem(draft.items, from, delta);
    if (next === draft.items) return;
    draft.items = next;
    persist();
    renderPlaylist({ id, ctl: ctlName });
    renderCatalog();
    $("liveStatus").textContent =
      `${byId.get(id).title} moved to position ${from + delta + 1} of ${next.length}.`;
  }

  function remove(id) {
    const i = draft.items.indexOf(id);
    const title = byId.get(id)?.title;
    draft.items = draft.items.filter((x) => x !== id);
    changed();
    $("liveStatus").textContent = `${title} removed.`;
    const nextId = draft.items[Math.min(i, draft.items.length - 1)];
    if (nextId) $("playlistItems").querySelector(`[data-id="${nextId}"]`)?.focus();
    else $("search").focus();
  }

  function rowKey(e, it, i) {
    if (e.target !== e.currentTarget) return;
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(it.id, e.key === "ArrowUp" ? -1 : 1, "");
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove(it.id);
    }
  }

  // ---- sharing ----
  function updateShare() {
    const list = chosen();
    if (!list.length) return;
    $("shareLink").value = linkFor();
    const { groups, unplaced } = groupStudents(students);
    const hasClass = students.length > 0;
    $("assignIntro").textContent = hasClass
      ? `From your class "${activeClass()?.name}". Each WIDA group gets its own link with a line about where to start.`
      : 'Add your class in "Class & tools" (bottom right) to split this note by WIDA level.';
    $("assignText").value = assignmentNote({ draft, items: list, groups, unplaced, linkFor });
  }

  async function copyWith(text, input, done) {
    toast(
      (await copyText(text, input)) ? done : "Copy failed. Select the text and copy it by hand.",
    );
  }

  // ---- saved playlists ----
  function renderSaved() {
    const ul = $("savedList");
    ul.replaceChildren(
      ...(saved.lists.length
        ? saved.lists.map((l) => {
            const n = l.draft.items.filter((id) => byId.has(id)).length;
            const current = l.id === draft.id;
            return h("li", { class: `pb-row${current ? " is-added" : ""}` }, [
              h("div", { class: "pb-main" }, [
                h("strong", { text: l.draft.title || "Untitled playlist" }),
                chipLine(
                  plural(n, "activity", "activities"),
                  l.draft.date,
                  current && "Open now",
                  l.savedAt && `saved ${new Date(l.savedAt).toLocaleDateString()}`,
                ),
              ]),
              h("div", { class: "tt-row" }, [
                h("button", {
                  class: "tt-btn",
                  type: "button",
                  text: "Open",
                  "aria-label": `Open ${l.draft.title || "untitled playlist"}`,
                  onclick: () => open(l.id),
                }),
                h("button", {
                  class: "tt-btn",
                  type: "button",
                  text: "Duplicate",
                  "aria-label": `Duplicate ${l.draft.title || "untitled playlist"}`,
                  onclick: () => duplicate(l.id),
                }),
                h("button", {
                  class: "tt-btn is-danger",
                  type: "button",
                  text: "Delete",
                  "aria-label": `Delete ${l.draft.title || "untitled playlist"}`,
                  onclick: () => del(l),
                }),
              ]),
            ]);
          })
        : [
            h("li", {
              class: "tt-empty",
              text: "Nothing saved yet. Save a playlist to reuse it next week.",
            }),
          ]),
    );
  }

  const unsaved = () => draft.items.length > 0 && !draft.id;
  const guard = (what) =>
    !unsaved() ||
    confirm(`${what} The playlist on screen is not saved under My playlists. Continue?`);

  function store(next) {
    saved = next;
    return writeSaved(saved);
  }

  function open(id) {
    const entry = saved.lists.find((l) => l.id === id);
    if (!entry || !guard("Opening another playlist replaces the one on screen.")) return;
    draft = normalizeDraft(entry.draft, (x) => byId.has(x)).draft;
    draft.id = id;
    bindFields();
    changed();
    toast(`Opened "${draft.title || "Untitled playlist"}".`);
  }

  function duplicate(id) {
    const res = duplicateInLibrary(saved, id);
    if (!res) return toast("You can keep 40 saved playlists. Delete one first.");
    store(res.library);
    renderSaved();
    toast("Copied. The copy is in your list.");
  }

  function del(entry) {
    if (!confirm(`Delete "${entry.draft.title || "Untitled playlist"}" from My playlists?`)) return;
    store(removeFromLibrary(saved, entry.id));
    if (draft.id === entry.id) draft.id = "";
    changed();
  }

  function save() {
    const res = saveToLibrary(saved, draft);
    if (!res) return toast("You can keep 40 saved playlists. Delete one first.");
    draft.id = res.id;
    toast(
      store(res.library) ? "Saved to My playlists." : "Could not save: browser storage is blocked.",
    );
    changed();
  }

  function fresh(next = emptyDraft()) {
    draft = { ...next };
    bindFields();
    changed();
  }

  // ---- form fields ----
  function bindFields() {
    $("plTitle").value = draft.title;
    $("plDate").value = draft.date;
    $("plNote").value = draft.note;
    $("plPick").value = draft.pick;
    for (const r of document.querySelectorAll('input[name="mode"]'))
      r.checked = r.value === draft.mode;
    $("plPick").disabled = draft.mode !== "choice";
  }

  function bindEvents() {
    const field = (id, key) =>
      $(id).addEventListener("input", (e) => {
        draft[key] = e.target.value;
        persist();
        updateShare();
        if (key === "title") renderSaved();
      });
    field("plTitle", "title");
    field("plDate", "date");
    field("plNote", "note");
    $("plPick").addEventListener("input", (e) => {
      draft.pick = Math.max(1, Math.min(60, Number.parseInt(e.target.value, 10) || 1));
      persist();
      updateShare();
    });
    for (const r of document.querySelectorAll('input[name="mode"]'))
      r.addEventListener("change", () => {
        draft.mode = r.value;
        $("plPick").disabled = draft.mode !== "choice";
        persist();
        updateShare();
      });
    $("search").addEventListener(
      "input",
      (e) => ((filters.query = e.target.value), renderCatalog()),
    );
    $("starterBtn").addEventListener("click", () => fresh({ ...emptyDraft(), ...STARTER }));
    $("copyBtn").addEventListener("click", () =>
      copyWith($("shareLink").value, $("shareLink"), "Student link copied."),
    );
    $("previewBtn").addEventListener("click", () =>
      window.open($("shareLink").value, "_blank", "noopener"),
    );
    $("textBtn").addEventListener("click", () =>
      copyWith(playlistToText(draft, chosen(), host), null, "Playlist copied as text."),
    );
    $("csvBtn").addEventListener("click", () =>
      download("playlist.csv", playlistToCsv(chosen(), host), "text/csv"),
    );
    $("boardBtn").addEventListener("click", printBoard);
    $("assignCopy").addEventListener("click", () =>
      copyWith($("assignText").value, $("assignText"), "Note copied."),
    );
    $("clearBtn").addEventListener("click", () => {
      if (!confirm("Remove every activity from this playlist?")) return;
      draft.items = [];
      changed();
    });
    $("saveBtn").addEventListener("click", save);
    $("newBtn").addEventListener(
      "click",
      () => guard("Starting a new playlist clears the screen.") && fresh(),
    );
    document.addEventListener("keydown", (e) => {
      const typing = /^(input|textarea|select)$/i.test(e.target.tagName);
      if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        $("search").focus();
      }
    });
  }

  function printBoard() {
    renderBoard($("boardPrint"), draft, chosen(), host, linkFor());
    document.body.classList.add("is-board");
    const done = () => {
      document.body.classList.remove("is-board");
      removeEventListener("afterprint", done);
    };
    addEventListener("afterprint", done);
    window.print();
  }

  // ---- go ----
  buildFilters();
  bindFields();
  bindEvents();
  try {
    onRoster(() => {
      students = activeClass()?.students || [];
      updateShare();
    });
  } catch {
    /* blocked storage: the note stays generic */
  }
  if (dropped) {
    const note = $("droppedNote");
    note.hidden = false;
    note.textContent = `${plural(dropped, "activity", "activities")} from your earlier playlist ${dropped === 1 ? "is" : "are"} no longer in the catalog (the Grade 6 math activities were removed) and ${dropped === 1 ? "was" : "were"} taken out.`;
  }
  renderCatalog();
  renderPlaylist();
  renderSaved();
  persist();
}

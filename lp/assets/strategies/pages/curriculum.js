// /strategies/curriculum/: bring a scope and sequence, check it, map its language, and fill the gaps. This file only
// connects the views in cur-*.js to the address and to events; the rules are in ../curriculum/.
import { lessonsOf } from "../curriculum/build-map.js";
import { makeMatcher } from "../curriculum/match.js";
import { fail, mount } from "../ui.js";
import { loadCatalog } from "../ws.js";
import { draft, draftActions, draftChange } from "./cur-draft.js";
import { map, mapActions, mapChange, mapInput } from "./cur-map.js";
import { compare, compareActions, review, reviewActions, reviewChange } from "./cur-review.js";
import { check, checkActions, checkChange, home, startActions, startChange, update } from "./cur-start.js";
import { curriculum, draftById, draw, S, say, setup, ws } from "./cur-ui.js";
import { WORKSPACE_KEY } from "../workspace-store.js";

const actions = { ...startActions, ...checkActions, ...reviewActions, ...compareActions, ...mapActions, ...draftActions };

/** The view an address asks for. An id that is not on this device goes to the list of maps. */
function viewOf(hash) {
  const [, name, rest = ""] = /^#?([a-z]*)=?([\w.:-]*)$/.exec(hash) || [];
  const [id, lessonId = ""] = rest.split(".");
  if (name === "check" && S.flow) return check;
  if (name === "compare" && S.flow?.incoming && curriculum(id)) return compare(id);
  if (name === "draft" && draftById(rest)) return draft(rest);
  if (!curriculum(id)) return home;
  if (name === "update") return update(id);
  if (name === "review") return review(id);
  if (name === "map") return map(id, lessonId);
  return home;
}

let shown = false;
function route() {
  S.view = viewOf(location.hash);
  S.confirm = "";
  if (shown) say("");
  S.open = "";
  S.replacing = "";
  if (S.job && !S.job.map) S.job.abort();
  const { id, lessonId } = S.view;
  const unit = lessonId && lessonsOf(curriculum(id)).find((x) => x.lesson.id === lessonId)?.unit;
  if (unit) S.unit = unit.id;
  // On the first load the page keeps its natural focus, except for a link to one lesson.
  const focus = unit ? `[id="map=${id}.${lessonId}"]` : S.message ? "#cur-message" : "#cur-h";
  if (shown || unit) draw(focus);
  else draw();
  shown = true;
  S.message = null; // a message belongs to the view that it opened with
}

async function loadJson(url) {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function start() {
  const root = mount("curriculum");
  if (!root) return;
  try {
    S.picked = new Set();
    setup(root);
    route();
    addEventListener("hashchange", route);
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && b.getAttribute("aria-disabled") !== "true") actions[b.dataset.act]?.(b.dataset.id);
    });
    root.addEventListener("change", (e) => {
      for (const fn of [startChange, checkChange, reviewChange, mapChange, draftChange]) fn(e.target);
    });
    root.addEventListener("input", (e) => mapInput(e.target));
    document.addEventListener("lp:lang", () => draw());
    addEventListener("storage", (e) => {
      if (e.key !== WORKSPACE_KEY) return;
      ws.reload(); // another tab saved: take its version, so this tab cannot write an old one over it
      if (S.job) return;
      S.view = viewOf(location.hash); // the map may be gone
      draw();
    });
    const [catalog, config] = await Promise.all([
      loadCatalog().catch(() => []), // the map then says that activities cannot be matched
      loadJson("/api/workspace/config"),
      import("../week-model.js").then(
        (m) => (S.week = m),
        () => null,
      ),
    ]);
    S.catalog = Array.isArray(catalog) ? catalog : catalog?.rows || [];
    S.rank = S.catalog.length ? makeMatcher(S.catalog) : null;
    S.canFetch = config?.sourceImport === true;
    if (S.view !== home || S.canFetch) draw();
  } catch (err) {
    fail(root, err);
  }
}
start();

// Activity Studio (/activity-studio, /activity-studio/new, /activity-studio/mine, /activity-studio/<id>): a teacher
// builds an interactive activity, worksheet, learning game or quick check from one shared content model.
// Choose what to make -> add what students should learn -> preview, adjust and share. Everything else is automatic.
// The screens are built by src/studio/ (plain DOM, no innerHTML) and mounted after the shell renders; the lab only
// supplies the route, the page frame, the language and the breadcrumb. Drafts live on this device and, if the teacher
// saves to a class, in that class (src/studio/drafts.js).
import { isEarlyBand } from "../bands.js";
import { crumbsHTML } from "../components.js";
import { applyHandoff, takeHandoff } from "../demand/handoff.js";
import { i18nFor, langMode } from "../i18n.js";
import { vocabSample } from "../studio/core/fixtures.js";
import { SUBJECTS } from "../studio/core/curriculum.js";
import { ID_RE, getLocal, knownClasses, listLocal, newActivityId, saveLocal, siteKey } from "../studio/drafts.js";
import { KIND_IDS, chooseScreen, contentScreen } from "../studio/editor/create.js";
import { mountEditor } from "../studio/editor/shell.js";
import { k2Callout, k2Screen } from "../studio/editor/k2-starters.js";
import { chooserScreen, customizeCallout } from "../studio/editor/source-chooser.js";
import { fetchJson, handoff } from "../studio/editor/source-banner.js";
import { h, say } from "../studio/editor/ui.js";
import { mountLibrary } from "../studio/library.js";
import { BASE, html, storage } from "../util.js";

const HOME = `${BASE}/activity-studio`;
const GOTO = { mine: `${HOME}/mine`, new: `${HOME}/new`, customize: `${HOME}/customize`, k2: `${HOME}/k2`, edit: (id) => `${HOME}/${id}` };
/** The grade an early band's Studio opens on: the starter filter and the new-activity header both start there. */
const EARLY_GRADE = { K: "K", 1: "1", "2-3": "2" };
const WELCOME_KEY = "accessPracticeLab:v1:studio-welcome";

let current = null; // { destroy }
let wizard = null; // create-flow state, kept while the teacher moves between steps

const freshWizard = (q = {}, handoff = null) => ({
  kind: KIND_IDS.includes(q.kind) ? q.kind : "",
  mode: q.unit ? "lesson" : "content",
  text: handoff?.text || "",
  handoff,
  context: {
    grade: q.grade || "",
    subject: SUBJECTS.includes(q.subject) ? q.subject : SUBJECTS.includes(handoff?.subject) ? handoff.subject : "",
    unitId: q.unit || "",
  },
  units: null,
  detail: null,
  needs: [],
});

async function aiAvailable(fetchImpl = (...a) => fetch(...a)) {
  try {
    const res = await fetchImpl("/api/studio/ai");
    return res.ok && (await res.json()).available === true;
  } catch {
    return false;
  }
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  const title = I.S("Activity Studio", "Estudio de actividades");
  const { id } = ctx.route;
  return {
    title,
    html: html`${crumbsHTML([[I.S("Lab", "Laboratorio"), `${BASE}/`], [title, id ? HOME : null], ...(id === "mine" ? [[I.S("My activities", "Mis actividades"), null]] : []), ...(id === "k2" ? [[I.S("K-2 starters", "Inicio rápido K-2"), null]] : [])])}
      <div
        class="st-root"
        id="st-root"
        data-studio="${id === "mine" || id === "customize" || id === "k2" || ID_RE.test(id) ? id : "create"}"
      >
        <p class="st-loading" role="status">${I.S("Loading…", "Cargando…")}</p>
      </div>`,
  };
}

export async function mount(rootEl, ctx) {
  const host = rootEl.querySelector("#st-root");
  if (!host) return;
  const I = i18nFor(ctx);
  const S = I.S;
  const lang = langMode(ctx.prefs);
  const { id, q = {} } = ctx.route;
  current?.destroy?.();
  current = null;
  const nav = (path) => ctx.navigate(path);
  const early = isEarlyBand(ctx.band);
  const earlyGrade = early ? EARLY_GRADE[ctx.band] || "" : "";

  if (ID_RE.test(id)) {
    const entry = getLocal(id);
    if (!entry) {
      host.replaceChildren(
        Object.assign(document.createElement("p"), {
          className: "st-empty",
          textContent: S(
            "That activity is not on this device. Open My activities to find it.",
            "Esa actividad no está en este dispositivo. Abra Mis actividades para encontrarla.",
          ),
        }),
      );
      return;
    }
    current = mountEditor(host, {
      activity: entry.activity,
      S,
      lang,
      goTo: GOTO,
      nav,
      ai: { available: aiAvailable(), edit: aiEdit },
    });
    return;
  }
  if (id === "customize") return mountCustomize(host, { S, q, nav });
  if (id === "k2") {
    host.replaceChildren(k2Screen({ S, q: { ...q, grade: q.grade || earlyGrade }, note: gradeThreeNote(S, ctx.band), onUse: (ref) => nav(`${GOTO.customize}?family=k2-starters&ref=${encodeURIComponent(ref)}`) }));
    host.querySelector("h1")?.focus();
    return;
  }
  if (id === "mine") {
    current = {
      destroy() {},
      ...mountLibrary(host, {
        S,
        goTo: GOTO,
        onNew: () => nav(GOTO.new),
        onCustomize: () => nav(GOTO.customize),
        onOpen: (aid) => nav(GOTO.edit(aid)),
        onPreview: (aid) => nav(GOTO.edit(aid)),
        onShare: (aid) => nav(GOTO.edit(aid)),
      }),
    };
    return;
  }
  if (id === "sample") {
    const sample = { ...vocabSample(), id: newActivityId(), rev: 0 };
    saveLocal(sample, null);
    nav(GOTO.edit(sample.id));
    return;
  }

  // Create flow. A lesson page can open it with ?kind=&grade=&subject=&unit= and the choices are already made.
  const sig = JSON.stringify([id, q.kind, q.unit, q.grade, q.subject, q.from, ctx.band]);
  // From the Language Demand Analyzer (?from=demand): the task, its word help and frames arrive once, ready to build.
  if (!wizard || wizard.sig !== sig) wizard = { ...freshWizard({ ...q, grade: q.grade || earlyGrade }, q.from === "demand" ? takeHandoff() : null), sig };
  wizard.ai = (await aiAvailable()) ? aiCall : null;
  const available = Boolean(wizard.ai);

  const redraw = () => {
    const pickKind = (k) => (
      (wizard.kind = k),
      (wizard.needs = []),
      redraw(),
      host.querySelector("h1")?.focus()
    );
    const chooser = () =>
      chooseScreen({
        S,
        onPick: pickKind,
        onSample: () => nav(`${HOME}/sample`),
        // describe it / my own material / recipes: each hands back a valid activity (see editor/create.js startOptions)
        onBuilt: onCreate,
        onOpenMine: () => nav(GOTO.mine),
        onPickLesson: () => ((wizard.kind = "interactive"), (wizard.mode = "lesson"), (wizard.needs = []), redraw(), host.querySelector("h1")?.focus()),
        context: { ...(wizard.context.grade ? { grade: wizard.context.grade } : {}), ...(wizard.context.subject ? { subject: wizard.context.subject } : {}) },
        drafts: listLocal().slice(0, 30),
        welcome: storage.get(WELCOME_KEY) !== "1",
        onDismissWelcome: () => (storage.set(WELCOME_KEY, "1"), redraw()),
        early,
      });
    if (wizard.kind) {
      host.replaceChildren(
        contentScreen({
          S,
          state: wizard,
          redraw,
          aiAvailable: available,
          onBack: () => ((wizard.kind = ""), (wizard.needs = []), redraw()),
          onCreate,
        }),
      );
      return;
    }
    // Early grades: the K-2 starters ARE the home page (grade already chosen from the band), then "build your own".
    if (early) {
      host.replaceChildren(
        k2Screen({
          S,
          q: { grade: earlyGrade, topic: q.topic },
          note: gradeThreeNote(S, ctx.band),
          onUse: (ref) => nav(`${GOTO.customize}?family=k2-starters&ref=${encodeURIComponent(ref)}`),
        }),
        chooser(),
        customizeCallout({ S, onGo: () => nav(GOTO.customize) }),
      );
      return;
    }
    host.replaceChildren(chooser());
    // K-2 starters lead the home page so a teacher of young children finds them first; customizing follows the kinds.
    host.prepend(k2Callout({ S, onGo: () => nav(GOTO.k2) }));
    host.append(customizeCallout({ S, onGo: () => nav(GOTO.customize) }));
  };
  function onCreate(res) {
    const activity = {
      ...applyHandoff(res.activity, wizard?.handoff),
      id: newActivityId(),
      rev: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    saveLocal(activity, null);
    const notes = [...(res.notes || [])];
    // a request for versions also yields one draft per level: they are saved too, and the teacher is told where
    for (const v of res.versions || []) {
      const copy = { ...v.activity, id: newActivityId(), rev: 0, createdAt: Date.now(), updatedAt: Date.now() };
      if (saveLocal(copy, null))
        notes.push({
          en: `A "${v.tier}" version was also saved in My activities.`,
          es: `También se guardó una versión "${v.tier}" en Mis actividades.`,
        });
    }
    if (notes.length) handoff.set(activity.id, notes);
    wizard = null;
    say(
      S(
        "Your activity is ready. Review it, change anything, then share.",
        "Su actividad está lista. Revísela, cambie lo que quiera y luego comparta.",
      ),
    );
    nav(GOTO.edit(activity.id));
  }
  redraw();
}

/**
 * /activity-studio/customize: the chooser. With ?family=&ref= it opens a draft straight away (the adapter copies the
 * platform activity; the original is never touched) and shows what could not be carried over, once.
 */
async function mountCustomize(host, { S, q, nav }) {
  const scratch = () => nav(GOTO.new);
  const fail = () =>
    host.replaceChildren(
      h(
        "section.st-chooser",
        h("h1", { tabindex: "-1" }, S("That activity could not be opened", "No se pudo abrir esa actividad")),
        h("p", S("It may have moved or is not available to customize. Pick another one.", "Puede que se haya movido o que no se pueda personalizar. Elija otra.")),
        h("p", h("a", { href: GOTO.customize, onclick: (e) => (e.preventDefault(), nav(GOTO.customize)) }, S("Choose an activity", "Elegir una actividad"))),
      ),
    );
  if (q.family && q.ref) {
    host.replaceChildren(h("p.st-loading", { role: "status" }, S("Making your copy…", "Creando su copia…")));
    try {
      const { customizeFrom } = await import("../studio/adapters/registry.js");
      const { activity, notes } = await customizeFrom(q.family, q.ref, { fetchJson, ...(["1_2", "3_4", "5_6"].includes(q.band) ? { band: q.band } : {}) });
      if (!activity) return fail();
      saveLocal(activity, null);
      handoff.set(activity.id, [
        ...(notes || []),
        { en: "Your copy is a draft. The original activity is unchanged.", es: "Su copia es un borrador. La actividad original no cambió." },
      ]);
      return nav(GOTO.edit(activity.id));
    } catch (err) {
      console.warn("[studio] customize failed", err?.code || err);
      return fail();
    }
  }
  host.replaceChildren(chooserScreen({ S, onScratch: scratch, onCustomize: (family, ref) => nav(`${GOTO.customize}?family=${encodeURIComponent(family)}&ref=${encodeURIComponent(ref)}`) }));
  host.querySelector("h1")?.focus();
}

/** Grades 2-3 share one band, but the starters stop at Grade 2: tell a Grade 3 teacher what to do. */
function gradeThreeNote(S, band) {
  return band === "2-3"
    ? S(
        "Teaching Grade 3? Start from a Grade 2 activity and change anything, or build your own below.",
        "¿Enseña 3.er grado? Empiece con una actividad de 2.º grado y cambie lo que quiera, o cree la suya abajo.",
      )
    : "";
}

export function unmount() {
  current?.destroy?.();
  current = null;
}

/** Ask the optional helper to edit an activity. The reply is a suggestion only; the editor shows it for review. */
async function aiEdit({ prompt, activity }) {
  const klass = knownClasses()[0];
  if (!klass && !siteKey()) return { ok: false, error: "unauthorized" };
  const headers = { "content-type": "application/json", ...(siteKey() ? { "x-teacher-key": siteKey() } : {}), ...(klass?.passcode ? { "x-class-teacher": klass.passcode } : {}) };
  const c = activity.context || {};
  const context = { grade: c.grade, subject: c.subject, unitTitle: c.unitTitle, objective: c.objective };
  const res = await fetch("/api/studio/ai", { method: "POST", headers, body: JSON.stringify({ code: klass?.code, mode: "edit", prompt, kind: activity.kind, context, activity }) });
  return res.json().catch(() => ({ ok: false, error: "failed" }));
}

/** The optional drafting helper: used only when the server reports a model is configured. */
async function aiCall({ prompt, kind, context }) {
  const klass = knownClasses()[0];
  if (!klass && !siteKey()) return { ok: false, error: "unauthorized" };
  const headers = { "content-type": "application/json", ...(siteKey() ? { "x-teacher-key": siteKey() } : {}), ...(klass?.passcode ? { "x-class-teacher": klass.passcode } : {}) };
  const ctx = { grade: context.grade, subject: context.subject, unitTitle: context.unitTitle, objective: context.objective };
  const res = await fetch("/api/studio/ai", { method: "POST", headers, body: JSON.stringify({ code: klass?.code, mode: "draft", prompt, kind, context: ctx }) });
  return res.json().catch(() => ({ ok: false, error: "failed" }));
}

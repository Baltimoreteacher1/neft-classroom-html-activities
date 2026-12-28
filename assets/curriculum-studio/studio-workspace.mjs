/**
 * Unified Lesson Resource Studio Workspace
 * Integrates 5-phase navigation, Smart Previews, Variant Comparison,
 * One-Click Lesson Assembly, Small-Group Composer, Worksheet Remix,
 * Living Curriculum Map Strip, Accessibility/WIDA Layer, and Flagship Theaters.
 */
import { availableResources, normalizeStudioState, phaseCounts, safeResourcePath, studioUrl } from "./studio-navigation.mjs";
import { FLAGSHIP_DATA } from "./flagship-data.mjs";
import { renderFlagshipTheater, renderLivingGuidedNotes, renderReasoningAndCollaboration, renderUniversalLessonExperience } from "./studio-theaters.mjs";

const CONTEXT_KEY = "ewl_studio_context_v1";
const A11Y_KEY = "ewl_studio_a11y_v1";
const FEEDBACK_KEY = "ewl_studio_resource_flags_v1";

const ASSEMBLY_PRESETS = {
  "45m": { label: "45-minute Core Lesson", budget: 45, keys: ["readiness", "lesson", "guidedNotes", "worksheet", "exitTicket"] },
  "55m": { label: "55-minute Extended Lesson", budget: 55, keys: ["readiness", "lesson", "learningLab", "guidedNotes", "practiceStudio", "exitTicket"] },
  "60m": { label: "60-minute Full Block", budget: 60, keys: ["readiness", "lesson", "learningLab", "guidedNotes", "worksheet", "exitTicket", "homework"] },
  "two-session": { label: "Two-Session Lesson", budget: 90, keys: ["readiness", "lesson", "guidedNotes", "learningLab", "worksheet", "worksheet2", "exitTicket", "homework"] },
  reteach: { label: "Reteaching Lesson", budget: 35, keys: ["studentHelp", "learningLab", "worksheetLevel0", "exitTicket"] },
  "small-group": { label: "Small-Group Intervention", budget: 25, keys: ["studentHelp", "handout", "worksheetLevel0", "mstarWorksheet"] },
  enrichment: { label: "Enrichment & Transfer", budget: 40, keys: ["learningLab", "challengeStudio", "worksheet2", "exitTicket"] },
  "sub-ready": { label: "Substitute-Ready Packet", budget: 45, keys: ["handout", "guidedNotes", "worksheet", "worksheet2", "exitTicket"] },
};

const WIDA_FRAMES = {
  emerging: {
    label: "Emerging (Visual + Word Bank + Frame)",
    frameEn: "The quantity ___ represents ___. To find the answer, I ___.",
    frameEs: "La cantidad ___ representa ___. Para hallar la respuesta, yo ___.",
  },
  developing: {
    label: "Developing (Partial Sentence Frame)",
    frameEn: "I used ___ because the problem shows ___.",
    frameEs: "Usé ___ porque el problema muestra ___.",
  },
  expanding: {
    label: "Expanding (Independent Domain Vocabulary)",
    frameEn: "Justify your model using at least two lesson vocabulary terms.",
    frameEs: "Justifica tu modelo usando al menos dos términos del vocabulario.",
  },
};

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "className") node.className = v;
    else if (k === "htmlFor") node.htmlFor = v;
    else if (k === "hidden") node.hidden = Boolean(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child !== null && child !== undefined) node.append(child);
  }
  return node;
}

function readJsonStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStore(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

function speakText(text) {
  if (!("speechSynthesis" in window) || !text) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  window.speechSynthesis.speak(utter);
}

export async function initLessonResourceStudio({ mode = "student", rootSelector = "#studio-root" } = {}) {
  const root = document.querySelector(rootSelector);
  if (!root) return;

  const isTeacher = mode === "teacher";
  const a11y = readJsonStore(A11Y_KEY, { lang: "en", wida: "developing", contrast: false, reducedMotion: false });
  const ctx = readJsonStore(CONTEXT_KEY, { lessonId: null, session: "1", phase: "all" });

  let catalog = null;
  let teacherData = null;

  try {
    const catRes = await fetch("/data/lesson-resource-catalog.json");
    if (!catRes.ok) throw new Error("Catalog fetch failed");
    catalog = await catRes.json();
  } catch {
    root.innerHTML = `<p class="studio-error">Could not load the Lesson Resource Catalog. Please reload or browse <a href="/curriculum/units/">Units and Lessons</a>.</p>`;
    return;
  }

  if (isTeacher) {
    try {
      const tRes = await fetch("/teacher-tools/lesson-materials/materials.json");
      if (tRes.ok) teacherData = await tRes.json();
    } catch { /* Keep public resources available. */ }
  }
  const lessons = catalog.lessons || [];
  const initial = normalizeStudioState(lessons, new URLSearchParams(location.search), ctx);
  if (!initial) {
    root.textContent = "No lessons are available. Browse the unit directory below.";
    return;
  }
  let currentLessonId = initial.lessonId;
  let currentPhase = initial.phase;
  let currentSession = initial.session;
  let presenting = false;
  let previousPhase = "all";
  const state = () => ({ lessonId: currentLessonId, phase: currentPhase, session: currentSession });
  function syncHistory(replace = false) {
    const url = studioUrl(location.href, state());
    if (url.href !== location.href) history[replace ? "replaceState" : "pushState"](null, "", url);
    writeJsonStore(CONTEXT_KEY, state());
  }
  function selectLesson(id) {
    if (!lessons.some((l) => l.id === id)) return;
    currentLessonId = id;
    currentSession = "all";
    syncHistory();
    render();
  }
  function setPhase(phase) {
    currentPhase = phase;
    if (phase === "all") presenting = false;
    syncHistory();
    root.querySelectorAll("[data-studio-phase]").forEach((section) => {
      section.hidden = phase !== "all" && section.dataset.studioPhase !== phase;
    });
    root.querySelectorAll("[data-phase-filter]").forEach((button) => {
      const active = button.dataset.phaseFilter === phase;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updatePresentation();
  }
  function updatePresentation() {
    root.classList.toggle("studio-presenting", presenting);
    const toggle = root.querySelector("#studio-present-toggle");
    if (toggle) {
      toggle.textContent = presenting ? (a11y.lang === "es" ? "Salir de la presentación" : "Exit presentation") : (a11y.lang === "es" ? "Presentación del distrito" : "District presentation");
      toggle.setAttribute("aria-pressed", String(presenting));
    }
    const status = root.querySelector("#studio-present-status");
    if (status) status.textContent = currentPhase === "all" ? "All phases" : currentPhase[0].toUpperCase() + currentPhase.slice(1);
    const steps = catalog.phases.map((p) => p.id);
    const index = steps.indexOf(currentPhase);
    const prev = root.querySelector("#studio-present-prev");
    const next = root.querySelector("#studio-present-next");
    if (prev) prev.disabled = index <= 0;
    if (next) next.disabled = index >= steps.length - 1;
  }
  window.addEventListener("popstate", () => {
    const restored = normalizeStudioState(lessons, new URLSearchParams(location.search));
    if (!restored) return;
    presenting = false;
    currentLessonId = restored.lessonId;
    currentSession = restored.session;
    currentPhase = restored.phase;
    writeJsonStore(CONTEXT_KEY, state());
    render();
  });
  syncHistory(true);

  const applyA11y = () => {
    document.documentElement.dataset.studioContrast = a11y.contrast ? "high" : "normal";
    document.documentElement.dataset.studioMotion = a11y.reducedMotion ? "reduced" : "normal";
    writeJsonStore(A11Y_KEY, a11y);
  };
  applyA11y();

  // Preview Modal
  const modal = el("dialog", { className: "studio-preview-dialog", "aria-labelledby": "preview-modal-title" });
  document.body.append(modal);

  function openPreview(resource, lesson) {
    modal.replaceChildren(
      el("div", { className: "studio-modal-head" },
        el("div", {},
          el("span", { className: "studio-badge" }, `${resource.phase.toUpperCase()} · ${resource.audience.toUpperCase()}`),
          el("h3", { id: "preview-modal-title" }, resource.title),
        ),
        el("button", { type: "button", className: "studio-btn-secondary", onClick: () => modal.close() }, "Close"),
      ),
      el("p", { className: "studio-prompt" }, resource.purpose),
      el("dl", { className: "studio-meta-grid" },
        el("dt", {}, "Lesson"), el("dd", {}, `${lesson.id} · ${lesson.title}`),
        el("dt", {}, "Recommended Time"), el("dd", {}, Number.isFinite(resource.estimatedMinutes) ? `${resource.estimatedMinutes} min` : "Time not listed"),
        el("dt", {}, "Formats"), el("dd", {}, (resource.formats || []).join(", ") || "Not listed"),
        el("dt", {}, "Scaffolding"), el("dd", {}, resource.preview?.scaffoldingLevel || "Core"),
        el("dt", {}, "Reading Demand"), el("dd", {}, resource.preview?.readingDemand || "Grade 6"),
        el("dt", {}, "Representations"), el("dd", {}, (resource.preview?.representations || []).join(" · ")),
      ),
      el("div", { className: "studio-modal-actions" },
        el("a", { href: resource.href, className: "studio-btn-primary" }, "Open Resource →"),
        el("button", { type: "button", className: "studio-btn-secondary", onClick: () => speakText(`${resource.title}. ${resource.purpose}`) }, "Read Aloud"),
      ),
    );
    modal.showModal();
  }

  function render() {
    const focusedId = root.contains(document.activeElement) ? document.activeElement.id : "";
    const supportOpen = root.querySelector(".studio-support-controls")?.open;
    const lesson = lessons.find((l) => l.id === currentLessonId) || lessons[0];
    if (!lesson) return;

    document.title = `Lesson ${lesson.id}: ${lesson.title} | EduWonderLab Studio`;

    const tr = (en, es) => a11y.lang === "es" ? es : en;
    const teacherEntry = isTeacher ? (teacherData?.lessons || []).find((t) => t.id === lesson.id) : null;
    const flagship = FLAGSHIP_DATA[lesson.id] || null;

    // Unit & Lesson Picker + Session & Accessibility Bar
    const unitNumbers = [...new Set(lessons.map((l) => l.unit))].sort((a, b) => a - b);
    const unitSelect = el("select", { id: "studio-unit-select", "aria-label": "Unit" },
      ...unitNumbers.map((u) => el("option", { value: u, ...(u === lesson.unit ? { selected: "" } : {}) }, `Unit ${u}`)),
    );
    const lessonSelect = el("select", { id: "studio-lesson-select", "aria-label": "Lesson" },
      ...lessons.filter((l) => l.unit === lesson.unit).map((l) =>
        el("option", { value: l.id, ...(l.id === lesson.id ? { selected: "" } : {}) }, `${l.id} · ${l.title}${FLAGSHIP_DATA[l.id] ? " ★" : ""}`),
      ),
    );
    const sessionSelect = el("select", { id: "studio-session-select", "aria-label": "Session" },
      el("option", { value: "all", ...(currentSession === "all" ? { selected: "" } : {}) }, "All sessions"),
      ...(lesson.sessions || ["1"]).map((s) => el("option", { value: s, ...(s === currentSession ? { selected: "" } : {}) }, `Session ${s}`)),
    );

    unitSelect.addEventListener("change", () => {
      const first = lessons.find((l) => l.unit === Number(unitSelect.value));
      if (first) { selectLesson(first.id); document.getElementById("studio-unit-select")?.focus({ preventScroll: true }); }
    });
    lessonSelect.addEventListener("change", () => { selectLesson(lessonSelect.value); document.getElementById("studio-lesson-select")?.focus({ preventScroll: true }); });
    sessionSelect.addEventListener("change", () => { currentSession = sessionSelect.value; syncHistory(); render(); document.getElementById("studio-session-select")?.focus({ preventScroll: true }); });

    // Accessibility & WIDA controls
    const langBtn = el("button", {
      type: "button",
      id: "studio-language", className: "studio-pill-btn",
      "aria-pressed": a11y.lang === "es" ? "true" : "false",
      onClick: () => { a11y.lang = a11y.lang === "en" ? "es" : "en"; applyA11y(); render(); },
    }, a11y.lang === "es" ? "Idioma: Español" : "Language: English");

    const widaSelect = el("select", { id: "studio-wida", "aria-label": "WIDA Language Scaffold" },
      ...Object.entries(WIDA_FRAMES).map(([k, v]) => el("option", { value: k, ...(k === a11y.wida ? { selected: "" } : {}) }, `WIDA: ${v.label}`)),
    );
    widaSelect.addEventListener("change", () => { a11y.wida = widaSelect.value; applyA11y(); render(); });

    const contrastBtn = el("button", {
      type: "button",
      id: "studio-contrast", className: "studio-pill-btn",
      "aria-pressed": String(a11y.contrast),
      onClick: () => { a11y.contrast = !a11y.contrast; applyA11y(); render(); },
    }, a11y.contrast ? "High Contrast: On" : "High Contrast");

    const motionBtn = el("button", {
      type: "button",
      id: "studio-motion", className: "studio-pill-btn",
      "aria-pressed": String(a11y.reducedMotion),
      onClick: () => { a11y.reducedMotion = !a11y.reducedMotion; applyA11y(); render(); },
    }, a11y.reducedMotion ? "Reduced Motion: On" : "Reduced Motion");

    const speakObjBtn = el("button", {
      type: "button",
      className: "studio-pill-btn",
      onClick: () => speakText(`${lesson.title}. ${lesson.objective}`),
    }, "🔊 Read Objective");

    // Living Curriculum Map Mini-Strip
    const mapStrip = el("nav", { className: "studio-map-strip", "aria-label": "Conceptual learning journey" },
      el("span", { className: "studio-map-label" }, "Curriculum Map:"),
      ...(lesson.prerequisites || []).map((pid) =>
        el("button", { type: "button", className: "studio-map-node", onClick: () => { selectLesson(pid); } }, `← Prereq ${pid}`),
      ),
      el("span", { className: "studio-map-current" }, `Current: ${lesson.id}`),
      ...(lesson.nextConnections || []).map((nid) =>
        el("button", { type: "button", className: "studio-map-node", onClick: () => { selectLesson(nid); } }, `Next ${nid} →`),
      ),
      el("a", { className: "studio-map-link", href: `/curriculum/map/?lesson=${encodeURIComponent(lesson.id)}` }, "Open Full Map ↗"),
    );

    // All phases remain in the document so filtering preserves expanded cards and focus.
    const counts = phaseCounts(lesson, currentSession);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const phaseButton = (id, label, count) => el("button", {
      type: "button", className: `studio-phase-tab${currentPhase === id ? " is-active" : ""}`,
      "data-phase-filter": id, "aria-pressed": String(currentPhase === id),
      onClick: () => setPhase(id),
    }, `${label} (${count})`);
    const phaseTabs = el("nav", { className: "studio-phase-tabs", "aria-label": "Instructional phases" },
      phaseButton("all", tr("All phases", "Todas las etapas"), total),
      ...catalog.phases.map((ph) => phaseButton(ph.id, tr(ph.label, ({prepare:"Preparar",teach:"Enseñar",practice:"Practicar",assess:"Evaluar",share:"Compartir"})[ph.id] || ph.label), counts[ph.id] || 0)),
    );

    const presentToggle = el("button", {
      id: "studio-present-toggle", type: "button", className: "studio-btn-secondary",
      "aria-pressed": String(presenting), onClick: () => {
        presenting = !presenting;
        if (presenting) { previousPhase = currentPhase; setPhase("prepare"); }
        else setPhase(previousPhase);
      },
    }, presenting ? tr("Exit presentation", "Salir de la presentación") : tr("District presentation", "Presentación del distrito"));
    const presentationBar = el("div", { className: "studio-presentation-bar" },
      el("strong", {}, tr("District walkthrough", "Recorrido del distrito")),
      el("span", { id: "studio-present-status", "aria-live": "polite" }),
      el("button", { id: "studio-present-prev", type: "button", className: "studio-btn-secondary", onClick: () => {
        const ids = catalog.phases.map((p) => p.id); const i = ids.indexOf(currentPhase);
        if (i > 0) setPhase(ids[i - 1]);
      } }, tr("Previous phase", "Etapa anterior")),
      el("button", { id: "studio-present-next", type: "button", className: "studio-btn-primary", onClick: () => {
        const ids = catalog.phases.map((p) => p.id); const i = ids.indexOf(currentPhase);
        if (i < ids.length - 1) setPhase(ids[i + 1]);
      } }, tr("Next phase", "Etapa siguiente")),
    );

    // Phase Sections with Progressive Disclosure
    const phasesContainer = el("div", { className: "studio-phases-wrap" });
    for (const ph of catalog.phases) {
      const items = availableResources(lesson, currentSession, ph.id);
      // Keep empty phases visible so a session filter never produces a blank workspace.

      const primaryItems = items.slice(0, 3);
      const secondaryItems = items.slice(3);

      const renderCard = (res) => el("article", { className: "studio-res-card" },
        el("div", { className: "studio-res-top" },
          el("span", { className: "studio-badge" }, res.type),
          el("span", { className: "studio-time" }, Number.isFinite(res.estimatedMinutes) ? `${res.estimatedMinutes} min` : "Time not listed"),
        ),
        el("h4", {}, res.title),
        el("p", { className: "studio-res-purpose" }, res.purpose),
        el("div", { className: "studio-res-actions" },
          el("a", { href: res.href, className: "studio-btn-primary", "aria-label": `${tr("Open", "Abrir")} ${res.title} · ${lesson.id}` }, tr("Open", "Abrir")),
          el("button", { type: "button", className: "studio-btn-secondary", "aria-label": `${tr("Preview", "Vista previa")} ${res.title} · ${lesson.id}`, onClick: () => openPreview(res, lesson) }, tr("Preview", "Vista previa")),
        ),
      );

      const section = el("section", { className: "studio-phase-section", id: `phase-${ph.id}`, "data-studio-phase": ph.id, hidden: currentPhase !== "all" && currentPhase !== ph.id },
        el("div", { className: "studio-phase-head" },
          el("h3", {}, tr(ph.label, ({prepare:"Preparar",teach:"Enseñar",practice:"Practicar",assess:"Evaluar",share:"Compartir"})[ph.id] || ph.label)),
          el("p", {}, ph.description),
        ),
        el("div", { className: "studio-card-grid" }, ...primaryItems.map(renderCard)),
      );

      if (!items.length) {
        section.append(el("p", { className: "studio-empty" },
          tr("No resources are listed for this phase in the selected session. ", "No hay recursos para esta etapa en la sesión seleccionada. "),
          el("button", { type: "button", className: "studio-btn-secondary", onClick: () => {
            currentSession = "all"; syncHistory(); render();
            document.getElementById("studio-session-select")?.focus({ preventScroll: true });
          } }, tr("Show all sessions", "Mostrar todas las sesiones"))));
      }
      if (secondaryItems.length) {
        section.append(
          el("details", { className: "studio-more-drawer" },
            el("summary", {}, `More ${ph.label} resources (${secondaryItems.length})`),
            el("div", { className: "studio-card-grid" }, ...secondaryItems.map(renderCard)),
          ),
        );
      }
      phasesContainer.append(section);
    }

    // Teacher-Only Materials Section (Keys, Slides, Publisher Docs)
    let teacherOnlySection = null;
    if (isTeacher && teacherEntry) {
      const tGroups = [];
      for (const [k, label] of [["plan", "Teacher Plans & Editable Slides"], ["keys", "Answer Keys (Teacher Only)"], ["publisher", "Publisher Teacher Docs"]]) {
        const list = (teacherEntry.groups?.[k] || []).filter((item) => safeResourcePath(item.href));
        if (!list.length) continue;
        tGroups.push(
          el("details", { className: "studio-more-drawer", open: k === "keys" ? "" : null },
            el("summary", {}, `${label} (${list.length})`),
            el("div", { className: "studio-card-grid" },
              ...list.map((item) => el("article", { className: "studio-res-card" },
                el("span", { className: "studio-badge studio-badge-teacher" }, "Teacher Only"),
                el("h4", {}, item.title),
                el("a", { href: item.href, className: "studio-btn-primary" }, "Open"),
              )),
            ),
          ),
        );
      }
      if (tGroups.length) {
        teacherOnlySection = el("section", { className: "studio-panel" },
          el("h3", {}, "Teacher-Only Materials & Keys"),
          ...tGroups,
        );
      }
    }

    // Side-by-Side Variant Comparison
    const practiceVariants = availableResources(lesson).filter((r) => r.phase === "practice");
    const comparisonSection = practiceVariants.length >= 2
      ? el("details", { className: "studio-panel" },
          el("summary", { className: "studio-panel-summary" }, `Compare Practice Variants Side-by-Side (${practiceVariants.length} options)`),
          el("div", { className: "studio-table-scroll" },
            el("table", { className: "studio-compare-table" },
              el("thead", {}, el("tr", {}, el("th", {}, "Resource"), el("th", {}, "Questions"), el("th", {}, "Scaffolding"), el("th", {}, "Reading Demand"), el("th", {}, "Representations"))),
              el("tbody", {}, ...practiceVariants.map((v) =>
                el("tr", {},
                  el("td", {}, el("a", { href: v.href }, v.title)),
                  el("td", {}, String(v.preview?.questionCount || "Varies")),
                  el("td", {}, v.preview?.scaffoldingLevel || "Standard"),
                  el("td", {}, v.preview?.readingDemand || "Grade 6"),
                  el("td", {}, (v.preview?.representations || []).join(", ")),
                ),
              )),
            ),
          ),
        )
      : null;

    // One-Click Lesson Assembly
    let activePreset = "45m";
    const removedKeys = new Set();
    const addedKeys = new Set();
    const assemblyHost = el("details", { className: "studio-panel" });
    const renderAssembly = () => {
      const preset = ASSEMBLY_PRESETS[activePreset];
      const byKey = new Map(availableResources(lesson).filter((r) => r.type !== "Part II").map((r) => [r.key, r]));
      const missing = preset.keys.filter((k) => !byKey.has(k));
      const selected = [...preset.keys, ...addedKeys].filter((k) => !removedKeys.has(k)).map((k) => byKey.get(k)).filter(Boolean);
      const totalMins = selected.reduce((s, r) => s + (Number.isFinite(r.estimatedMinutes) ? r.estimatedMinutes : 0), 0);
      const unknown = selected.filter((r) => !Number.isFinite(r.estimatedMinutes)).length;
      const overage = totalMins - preset.budget;

      const listEl = el("ol", { className: "studio-assembly-list" },
        ...selected.map((r) => el("li", {},
          el("strong", {}, r.title),
          el("span", {}, ` (${r.phase.toUpperCase()} · ${Number.isFinite(r.estimatedMinutes) ? r.estimatedMinutes + " min" : "Time unknown"}) — ${r.purpose}`),
          el("button", { type: "button", className: "studio-btn-secondary", onClick: () => { removedKeys.add(r.key); addedKeys.delete(r.key); renderAssembly(); presetSel.focus(); } }, `Remove ${r.title}`),
        )),
      );

      const exportPlan = () => {
        const payload = {
          lessonId: lesson.id,
          title: lesson.title,
          standard: lesson.standard,
          objective: lesson.objective,
          configuration: preset.label,
          totalMinutes: totalMins,
          studentSafeOnly: !isTeacher,
          sequence: selected.map((r, i) => ({ order: i + 1, resourceId: r.resourceId, title: r.title, phase: r.phase, minutes: r.estimatedMinutes, href: r.href })),
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `lesson-${lesson.id}-${activePreset}-plan.json`;
        a.click();
        URL.revokeObjectURL(url);
      };

      const presetSel = el("select", { "aria-label": "Lesson configuration" },
        ...Object.entries(ASSEMBLY_PRESETS).map(([k, v]) => el("option", { value: k, ...(k === activePreset ? { selected: "" } : {}) }, v.label)),
      );
      presetSel.addEventListener("change", () => { activePreset = presetSel.value; removedKeys.clear(); addedKeys.clear(); renderAssembly(); assemblyHost.querySelector("select")?.focus(); });

      assemblyHost.replaceChildren(
        el("summary", { className: "studio-panel-summary" }, "One-Click Lesson Assembly & Export"),
        el("div", { className: "studio-assembly-controls" },
          presetSel,
          el("span", { className: overage > 0 ? "studio-warn-pill" : "studio-ok-pill" },
            `Known time ${totalMins} min / ${preset.budget} min budget${unknown ? ` · ${unknown} unknown` : ""}${overage > 0 ? ` (+${overage} min over)` : ""}`,
          ),
          el("button", { type: "button", className: "studio-btn-primary", onClick: exportPlan }, "Export Lesson Plan (JSON)"),
          el("a", { href: `/teacher-tools/lesson-plan-generator/?lesson=${encodeURIComponent(lesson.id)}`, className: "studio-btn-secondary" }, "Open Full Plan Generator ↗"),
        ),
        missing.length ? el("p", { className: "studio-warn-pill" }, `Unavailable in this lesson: ${missing.join(", ")}. Choose an alternative below.`) : null,
        el("div", { className: "studio-assembly-controls" },
          el("label", {}, "Add a resource", el("select", { "aria-label": "Add a resource to the plan", onChange: (event) => {
            const key = event.target.value;
            if (key) { removedKeys.delete(key); if (!preset.keys.includes(key)) addedKeys.add(key); renderAssembly(); assemblyHost.querySelector("select")?.focus(); }
          } }, el("option", { value: "" }, "Choose a resource"),
          ...[...byKey.values()].filter((r) => !selected.includes(r)).map((r) => el("option", { value: r.key }, r.title)))),
        ),
        listEl,
      );
    };
    renderAssembly();

    // Small-Group Composer (Available across catalog, rich for flagship)
    const sgHost = el("details", { className: "studio-panel" });
    let sgNeed = "conceptual";
    const renderSmallGroup = () => {
      const needs = {
        prerequisite: "Prerequisite Gap — Bridge prior grade skill into current objective",
        conceptual: "Conceptual Misunderstanding — Visual model + predict & explain",
        procedural: "Procedural Confusion — Stepwise worked example + error check",
        "language-access": "Language-Access Need — WIDA frames + bilingual vocabulary",
        extension: "Ready for Extension — Multi-step transfer & justification",
      };
      const sgSelect = el("select", { "aria-label": "Small-group instructional need" },
        ...Object.entries(needs).map(([k, v]) => el("option", { value: k, ...(k === sgNeed ? { selected: "" } : {}) }, v)),
      );
      sgSelect.addEventListener("change", () => { sgNeed = sgSelect.value; renderSmallGroup(); });

      const sg = flagship?.smallGroup;
      sgHost.replaceChildren(
        el("summary", { className: "studio-panel-summary" }, "Small-Group Resource Composer (10-Step Sequence)"),
        el("div", { className: "studio-assembly-controls" }, sgSelect),
        el("ol", { className: "studio-assembly-list" },
          el("li", {}, el("strong", {}, "Learning Target: "), sg?.target || lesson.objective),
          el("li", {}, el("strong", {}, "Entry Task: "), sg?.entryTask || `Activate ${lesson.vocabulary?.[0]?.term || "key concept"} with a quick 2-minute prompt.`),
          el("li", {}, el("strong", {}, "Diagnostic Observation: "), sg?.diagnostic || "Observe how students represent the problem before calculating."),
          el("li", {}, el("strong", {}, "Visual / Concrete Model: "), sg?.visualModel || "Use the lesson's Interactive Learning Lab or visual diagram."),
          el("li", {}, el("strong", {}, "Teacher Prompts: "), (sg?.prompts || ["What stays the same? What changes?"]).join(" | ")),
          el("li", {}, el("strong", {}, "Language & Scaffold Focus: "), needs[sgNeed]),
          el("li", {}, el("strong", {}, "Transfer Check: "), sg?.transferCheck || "Complete one new problem independently and explain why."),
        ),
      );
    };
    renderSmallGroup();

    // Family Publishing Preview
    const fam = flagship?.family;
    const inst = lesson.instructional || {};
    const familyGoal = a11y.lang === "es"
      ? (fam?.goalPlainEs || inst.familyKeyIdeaEs || inst.familyKeyIdea || lesson.objective)
      : (fam?.goalPlain || inst.familyKeyIdea || lesson.objective);
    const familyPreview = el("details", { className: "studio-panel" },
      el("summary", { className: "studio-panel-summary" }, "Family Resource Publishing Preview (No Teacher Keys Exposed)"),
      el("div", { className: "studio-family-card" },
        el("h4", {}, `Family Guide · Lesson ${lesson.id}: ${lesson.title}`),
        el("p", {}, familyGoal),
        fam?.workedExample ? el("p", { className: "studio-quote" }, fam.workedExample) : null,
        fam?.homePrompt ? el("p", {}, el("strong", {}, "Try at home (optional): "), fam.homePrompt) : null,
        el("div", { className: "studio-res-actions" },
          lesson.resources?.find((r) => r.key === "homework")
            ? el("a", { href: lesson.resources.find((r) => r.key === "homework").href, className: "studio-btn-primary" }, "Open Family Homework →")
            : null,
          lesson.resources?.find((r) => r.key === "familyPage")
            ? el("a", { href: lesson.resources.find((r) => r.key === "familyPage").href, className: "studio-btn-secondary" }, "Open Family Connection →")
            : null,
        ),
      ),
    );

    // Flagship Interactive Theater, Living Notes, Reasoning & Collaboration (with universal lesson experience for all 84 lessons)
    const flagshipSection = el("details", { className: "studio-panel" },
      el("summary", { className: "studio-panel-summary" }, "Explore the lesson teaching tools"),
    );
    let toolsLoaded = false;
    flagshipSection.addEventListener("toggle", () => {
      if (!flagshipSection.open || toolsLoaded) return;
      toolsLoaded = true;
      flagshipSection.append(flagship
        ? el("div", { className: "studio-flagship-stack" },
            renderFlagshipTheater(lesson.id, a11y.lang),
            renderLivingGuidedNotes(lesson.id, isTeacher),
            renderReasoningAndCollaboration(lesson.id))
        : renderUniversalLessonExperience(lesson, isTeacher, a11y.lang));
    });

    // Teacher Analytics & Resource Feedback Flagging
    let feedbackPanel = null;
    if (isTeacher) {
      const flagInput = el("input", { type: "text", className: "studio-text-input", placeholder: "Flag an unclear prompt, answer issue, or missing support..." });
      const flagStatus = el("p", { className: "studio-feedback", "aria-live": "polite" });
      const flagBtn = el("button", {
        type: "button",
        className: "studio-btn-secondary",
        onClick: () => {
          if (!flagInput.value.trim()) return;
          const flags = readJsonStore(FEEDBACK_KEY, []);
          flags.push({ lessonId: lesson.id, note: flagInput.value.trim(), ts: new Date().toISOString() });
          writeJsonStore(FEEDBACK_KEY, flags);
          flagInput.value = "";
          flagStatus.textContent = `Feedback logged for Lesson ${lesson.id} (${flags.length} total local flags).`;
        },
      }, "Log Resource Feedback");
      feedbackPanel = el("details", { className: "studio-panel" },
        el("summary", { className: "studio-panel-summary" }, "Resource Analytics & Continuous Improvement"),
        el("p", {}, "Flag any explanation, translation, or problem for curriculum QA review, or open Insight Brief for class evidence."),
        el("div", { className: "studio-inline-form" }, flagInput, flagBtn),
        flagStatus,
        el("p", {}, el("a", { href: "/teacher-tools/insight-brief/" }, "Open Insight Brief & Evidence Groups →")),
      );
    }

    // WIDA Frame Banner
    const widaFrame = WIDA_FRAMES[a11y.wida] || WIDA_FRAMES.developing;
    const widaBanner = el("div", { className: "studio-wida-banner" },
      el("strong", {}, `${widaFrame.label}: `),
      el("span", {}, a11y.lang === "es" ? widaFrame.frameEs : widaFrame.frameEn),
    );

    const inventory = availableResources(lesson, currentSession);
    const core = inventory.find((r) => r.key === "lesson") || inventory.find((r) => r.phase === "teach") || inventory[0];
    const primaryActions = el("div", { className: "studio-hero-actions" },
      core ? el("a", { href: core.href, className: "studio-btn-primary" }, `${tr("Open", "Abrir")} ${core.title}`) : null,
      el("button", { type: "button", className: "studio-btn-secondary", onClick: () => {
        currentSession = "all";
        currentPhase = "all";
        presenting = false;
        syncHistory();
        render();
        const allPhases = root.querySelector('[data-phase-filter="all"]');
        allPhases?.focus({ preventScroll: true });
        allPhases?.scrollIntoView({ block: "nearest" });
      } }, tr("View all resources", "Ver todos los recursos")),
    );
    const recommended = catalog.phases.map((ph) => {
      const choices = inventory.filter((r) => r.phase === ph.id);
      const picked = choices.find((r) => r.key === ({ prepare: "readiness", teach: "lesson", practice: "worksheet", assess: "exitTicket", share: "homework" })[ph.id]) || choices[0];
      return picked ? el("li", {}, el("span", {}, `${ph.label} · `),
        el("a", { href: picked.href }, picked.title)) : null;
    }).filter(Boolean);
    const pathway = el("details", { className: "studio-panel studio-pathway" },
      el("summary", { className: "studio-panel-summary" }, "Suggested lesson pathway"),
      el("p", {}, "Choose any resource independently. This sequence is a starting point."),
      el("ol", {}, ...recommended),
    );

    const variantSection = (lesson.variants || []).length ? el("section", { className: "studio-panel studio-variants" },
      el("h3", {}, "Related lesson versions"),
      el("p", {}, "Separate lessons and small-group materials connected to this lesson."),
      ...(lesson.variants || []).map((variant) => el("details", { className: "studio-more-drawer" },
        el("summary", {}, `${variant.label} · ${variant.title} (${variant.resources.length} resources)`),
        el("div", { className: "studio-variant-links" }, ...variant.resources.filter((r) => safeResourcePath(r.href)).map((r) =>
          el("a", { href: r.href, className: "studio-btn-secondary" }, `${r.title} · ${variant.title}`))),
      )),
    ) : null;
    const lessonIndex = lessons.indexOf(lesson);
    const adjacent = (entry, label) => entry ? el("a", {
      className: "studio-btn-secondary",
      href: studioUrl(location.href, { lessonId: entry.id, session: "all", phase: "all" }).href,
    }, `${label}: ${entry.id} · ${entry.title}`) : null;
    const lessonNav = el("nav", { className: "studio-lesson-nav", "aria-label": "Adjacent lessons" },
      adjacent(lessons[lessonIndex - 1], "Previous lesson"), adjacent(lessons[lessonIndex + 1], "Next lesson"));
    const shareStatus = el("span", { className: "studio-share-status", "aria-live": "polite" });
    const copyBtn = el("button", { type: "button", className: "studio-btn-secondary", onClick: async () => {
      const url = studioUrl(location.href, state());
      url.pathname = "/curriculum/lesson-materials/";
      try {
        await navigator.clipboard.writeText(url.href);
        shareStatus.textContent = "Lesson link copied.";
      } catch {
        const input = el("input", { type: "text", value: url.href, "aria-label": "Lesson link to copy", className: "studio-text-input" });
        shareStatus.replaceChildren(input);
        input.select();
      }
    } }, tr("Copy lesson link", "Copiar enlace de la lección"));
    const extras = el("div", { className: "studio-extras" },
      variantSection, flagshipSection, comparisonSection, assemblyHost, sgHost, familyPreview, teacherOnlySection, feedbackPanel);

    // Assemble Page
    root.replaceChildren(
      el("section", { className: "studio-controls-bar" },
        el("div", { className: "studio-picker-grid" },
          el("div", {}, el("label", { htmlFor: "studio-unit-select" }, "Unit"), unitSelect),
          el("div", {}, el("label", { htmlFor: "studio-lesson-select" }, "Lesson (★ = Flagship)"), lessonSelect),
          el("div", {}, el("label", { htmlFor: "studio-session-select" }, "Session"), sessionSelect),
        ),
        el("details", { className: "studio-support-controls" },
          el("summary", {}, tr("Language and accessibility options", "Opciones de idioma y accesibilidad")),
          el("div", { className: "studio-a11y-bar" }, langBtn, widaSelect, contrastBtn, motionBtn, speakObjBtn)),
      ),
      el("header", { className: "studio-lesson-hero" },
        el("div", { className: "studio-hero-meta" },
          el("span", { className: "studio-badge" }, `Unit ${lesson.unit} · Lesson ${lesson.id}`),
          lesson.standard ? el("span", { className: "studio-badge studio-badge-std" }, lesson.standard) : null,
          el("span", { className: "studio-time" }, lesson.timeEstimate),
          flagship ? el("span", { className: "studio-badge studio-badge-flagship" }, "★ Flagship Interactive Studio") : null,
        ),
        el("h2", {}, lesson.title),
        el("p", { className: "studio-hero-obj" }, lesson.objective),
        lesson.languageObjective ? el("p", { className: "studio-hero-lang" }, el("strong", {}, "Language Goal: "), lesson.languageObjective) : null,
        widaBanner,
        primaryActions,
        el("div", { className: "studio-hero-actions" }, presentToggle, copyBtn, shareStatus),
        el("p", { className: "studio-return-note" }, tr("Use your browser’s Back button to return here after opening a resource.", "Usa el botón Atrás del navegador para volver después de abrir un recurso.")),
      ),
      presentationBar,
      phaseTabs,
      mapStrip,
      phasesContainer,
      pathway,
      extras,
      lessonNav,
    );
    const support = root.querySelector(".studio-support-controls");
    if (support && supportOpen) support.open = true;
    if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
    updatePresentation();
  }

  root.addEventListener("keydown", (event) => {
    if (!presenting || !event.target.closest(".studio-presentation-bar, .studio-phase-tabs")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const ids = catalog.phases.map((p) => p.id);
    const index = ids.indexOf(currentPhase);
    const next = ids[index + (event.key === "ArrowRight" ? 1 : -1)];
    if (next) { event.preventDefault(); setPhase(next); }
  });

  render();
}

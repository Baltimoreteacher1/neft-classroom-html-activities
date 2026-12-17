// The core design of thelanguagepage.com, as data, plus the pure judge that compares a browser sweep with the
// recorded baseline (data/lp-core-design-baseline.json). Used by tools/validate-lp-core-design.mjs.
//
// Joel, 2026-12-16: "ensure that the other builds do not ruin the fundamental design of the site (the homepage, the
// usability/accessibility, etc... -- and the classroom teacher experience". This file names what that means in terms a
// browser can check, and nothing more: no pixel positions, colours or copy are pinned. What IS held:
//   1. the homepage's first screen keeps its role entry points (student, family, classroom teacher, ESOL teacher);
//   2. the student/teacher login bar stays on the first screen of every core page;
//   3. the main nav (ESOL, Classroom, Students, Families, Find Resources, Help) stays where it was and still resolves;
//   4. no NEW axe serious/critical (WCAG 2.x A/AA, 2.2 AA) issue on a core page;
//   5. no horizontal overflow at 390px;
//   6. a student still starts an activity, and a teacher still reaches each launch action, in no more clicks than the
//      baseline;
//   7. the login bar, nav and doors stay keyboard-reachable with a visible focus ring, and are at least 24px (WCAG 2.5.8).
// A legitimate redesign that renames a hook updates CORE_PATHS (or re-records the baseline) in the SAME commit, with a
// reason, and says so in its review; the gate is the backstop, not the permission.

export const VIEWPORTS = [
  { id: "desktop", width: 1366, height: 768 },
  { id: "phone", width: 390, height: 844 },
];
export const LANGS = ["en", "es", "bi"];

/** Core pages: production path on thelanguagepage.com (the local server answers the same paths). */
export const CORE_PAGES = [
  { id: "home", path: "/" },
  { id: "classroom-kit", path: "/access-teacher/classroom/" },
  { id: "connect-classroom", path: "/connect/classroom/" },
  { id: "bcpss-teachers", path: "/bcpss-teachers" },
  { id: "lesson-builder", path: "/access-practice-lab/lesson-builder" },
  { id: "launch-studio", path: "/access-practice-lab/launch-studio" },
  { id: "whole-class-studio", path: "/access-practice-lab/classroom" },
];

/** The main nav. Each item is found by its route, not its words, so ES and EN+ES are judged alike. */
export const NAV_ITEMS = [
  { id: "esol", label: "ESOL", href: /^\/access-teacher\/\?role=esol/ },
  { id: "classroom", label: "Classroom", href: /^\/access-teacher\/\?role=classroom/ },
  { id: "students", label: "Students", href: /^\/access-practice-lab\/students(\?|$)/ },
  { id: "families", label: "Families", href: /^\/access-practice-lab\/family-start(\?|$)/ },
  { id: "find", label: "Find Resources", href: /^\/access-practice-lab\/search(\?|$)/ },
  { id: "help", label: "Help", href: /^\/access-practice-lab\/site-guide(\?|$)/ },
];

/** The homepage role doors, found by their destination. */
export const DOORS = [
  { id: "student", href: /^\/access-practice-lab\/students(\?|$)/ },
  { id: "family", href: /^\/access-practice-lab\/family-start(\?|$)/ },
  { id: "teacher", href: /^\/access-teacher\/classroom\/?(\?|$)/ },
  { id: "esol", href: /^\/access-teacher\/\?role=esol/ },
];

/** The login bar: two destinations, found by route. */
export const LOGIN_LINKS = [
  { id: "student-login", href: /^\/connect\/?(\?|$)/ },
  { id: "teacher-login", href: /^\/connect\/classroom\/?(\?|$)/ },
];

/**
 * Click paths from the homepage. Each step is a list of selectors tried in order; the first VISIBLE match is clicked.
 * When nothing matches, each opener (a closed menu) is tried, and every opener click is counted. `goal` must be visible
 * at the end. Selectors prefer routes (href) and the pages' own data hooks over words.
 */
export const OPENERS = [
  "details.lab-utilities:not([open]) > summary",
  "details.lab-utilities[open] details:not([open]) > summary",
];
export const CORE_PATHS = [
  {
    id: "student-starts-activity",
    who: "student",
    steps: [
      ['a[data-audience-door="student"]', 'main a[href^="/access-practice-lab/students"]'],
      ['a[data-student-grade="6-8"]', 'a[href*="students?pick=6-8"]'],
      ["a[data-student-quick]", 'a[href^="/access-practice-lab/play?"]'],
    ],
    goal: "[data-frame-go], [data-choice], .activity-frame",
  },
  {
    id: "teacher-lesson-kit-assign",
    who: "classroom teacher",
    steps: [
      ['a[data-audience-door="teacher"]', 'main a[href^="/access-teacher/classroom/"]'],
      ['button[data-uf-grade="6"]'],
      ['button[data-uf-subject="Math"]'],
      ["button[data-uf-unit]", "button.uf-unit-card"],
    ],
    goal: "[data-uk-assign-lesson], [data-uk-assign-unit]",
  },
  {
    id: "teacher-bcpss-teach",
    who: "classroom teacher (Baltimore City)",
    steps: [
      ['main a[href="/bcpss-teachers"]', 'main a[href="/bcpss-teachers/"]'],
      ['button.bh-grade-pill:text-is("6")', 'button[data-grade="6"]'],
      ['button[data-subject="Math"]'],
      ["button[data-unit-id]"],
    ],
    goal: "a.stt-play, button.stt-assign",
  },
  {
    id: "teacher-sign-in",
    who: "classroom teacher",
    steps: [['.tlp-bar a[href^="/connect/classroom"]']],
    goal: 'a[href*="/api/connect/auth/start"]',
  },
  {
    id: "teacher-launch-studio",
    who: "classroom teacher",
    steps: [['a[href^="/access-practice-lab/launch-studio"]']],
    goal: "[data-launch-copy]",
  },
  {
    id: "teacher-lesson-builder",
    who: "classroom teacher",
    steps: [
      [
        'a[href^="/access-practice-lab/lesson-builder"]',
        'a[href^="/access-practice-lab/launch-studio"]',
      ],
      ['a[href^="/access-practice-lab/lesson-builder"]'],
    ],
    goal: "[data-lb-build], [data-lb-quick]",
  },
  {
    id: "teacher-whole-class-studio",
    who: "classroom teacher",
    steps: [['a[href^="/access-practice-lab/classroom"]']],
    goal: "[data-class-reveal]",
  },
];

/** Keyboard: Tab presses allowed before the login bar, nav and first door must have taken focus. */
export const TAB_CAP = 80;
/** WCAG 2.2 AA 2.5.8 minimum target. 44px is the house target and is REPORTED; 24px is enforced on core controls. */
export const MIN_TARGET = 24;

const key = (...parts) => parts.join("|");

/**
 * Compare a sweep with the baseline. Pure: no browser, no files.
 * @param {object} sweep { pages: { [page|vp|lang]: PageMeasure }, paths: { [path|vp]: PathMeasure }, keyboard: { [vp]: Kb } }
 * @param {object} baseline same shape, as recorded from origin/main
 * @returns {{ rule: string, where: string, detail: string }[]}
 */
export function judge(sweep, baseline) {
  const out = [];
  const add = (rule, where, detail) => out.push({ rule, where, detail });
  for (const [k, base] of Object.entries(baseline.pages || {})) {
    const now = sweep.pages?.[k];
    if (!now) continue; // not swept this run (a --page / --viewport subset)
    if (now.error) {
      add("page-load", k, now.error);
      continue;
    }
    const vp = k.split("|")[1];
    // 1. Home doors.
    for (const [door, b] of Object.entries(base.doors || {})) {
      const n = now.doors?.[door];
      if (b.visible && !n?.visible)
        add("home-door", k, `role entry point "${door}" is gone or hidden`);
      else if (b.firstScreen && !n?.firstScreen)
        add("home-door", k, `role entry point "${door}" left the first screen`);
    }
    // 2. Login bar.
    for (const [link, b] of Object.entries(base.login || {})) {
      const n = now.login?.[link];
      if (b.firstScreen && !n?.firstScreen)
        add("login-bar", k, `${link} link is no longer on the first screen`);
    }
    // 3. Main nav.
    for (const [item, b] of Object.entries(base.nav || {})) {
      const n = now.nav?.[item] || {};
      if (b.visible && !n.visible) add("main-nav", k, `nav item "${item}" is no longer visible`);
      else if (!b.visible && b.inMenu && !n.visible && !n.inMenu)
        add("main-nav", k, `nav item "${item}" is no longer in the bar or the More menu`);
      if ((b.visible || b.inMenu) && n.status && n.status !== 200)
        add("main-nav", k, `nav item "${item}" (${n.href}) answers HTTP ${n.status}`);
    }
    // 4. axe serious/critical: anything not already in the baseline for this page/viewport/language.
    const known = new Set((base.axe || []).map((v) => v.id));
    for (const v of now.axe || [])
      if (!known.has(v.id))
        add(
          "axe",
          k,
          `new ${v.impact} issue "${v.id}" on ${v.nodes} element(s): ${v.help}${v.sample ? ` — e.g. ${v.sample}` : ""}`,
        );
    // 5. Overflow at 390px (a page that already overflowed may not get worse).
    if (vp === "phone" && now.overflow > Math.max(1, base.overflow || 0))
      add(
        "overflow-390",
        k,
        `page is ${now.overflow}px wider than the 390px screen${now.overflowBy ? ` (widest: ${now.overflowBy})` : ""}`,
      );
    // 7b. Core controls at least 24px.
    const baseSmall = new Set((base.smallCore || []).map((s) => s.what));
    for (const s of now.smallCore || [])
      if (!baseSmall.has(s.what))
        add(
          "target-size",
          k,
          `${s.what} is ${s.w}x${s.h}px, under the ${MIN_TARGET}px minimum (WCAG 2.5.8)`,
        );
  }
  // 6. Click paths.
  for (const [k, base] of Object.entries(baseline.paths || {})) {
    const now = sweep.paths?.[k];
    if (!now || !base.reached) continue;
    if (!now.reached) add("teacher-path", k, `no longer reaches its goal: ${now.why || "unknown"}`);
    else if (now.clicks > base.clicks)
      add("teacher-path", k, `takes ${now.clicks} clicks; the baseline is ${base.clicks}`);
  }
  // 7. Keyboard.
  for (const [vp, base] of Object.entries(baseline.keyboard || {})) {
    const now = sweep.keyboard?.[vp];
    if (!now) continue;
    for (const [what, b] of Object.entries(base)) {
      const n = now[what] || {};
      if (b.reachedAt != null && n.reachedAt == null)
        add("keyboard", `home|${vp}`, `${what} is not reached by Tab within ${TAB_CAP} presses`);
      else if (b.focusVisible && n.reachedAt != null && !n.focusVisible)
        add("keyboard", `home|${vp}`, `${what} shows no visible focus indicator`);
    }
  }
  return out;
}

export { key };

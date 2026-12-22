// ACCESS Practice Lab — app entry: router, render loop, shared event handling.
//
// Every URL the previous lab answered still resolves (see parseRoute):
//   /access-practice-lab/<Domain>[/<Level>[/<activity-id | index>]]
//   /access-practice-lab/Model-Test/6-8/<A|B>[/<id>]
//   /access-practice-lab/test/<id>
// New: /tests, /road[/<week>], /family, /passport, /play?ids=…, /tools, and
// ?grades=3-5|6-8 on any URL.
import { brandName, brandTitle, onLanguagePage } from "./brand.js";
import { isTeacherDevice, readAudience } from "./audience.js";
import { installCalmFocus } from "./keep-in-view.js";
import { micDeniedMessage, notePlay, scripts, setComponentsI18n } from "./components.js";
import { earlyCanOpen, earlyGateHTML } from "./early/gate.js";
import { gradeSwitchTarget, mountBackFallback } from "./wayfinding.js";
import { BAND_INFO, EARLY_BANDS, isEarlyBand, normalizeBand } from "./bands.js";
import { namesGradeFocus, normalizeGradeFocus } from "./grade-focus.js";
import { announceGradeFocus } from "./grade-focus-ui.js";
import { availableBands, loadIndex } from "./content.js";
import * as rec from "./recorder.js";
import { syncVoiceMics, voiceMicLevel, voiceMicStopped } from "./voice-mic-stage.js";
import { playRecording, speak, speakSpanish, stop as stopSpeech } from "./speech.js";
import { getPrefs, setPrefs } from "./store.js";
import { DOMAINS as LAB_DOMAINS, contentAreaOfRoute, supportOfTier } from "./lab/meta.js";
import { readLabQuery } from "./lab/query.js";
import { setStudioI18n as setEvidenceUiI18n } from "./evidence-ui.js";
import { LANG_MODES, i18nFor } from "./i18n.js";
import { setItemsI18n } from "./items.js";
import { setStudioI18n as setStudioUiI18n } from "./studio-ui.js";
import { mountShell } from "./shell.js";
import { currentTop } from "./nav.js";
import { mountGloss } from "./glossary.js";
import { registerSaveResume } from "./sync.js";
import { readMathLanguageBridge } from "../../shared/math-language-bridge/v2.js";
import { initStartFresh } from "./reset.js";
import { mountReturnBar } from "./intro/return-bar.js";
import { mountStudioVideo } from "./studio-video-mount.js";
import { installPresentMode, syncPresent } from "./present-mode.js";
import { applyFolds } from "./fold.js";
import { $, announce, ART, bandOfId, BASE, copyText, raw, storage, toHtml } from "./util.js";
import { registerFor } from "./register.js";
import { mayTeach } from "./create/gate.js";
import { familyTourHost } from "./family-tour-host.js";
import { sessionHref, startSession } from "./engagement.js";
import { maybeHydrateBcpssLab } from "./bcpss-hydrate.js";

installCalmFocus(); // a click redraws a panel; it should not also move the page (src/keep-in-view.js)

// Inside a guided experience's live panel (Teacher Tour, family walkthrough) (?frame=1 in an iframe) the lab shows only the activity: no top bar, footer,
// language banner or floating launchers (intro-tour.css, html.is-framed). The class stays for in-frame navigation.
try {
  if (window.self !== window.top && new URLSearchParams(location.search).get("frame") === "1")
    document.documentElement.classList.add("is-framed");
} catch {}

export const BUILD = "2026.11.29.1";
// The home route is the only view in the entry module's static dependency graph. Every secondary route is a
// literal dynamic import so the browser can fetch the learner's chosen destination instead of the entire lab.
// tools/sync-access-shell.mjs versions every literal import and preloads only the static chain; its service worker
// saves the remaining modules in the background so a completed first online visit still prepares the full lab for
// offline use. Aliases intentionally share one loader/cache entry.
const VIEW_LOADERS = {
  // Home pulls in ~90 modules (1 MB): only the home route needs them, and the shell preloads them there (tools/sync-access-shell.mjs).
  home: () => import("./views/home.js"),
  "future-language": () => import("./views/future-language.js"),
  "future-quick": () => import("./views/future-quick.js"),
  learn: () => import("./views/learn.js"),
  reality: () => import("./views/reality.js"),
  exhibition: () => import("./views/exhibition.js"),
  "guided-units": () => import("./views/guided-units.js"),
  journey: () => import("./views/journey.js"),
  path: () => import("./views/path.js"),
  "city-path": () => import("./views/city-path.js"),
  "learning-path": () => import("./views/learning-path.js"),
  scaffold: () => import("./views/scaffold.js"),
  move: () => import("./views/move.js"),
  stories: () => import("./views/stories.js"),
  ladder: () => import("./views/ladder.js"),
  grammar: () => import("./views/grammar.js"),
  puzzles: () => import("./views/puzzles.js"),
  library: () => import("./views/library.js"),
  packs: () => import("./views/packs.js"),
  room: () => import("./views/room.js"),
  activity: () => import("./views/activity.js"),
  "teacher-experience": () => import("./views/teacher-experience.js"),
  "listen-for-clue": () => import("./views/listen-for-clue.js"),
  "domain-lab": () => import("./views/domain-lab.js"),
  // Four-Domain Quest: one school situation played Listen → Speak → Read → Write (src/four-domains/).
  "four-domains": () => import("./views/four-domains.js"),
  test: () => import("./views/test.js"),
  tests: () => import("./views/tests.js"),
  "wida-tests": () => import("./views/wida-tests.js"),
  // English Essentials: the newcomer course, /essentials[/<lesson>|/certificate/<topic>] (src/essentials/).
  essentials: () => import("./views/essentials.js"),
  "wida-test": () => import("./views/wida-test.js"),
  road: () => import("./views/road.js"),
  "ready-plan": () => import("./views/ready-plan.js"),
  family: () => import("./views/family.js"),
  passport: () => import("./views/passport.js"),
  tools: () => import("./views/tools.js"),
  missions: () => import("./views/missions.js"),
  conversation: () => import("./views/conversation.js"),
  construction: () => import("./views/construction.js"),
  evidence: () => import("./views/evidence.js"),
  growth: () => import("./views/growth.js"),
  speak: () => import("./views/speak.js"),
  "task-packs": () => import("./views/task-packs.js"),
  program: () => import("./views/program.js"),
  partner: () => import("./views/partner.js"),
  voice: () => import("./views/voice.js"),
  arena: () => import("./views/arena.js"),
  mentor: () => import("./views/mentor.js"),
  sentences: () => import("./views/sentences.js"),
  wordlab: () => import("./views/wordlab.js"),
  reader: () => import("./views/reader.js"),
  scenarios: () => import("./views/scenarios.js"),
  pairs: () => import("./views/pairs.js"),
  scenes: () => import("./views/scenes.js"),
  city: () => import("./views/city.js"),
  quest: () => import("./views/quest.js"),
  "math-literacy": () => import("./views/math-literacy.js"),
  styleguide: () => import("./views/styleguide.js"),
  supports: () => import("./views/supports.js"),
  newsroom: () => import("./views/newsroom.js"),
  write: () => import("./views/write.js"),
  detective: () => import("./views/detective.js"),
  diagnostic: () => import("./views/diagnostic.js"),
  launch: () => import("./views/launch-studio.js"),
  "lesson-builder": () => import("./views/lesson-builder.js"),
  "snap-a-page": () => import("./views/snap-a-page.js"),
  worlds: () => import("./views/worlds.js"),
  classroom: () => import("./views/classroom.js"),
  // Live captions: student page and the two teacher pages share one module (it reads ctx.route.view).
  captions: () => import("./views/captions.js"),
  "captions-teacher": () => import("./views/captions.js"),
  "captions-family": () => import("./views/captions.js"),
  vocabulary: () => import("./views/vocabulary.js"),
  wordbook: () => import("./vocab-ecosystem/views/wordbook.js"),
  "reading-studio": () => import("./vocab-ecosystem/views/reading-studio.js"),
  "vocabulary-classroom": () => import("./vocab-ecosystem/views/vocab-classroom.js"),
  "vocabulary-esol": () => import("./vocab-ecosystem/views/vocab-esol.js"),
  lingua: () => import("./views/lingua.js"),
  flashcards: () => import("./views/flashcards.js"),
  reading: () => import("./views/reading-room.js"),
  games: () => import("./views/games.js"),
  "publisher-demo": () => import("./views/publisher-demo.js"),
  assess: () => import("./views/assess.js"),
  "reading-path": () => import("./reading-path/view.js"),
  "science-of-reading": () => import("./views/science-of-reading.js"),
  "subject-reading": () => import("./subject-reading/index.js"),
  "vocab-curriculum": () => import("./vocab-curriculum/view.js"),
  "vocab-academy": () => import("./vocab-academy/index.js"),
  "language-studios": () => import("./views/language-studios.js"),
  "access-prep": () => import("./views/access-prep.js"),
  twr: () => import("./views/twr.js"),
  goals: () => import("./views/goals.js"),
  class: () => import("./views/class.js"),
  "class-quiz": () => import("./views/class-quiz.js"),
  "class-teacher": () => import("./views/class-roster.js"),
  early: () => import("./views/early-hub.js"),
  units: () => import("./views/units.js"),
  offline: () => import("./views/offline-packs.js"),
  warmup: () => import("./views/warmup.js"),
  search: () => import("./views/search.js"),
  explore: () => import("./views/explore.js"),
  portfolio: () => import("./views/portfolio.js"),
  collection: () => import("./views/collection.js"),
  start: () => import("./intro/start.js"),
  "practice-together": () => import("./intro/family.js"),
  "family-start": () => import("./intro/family-start.js"),
  students: () => import("./views/students.js"),
  subjects: () => import("./views/subjects.js"),
  "session-done": () => import("./views/session-done.js"),
  set: () => import("./views/set.js"),
  "site-guide": () => import("./intro/site-guide.js"),
  privacy: () => import("./views/privacy.js"),
  accessibility: () => import("./views/accessibility.js"),
  method: () => import("./views/method.js"),
  "book-studio": () => import("./views/book-studio.js"),
  "language-labs": () => import("./views/language-labs.js"),
  communication: () => import("./views/communication.js"),
  adventures: () => import("./views/adventures.js"),
  curiosity: () => import("./views/curiosity.js"),
  museum: () => import("./views/museum.js"),
  "art-museum": () => import("./views/art-museum.js"),
  "daily-discovery": () => import("./views/daily-discovery.js"),
  "language-games": () => import("./views/language-games.js"),
  // Part 2 (docs/part2-integration-map.md): simulations, the experience compiler, the time machine, pathways.
  simulations: () => import("./views/simulations.js"),
  "experience-builder": () => import("./views/experience-builder.js"),
  // A teacher's own word list as four games, kept on the device (docs/language-page/quick-builder.md).
  "quick-builder": () => import("./quick-builder/builder.js"),
  "quick-set": () => import("./quick-builder/play.js"),
  // A lesson a teacher made in the Classroom kit or Topic Studio, carried by its link (docs/language-page/my-lesson.md).
  "my-lesson": () => import("./my-lesson/view.js"),
  "class-quest": () => import("./class-quests/big-screen.js"),
  "activity-studio": () => import("./views/activity-studio.js"),
  do: () => import("./views/do-activity.js"),
  "time-machine": () => import("./views/time-machine.js"),
  demand: () => import("./views/demand.js"),
  "teach-back": () => import("./views/teach-back.js"),
  "claim-check": () => import("./views/claim-check.js"),
  lens: () => import("./views/lens.js"),
  pathways: () => import("./views/pathways.js"),
  "choice-boards": () => import("./views/choice-boards.js"),
  "talk-table": () => import("./views/talk-table.js"),
  "vocab-sets": () => import("./views/vocab-sets.js"),
  bridge: () => import("./platform/views/bridge.js"),
  architect: () => import("./platform/views/architect.js"),
  simulator: () => import("./platform/views/simulator.js"),
  radar: () => import("./platform/views/radar.js"),
  "family-bridge": () => import("./platform/views/familyBridge.js"),
  "skill-arcade": () => import("./platform/views/skillArcade.js"),
  "dialogue-studio": () => import("./platform/views/dialogueStudio.js"),
  "review-spanish": () => import("../../shared/award/views/review-spanish.js"),
  independence: () => import("../../shared/award/views/independence.js"),
  puente: () => import("../../shared/award/views/puente.js"),
  "say-it-right": () => import("../../shared/award/views/say-it-right.js"),
  "talk-worlds": () => import("./talk-city/view.js"),
  "topic-studio": () => import("./topic-studio/view.js"),
  "intonation-mirror": () => import("./intonation/view.js"),
  "labs-sim": () => import("../../shared/award/views/language-labs-sim.js"),
  "language-galaxy": () => import("../../shared/award/views/language-galaxy.js"),
  "lesson-scanner": () => import("../../shared/award/views/lesson-scanner.js"),
  "partner-talk": () => import("../../shared/award/views/partner-talk-live.js"),
  "story-bridge": () => import("../../shared/award/views/supporting-suite.js"),
  "test-rehearsal": () => import("../../shared/award/views/supporting-suite.js"),
  "sentence-lab": () => import("../../shared/award/views/supporting-suite.js"),
  "word-hunt": () => import("./word-hunt/view.js"),
  "growth-story": () => import("../../shared/award/views/supporting-suite.js"),
  efficacy: () => import("../../shared/award/views/efficacy.js"),
  // The Language Page Learning Cycle (docs/language-page/learning-cycle/): /learn-cycle[/<lesson>[/<view>]]
  "learn-cycle": () => import("./views/learn-cycle.js"),
  // Talk with a character: short spoken-practice scenes with authored scripts (no model). /talk-characters[/<scene>]
  "talk-characters": () => import("./views/talk-characters.js"),
  "content-studio": () => import("./views/content-studio.js"),
  "can-do": () => import("./views/can-do.js"),
  // Language Studio (2026-12): Museum, TWR Labs, Teacher Bridge. /museum and /twr stay the Future Language and BCPSS TWR pages.
  "language-museum": () => import("./views/language-museum.js"),
  "twr-labs": () => import("./views/twr-labs.js"),
  // Live Class Mode (docs/language-page/live-class.md): the teacher's setup page, the projected screen and the student page.
  "live-class": () => import("./live-class/setup.js"),
  "live-present": () => import("./live-class/stage.js"),
  "live-join": () => import("./live-class/join.js"),
  "content-bridge": () => import("./views/content-bridge.js"), // not "teacher-*": that substring is behind the teacher password gate
};
const VIEW_ALIASES = {
  sor: "science-of-reading",
  play: "activity",
  mission: "missions",
  "launch-studio": "launch",
  "teacher-launch": "launch",
  "reading-room": "reading",
};
const viewCache = new Map();

export async function loadView(viewName) {
  const key = VIEW_ALIASES[viewName] || viewName;
  if (viewCache.has(key)) return viewCache.get(key);
  const loader = VIEW_LOADERS[key];
  if (!loader) return loadView("home");
  const pending = loader();
  viewCache.set(key, pending);
  try {
    const view = await pending;
    viewCache.set(key, view);
    return view;
  } catch (error) {
    viewCache.delete(key);
    throw error;
  }
}
const DOMAINS = ["Listening", "Reading", "Speaking", "Writing", "Model-Test"];

/** The grade a Path address shows: the one in the link when it belongs to that band, else the band's own. */
const pathGrade = (band, asked) => {
  const own = { "k-1": ["K", "1"], "2-3": ["2-3"], "4-5": ["3-5"], "6-8": ["6-8"] }[band];
  return own.includes(normalizeBand(asked)) ? asked : own.at(-1);
};
export function parseRoute(pathname = location.pathname, search = location.search) {
  const parts = pathname
    .replace(new RegExp(`^${BASE}/?`), "")
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  const q = new URLSearchParams(search);
  const r = {
    view: "home",
    grades: q.get("grades") || q.get("band") || "",
    ...(q.has("gradeFocus") ? { gradeFocus: q.get("gradeFocus") } : {}),
  };
  const [a, b, c, d] = parts;
  if (!a) {
    const mathBridge = readMathLanguageBridge(search);
    return mathBridge ? { ...r, view: "language-studios", mathBridge } : r;
  }
  if (a === "reading-room" || (a === "reading" && b && !/^[ABC]$/i.test(b)))
    return { ...r, view: "reading-room", id: b || "" };
  if (a === "test") return { ...r, view: "test", testId: b || "" };
  // WIDA Practice Tests: /wida-tests?cluster=, /wida-test/<cluster>/<domain|report|booklet|kinder> (src/wida/).
  if (a === "wida-tests") return { ...r, view: "wida-tests", cluster: q.get("cluster") || "" };
  if (a === "essentials")
    return {
      ...r,
      view: a,
      id: b || "",
      sub: c || "",
      skill: q.get("skill") || "",
      q: Object.fromEntries(q),
    };
  if (a === "wida-test") return { ...r, view: "wida-test", cluster: b || "", domain: c || "" };
  if (a === "listen-for-clue") return { ...r, view: a, round: Number(q.get("round") || 0) };
  // Context Lab: /domain-lab[/<Domain>[/<taskId>]] (src/views/domain-lab.js).
  if (a === "domain-lab") return { ...r, view: a, labDomain: b || "", labId: c || "" };
  // Four-Domain Quest: /four-domains[/<questId>[/<stage>]] (src/views/four-domains.js).
  if (a === "four-domains") return { ...r, view: a, id: b || "", stage: c || "" };
  // Access Prep skill builders: /access-prep/<skill>/<set> (src/prep/view.js); /access-prep alone is the hub.
  if (a === "access-prep")
    return { ...r, view: a, id: b || "", setId: c || "", tab: q.get("tab") || "" };
  // TWR: /twr, /twr/<strategy>, /twr/<strategy>/<set> (src/views/twr.js, src/twr/view.js).
  if (a === "twr") return { ...r, view: a, id: b || "", setId: c || "" };
  if (
    [
      "goals",
      "demand",
      "teach-back",
      "claim-check",
      "lens",
      "content-studio",
      "can-do",
      "language-museum",
      "twr-labs",
      "content-bridge",
    ].includes(a)
  )
    return { ...r, view: a, id: b || "" };
  if (a === "worlds") {
    return {
      ...r,
      view: "worlds",
      id: b || "",
      worldId: b || "",
      missionId: c || "",
      tab: q.get("tab") || "",
    };
  }
  if (a === "language-games") return { ...r, view: a, id: b || "", chapter: c || "" };
  // /simulations/<mission>[/<part>], /experience-builder[/<id>], /time-machine[/<tab>], /pathways/<id>[/<stage>]
  // /activity-studio[/new|/mine|/sample|/<id>] (the teacher studio) and /do/<id> (a published student activity).
  if (a === "my-lesson") return { ...r, view: a, id: b === "board" ? b : "" };
  if (a === "quick-builder" || a === "quick-set")
    return { ...r, view: a, id: b || "", sub: c || "" };
  // Bridge City: /path/<k-1|2-3|4-5|6-8>[/<episode or room>[/<id>]] (src/views/city-path.js). Bare /path is My Language Path.
  if (a === "path" && /^(?:k-1|2-3|4-5|6-8)$/.test(b || ""))
    return {
      ...r,
      grades: pathGrade(b, r.grades),
      view: "city-path",
      band: b,
      room: c || "",
      id: d || "",
    };
  if (a === "learning-path") return { ...r, view: a };
  if (a === "teacher-experience") return { ...r, view: a, id: b || "" };
  if (a === "activity-studio" || a === "do")
    return { ...r, view: a, id: b || "", sub: c || "", q: Object.fromEntries(q) };
  if (["simulations", "experience-builder", "time-machine", "pathways"].includes(a))
    return {
      ...r,
      view: a,
      id: b || "",
      sub: c || "",
      tab: q.get("tab") || "",
      q: Object.fromEntries(q),
    };
  if (a === "language-studios")
    return { ...r, view: a, id: b || "", mathBridge: readMathLanguageBridge(search) };
  if (a === "reading-path") return { ...r, view: a, id: b || "", sub: c || "" };
  if (a === "packs") return { ...r, view: a, id: b || "" };
  if (a === "program") return { ...r, view: "program", id: b || "" };
  if (a === "strategies") return { ...r, view: "program", id: "strategies" };
  if (a === "live-class") return { ...r, view: b === "present" ? "live-present" : a };
  if (a === "live-join") return { ...r, view: a };
  if (a === "live") return { ...r, view: "program", id: "live" };
  if (a === "partner") return { ...r, view: "partner" };
  if (a === "task-packs") return { ...r, view: "task-packs", id: b || "", sub: c || "" };
  if (a === "vocab-sets") return { ...r, view: "vocab-sets", id: b || "", sub: c || "" };
  if (a === "print-studio")
    return { ...r, view: "book-studio", id: "templates", sub: "", printStudio: true };
  if (a === "learn-cycle")
    return { ...r, view: a, id: b || "", sub: c || "", q: Object.fromEntries(q) };
  if (a === "science-of-reading" && b === "lesson")
    return { ...r, view: a, id: "lesson", lessonId: c || "" };
  if (a === "science-of-reading" && b === "subject-reading")
    return { ...r, view: "subject-reading", id: c || "" };
  if (a === "subject-reading") return { ...r, view: "subject-reading", id: b || "" };
  if (a === "vocab-curriculum")
    return { ...r, view: "vocab-curriculum", id: b || "", lessonId: c || "" };
  // Vocabulary ecosystem: My Living Dictionary, Reading Studio and the two teacher programs.
  // The classroom program lives at /vocabulary-classroom: any path containing "teacher" is behind the
  // teacher password (functions/_lib/teacher-surface.js). /vocabulary-teachers, its first URL, still opens it.
  if (a === "vocabulary-teachers") return { ...r, view: "vocabulary-classroom", id: b || "" };
  if (["wordbook", "reading-studio", "vocabulary-classroom", "vocabulary-esol"].includes(a))
    return { ...r, view: a, id: b || "" };
  // Vocabulary Academy: /vocabulary-academy[/…]; src/vocab-academy/router.js does the sub-routing from `path`.
  if (a === "vocabulary-academy")
    return { ...r, view: "vocab-academy", path: parts.slice(1), q: Object.fromEntries(q) };
  if (a === "vocabulary" && b === "mastery")
    return { ...r, view: "vocab-curriculum", id: c || "", lessonId: d || "" };
  if (a === "future-language" && b === "quick")
    return { ...r, view: "future-quick", pick: q.get("pick") || "" };
  if (a === "future-language")
    return {
      ...r,
      view: "future-language",
      system: b || "",
      id: c || "",
      missionId: c || "",
      tab: q.get("tab") || "",
      door: q.get("door") || "",
      tier: q.get("tier") || "",
      show: q.get("show") || "",
      find: { skill: q.get("skill"), time: q.get("time"), subject: q.get("subject") },
    };
  if (a === "grammar") return { ...r, view: a, id: b || "", sub: c || "" };
  if (
    [
      "learn",
      "reality",
      "exhibition",
      "tests",
      "family",
      "passport",
      "tools",
      "library",
      "missions",
      "mission",
      "conversation",
      "construction",
      "evidence",
      "growth",
      "speak",
      "task-packs",
      "write",
      "detective",
      "launch",
      "launch-studio",
      "teacher-launch",
      "lesson-builder",
      "classroom",
      "vocabulary",
      "lingua",
      "flashcards",
      "stories",
      "ladder",
      "puzzles",
      "publisher-demo",
      "games",
      "assess",
      "path",
      "scaffold",
      "move",
      "science-of-reading",
      "language-studios",
      "sor",
      "early",
      "reader",
      "access-prep",
      "ready-plan",
      "explore",
      "language-labs",
      "communication",
      "choice-boards",
      "talk-table",
      "bridge",
      "architect",
      "simulator",
      "radar",
      "family-bridge",
      "skill-arcade",
      "dialogue-studio",
      "review-spanish",
      "independence",
      "puente",
      "say-it-right",
      "talk-worlds",
      "labs-sim",
      "language-galaxy",
      "lesson-scanner",
      "partner-talk",
      "story-bridge",
      "test-rehearsal",
      "sentence-lab",
      "word-hunt",
      "growth-story",
      "efficacy",
      "topic-studio",
      "intonation-mirror",
    ].includes(a)
  ) {
    return {
      ...r,
      view: a,
      id: b || "",
      missionId: b || "",
      scenarioId: b || "",
      tab: q.get("tab") || "",
    };
  }
  if (a === "snap-a-page") return { ...r, view: a };
  if (a === "captions")
    return {
      ...r,
      view:
        b === "teacher"
          ? "captions-teacher"
          : b === "family-message"
            ? "captions-family"
            : "captions",
      id: b || "",
    };
  if (a === "class")
    return {
      ...r,
      view:
        b === "quiz"
          ? "class-quiz"
          : b === "quest"
            ? "class-quest"
            : b === "teacher"
              ? "class-teacher"
              : "class",
      id: b || "",
    };
  if (a === "start")
    return {
      ...r,
      view: "start",
      id: b || "",
      stop: q.get("stop") || "",
      focus: q.get("focus") || "",
      part: q.get("part") || "",
      goal: q.get("goal") || "",
      skill: q.get("skill") || "",
      support: q.get("support") || "",
    };
  if (a === "family-start") return { ...r, view: "family-start", pick: q.get("pick") || "" };
  if (a === "subjects") return { ...r, view: "subjects", id: b || "" };
  if (a === "students")
    return {
      ...r,
      view: "students",
      pick: q.get("pick") || "",
      skill: q.get("skill") || "",
      support: q.get("support") || "",
    };
  if (a === "practice-together")
    return { ...r, view: "practice-together", id: b || "", step: q.get("step") || "" };
  if (a === "privacy" || a === "accessibility") return { ...r, view: a };
  if (a === "method") return { ...r, view: "method" };
  if (a === "site-guide")
    return {
      ...r,
      view: "site-guide",
      id: b || "",
      audience: q.get("for") || "",
      q: q.get("q") || "",
    };
  if (a === "arena") return { ...r, view: "arena", id: b || "" };
  if (a === "talk-characters") return { ...r, view: "talk-characters", id: b || "" };
  if (a === "mentor") return { ...r, view: "mentor", id: b || "", sub: c || "" };
  if (a === "sentences") return { ...r, view: "sentences", id: b || "", sub: c || "" };
  if (a === "voice")
    return { ...r, view: "voice", id: b || "", sub: c || "", tab: q.get("tab") || "" };
  if (a === "wordlab") return { ...r, view: "wordlab", id: b || "", sub: c || "" };
  if (a === "scenarios") return { ...r, view: "scenarios", id: b || "" };
  if (a === "pairs" || a === "scenes") return { ...r, view: a, id: "" };
  if (a === "city") return { ...r, view: "city", id: b || "", missionId: c || "" };
  if (a === "quest") return { ...r, view: "quest", id: b || "", sub: c || "" };
  // Math Literacy Studio (teachers): /math-literacy[/teach|create|support|search|skill/<id>|resource/<id>/<type>|learn/<id>/<engine>|play/<id>/<game>|tool/<id>|family/<id>|progressions|collections|guide]
  if (a === "math-literacy")
    return { ...r, view: "math-literacy", id: b || "", sub: c || "", sub2: d || "" };
  if (a === "styleguide") return { ...r, view: "styleguide", id: "" };
  if (a === "supports") return { ...r, view: "supports", id: "" };
  if (a === "newsroom") return { ...r, view: "newsroom", id: b || "", tab: q.get("step") || "" };
  if (a === "warmup") return { ...r, view: "warmup", id: b || "", date: q.get("date") || "" };
  if (a === "search")
    return {
      ...r,
      view: "search",
      id: b || "",
      q: q.get("q") || "",
      kind: q.get("kind") || "",
      all: q.get("all") || "",
    };
  if (a === "adventures")
    return {
      ...r,
      view: "adventures",
      id: b || "",
      worldId: b || "",
      missionId: c || "",
      scene: q.get("scene") || "",
    };
  if (a === "daily-discovery")
    return {
      ...r,
      grades: q.has("choose") && !q.get("grades") ? "" : r.grades,
      view: "daily-discovery",
      id: b || "",
    };
  if (a === "art-museum")
    return {
      ...r,
      view: "art-museum",
      id: b || "",
      sub: c || "",
      tab: q.get("task") || "",
      step: q.get("step") || "",
    };
  if (a === "museum")
    return {
      ...r,
      grades: q.has("choose") && !q.get("grades") ? "" : r.grades,
      view: "museum",
      id: b || "",
    };
  if (a === "curiosity")
    return { ...r, view: "curiosity", id: b || "", sub: c || "", q: Object.fromEntries(q) };
  if (a === "book-studio") return { ...r, view: "book-studio", id: b || "", sub: c || "" };
  if (a === "portfolio") return { ...r, view: "portfolio", id: b || "", mode: q.get("view") || "" };
  if (a === "collection") return { ...r, view: "collection", id: b || "" };
  if (a === "offline") return { ...r, view: "offline" };
  if (a === "units" || a === "guided-units")
    return { ...r, view: a, id: b || "", sub: c || "", tab: q.get("tab") || "" };
  if (a === "journey") return { ...r, view: "journey", id: b || "", rest: parts.slice(1) };
  if (a === "diagnostic") return { ...r, view: "diagnostic", domain: b || "" };
  if (a === "road") return { ...r, view: "road", week: Number(b) || 0 };
  if (a === "play")
    return {
      ...r,
      view: "play",
      ids: (q.get("ids") || "").split(",").filter(Boolean),
      index: Number(q.get("i")) || 0,
      title: q.get("t") || "",
      sessionId: q.get("sid") || "",
      set: q.get("set") === "1",
    };
  // A shared practice set and its completion code (/set?v=1&ids=…, /set/done?…): src/views/set.js.
  if (a === "set") return { ...r, view: "set", id: b || "" };
  if (a === "session-done")
    return { ...r, view: "session-done", sessionId: b || q.get("sid") || "" };
  const domain = DOMAINS.find((dom) => dom.toLowerCase() === a.toLowerCase());
  if (!domain) return { ...r, notFound: true };
  if (domain === "Model-Test") {
    const level = b && c ? `${b}-${c}` : "";
    return d
      ? { ...r, view: "activity", domain, level, id: d }
      : { ...r, view: "room", domain, level };
  }
  if (c) return { ...r, view: "activity", domain, level: b, id: c };
  return { ...r, view: "room", domain, level: b || "" };
}

// Pages under the lab that are real files, not app routes: a click on a link to one is a normal navigation.
// Keep this list in step with functions/access-practice-lab/[[path]].js and the shell rule in sw.js.
const STATIC_PAGES = [
  "printables/",
  "videos/",
  "family-tour",
  "audio-practice/",
  "arcade",
  "future-language/worldquest",
  "living-evidence",
  "prototypes/",
];
export const isStaticPage = (pathname) =>
  STATIC_PAGES.some((p) => pathname.startsWith(`${BASE}/${p}`));

/**
 * A deploy renames the lab's code files, so a tab opened before it asks for files that are gone and the next activity
 * cannot open. Loading the address again brings the current version. At most once a minute, so a real outage still
 * shows the error page instead of reloading forever.
 */
function reloadForNewBuild(error) {
  if (navigator.onLine === false) return false;
  if (
    !/dynamically imported module|importing a module script failed|error loading dynamically/i.test(
      String(error?.message),
    )
  )
    return false;
  const key = "lab:new-build-reload";
  try {
    if (Date.now() - Number(sessionStorage.getItem(key) || 0) < 60000) return false;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

const app = {
  route: null,
  band: "6-8",
  bands: ["6-8"],
  prefs: getPrefs(),
  view: null,
  rendering: 0,
  location: "",
};

export const ctx = {
  get route() {
    return app.route;
  },
  get band() {
    return app.band;
  },
  get bands() {
    return app.bands;
  },
  get prefs() {
    return app.prefs;
  },
  setPrefs(patch) {
    app.prefs = setPrefs(patch);
    return app.prefs;
  },
  navigate,
  rerender: () => render({ keepFocus: true }),
  setBand(band) {
    if (!app.bands.includes(band) || band === app.band) return;
    app.band = band;
    app.prefs = setPrefs({ band });
    {
      const g = band.replace("-", "–");
      announce(i18nFor(ctx).S(`Showing ${g} practice.`, `Mostrando la práctica de ${g}.`));
    }
  },
};

function resolveBand(route) {
  const asked = normalizeBand(route.grades);
  if (route.view === "early") {
    const supported = EARLY_BANDS.filter((band) => app.bands.includes(band));
    if (supported.includes(asked)) return asked;
    const remembered = app.prefs.band;
    if (!asked && supported.includes(remembered)) return remembered;
    return supported.includes("2-3") ? "2-3" : supported.at(-1) || app.bands[0];
  }
  if (asked && app.bands.includes(asked)) return asked;
  if (route.view === "activity" && route.id && !/^\d+$/.test(route.id)) return bandOfId(route.id);
  if (route.domain === "Model-Test") return "6-8";
  if (app.prefs.band && app.bands.includes(app.prefs.band)) return app.prefs.band;
  return app.bands.includes("6-8") ? "6-8" : app.bands[0];
}

// `replace` rewrites the current history entry (a mode change on the same page: grade, language, support level).
// `inPlace` re-renders the same page without the loading blank, the scroll to the top or the entrance animation;
// it is for changes the learner makes on the page they are reading, never for moving to another page.
// `keepScroll` is for a link that only changes the query of the page already open (a skill, support level or grade chip
// that redraws the shelf below it): it adds a history entry like a new page would, but redraws where the learner is.
export function navigate(path, { replace = false, inPlace = false, keepScroll = false } = {}) {
  const url = new URL(path, location.origin);
  if (onLanguagePage() && (url.pathname === `${BASE}/` || url.pathname === BASE)) {
    url.pathname = "/";
  }
  const here = location.pathname + location.search;
  const target = url.pathname + url.search;
  if (target === here && !replace) return render({ keepFocus: false });
  // A link to the page the learner just came from (Back to hub, breadcrumb, Home) is Back, not a new page.
  // Pushing it would stack A > B > A, so Back would bounce between the two and never leave them.
  if (!replace && !url.hash && history.state?.from === target && history.length > 1)
    return history.back();
  // Remember where the learner was on this page so Back returns them there, not to the top.
  if (!replace) history.replaceState({ ...history.state, scrollY: window.scrollY }, "");
  history[replace ? "replaceState" : "pushState"](
    replace ? { ...history.state } : { from: here },
    "",
    target + url.hash,
  );
  if (inPlace || keepScroll) return render({ keepFocus: true, inPlace: true });
  // Moving between Museum pages (door, room, lobby) zooms through a View Transition where the browser has one.
  // Reduced motion, or no support, gets the plain render: same result, no animation.
  const museumMove =
    /\/museum(\/|$)/.test(here.split("?")[0]) || /\/museum(\/|$)/.test(url.pathname);
  // Bridge City (flag memorable_polish sets data-bc-vt) slides city, district and episode the same way, and never under calm motion.
  const cityMove =
    document.documentElement.dataset.bcVt === "on" &&
    !document.documentElement.hasAttribute("data-a11y-motion") &&
    (/\/path\/(k-1|2-3|4-5|6-8)(\/|$)/.test(here.split("?")[0]) ||
      /\/path\/(k-1|2-3|4-5|6-8)(\/|$)/.test(url.pathname));
  if (
    (museumMove || cityMove) &&
    typeof document.startViewTransition === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    const vtClass = museumMove ? "lm-vt" : "bc-vt";
    document.documentElement.classList.add(vtClass);
    const vt = document.startViewTransition(() => render({ keepFocus: false, scroll: true }));
    const done = () => document.documentElement.classList.remove(vtClass);
    vt.finished.then(done, done);
    return vt.updateCallbackDone.catch(() => {});
  }
  return render({ keepFocus: false, scroll: true });
}

function focusKey(el) {
  if (!el || el === document.body) return null;
  if (el.matches?.("[data-mode]")) return `[data-mode][value="${CSS.escape(el.value)}"]`;
  for (const attr of [
    "data-ans-sort",
    "data-ans-move",
    "data-ans-hot",
    "data-ans-cloze",
    "data-listen",
    "data-rec-start",
    "data-rec-stop",
    "data-rate",
    "data-set-band",
    "data-grade-focus",
    "data-lang",
    "data-selfcheck",
    "data-tab-key",
    "data-check",
    "data-retry",
    "data-check-writing",
    "data-save-speaking",
    "data-stop-audio",
    "data-rr-action",
    "data-rr-answer",
  ]) {
    if (el.hasAttribute?.(attr)) {
      const extra = el.dataset.cat || el.dataset.dir || el.dataset.rate || "";
      return `[${attr}="${CSS.escape(el.getAttribute(attr))}"]${extra ? `[data-${el.dataset.cat ? "cat" : el.dataset.dir ? "dir" : "rate"}="${CSS.escape(extra)}"]` : ""}`;
    }
  }
  // Any other control the studios render: key it by its first data-* attribute (and value) so keyboard
  // and screen-reader users keep their place after a re-render instead of landing on <body>.
  const dataAttr = [...(el.attributes || [])].find(
    (a) => a.name.startsWith("data-") && !["data-nsr-ignore", "data-stage"].includes(a.name),
  );
  if (dataAttr && el.matches?.("button, input, select, textarea, a")) {
    const value = dataAttr.value
      ? `[${dataAttr.name}="${CSS.escape(dataAttr.value)}"]`
      : `[${dataAttr.name}]`;
    if (document.querySelectorAll(value).length === 1) return value;
  }
  if (el.name && el.value != null && (el.type === "radio" || el.type === "checkbox"))
    return `input[name="${CSS.escape(el.name)}"][value="${CSS.escape(el.value)}"]`;
  if (el.id) return `#${CSS.escape(el.id)}`;
  return null;
}

async function render({
  keepFocus = false,
  scroll = false,
  restoreY = null,
  inPlace = false,
} = {}) {
  const token = ++app.rendering;
  const route = parseRoute();
  // Normalize case-insensitive domain paths (/listening -> /Listening, etc.) in the address bar.
  if (route.domain) {
    const segs = location.pathname
      .replace(new RegExp(`^${BASE}/?`), "")
      .split("/")
      .filter(Boolean);
    if (
      segs[0] &&
      segs[0] !== route.domain &&
      segs[0].toLowerCase() === route.domain.toLowerCase()
    ) {
      segs[0] = route.domain;
      history.replaceState(
        history.state,
        "",
        `${BASE}/${segs.join("/")}${location.search}${location.hash}`,
      );
    }
  }
  // The old Practice Together walkthrough is retired: every family entry point opens the one Family Tour.
  if (route.view === "practice-together" && familyTourHost()) {
    location.replace(`${BASE}/family-tour/?grades=${normalizeBand(route.grades) || app.band}`);
    return;
  }
  const locationKey = location.pathname + location.search;
  const routeChanged = app.location !== locationKey;
  if (routeChanged) {
    try {
      app.view?.unmount?.();
    } catch {}
    stopSpeech();
    rec.stop();
    app.location = locationKey;
  }
  // Restore/import/clear actions may replace preferences outside this module.
  app.prefs = getPrefs();
  document.documentElement.style.removeProperty("--lab-scale"); // back to the size set in ds.css
  // ?lang= and ?support= make any link a complete starting point; they are remembered like ?grades= is, so a
  // refresh (or a link without them) keeps the learner's choice. Game support is read again in views/games.js.
  {
    const ask = readLabQuery(location.search);
    const patch = {};
    if (ask.lang && ask.lang !== app.prefs.lang)
      Object.assign(patch, { lang: ask.lang, langChosen: true });
    if (ask.tier && route.view !== "games")
      patch.tiers = Object.fromEntries(LAB_DOMAINS.map((d) => [d, supportOfTier(ask.tier)]));
    if (Object.keys(patch).length) app.prefs = setPrefs(patch);
  }
  app.route = route;
  // The task's WIDA content area decides which tools belong on screen (the Math Workbench is for LoMA only).
  document.documentElement.dataset.widaContentArea = contentAreaOfRoute(route);
  app.band = resolveBand(route);
  if (route.view === "early" && BAND_INFO[app.band] && normalizeBand(route.grades) !== app.band) {
    const url = new URL(location.href);
    url.searchParams.set("grades", BAND_INFO[app.band].picker);
    history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
    route.grades = BAND_INFO[app.band].picker;
  }
  // Shared builders (components, items, studio and evidence UI) read the language from here, once per render.
  const I = i18nFor(ctx);
  setComponentsI18n(I);
  setItemsI18n(I);
  setStudioUiI18n(I);
  setEvidenceUiI18n(I);
  if (route.grades && normalizeBand(route.grades) === app.band && app.prefs.band !== app.band)
    app.prefs = setPrefs({ band: app.band });
  // A shared link may name a grade focus (?gradeFocus=7, or =all); it is remembered like ?grades=.
  if (
    namesGradeFocus(route.gradeFocus) &&
    normalizeGradeFocus(route.gradeFocus) !== app.prefs.gradeFocus
  )
    app.prefs = setPrefs({ gradeFocus: normalizeGradeFocus(route.gradeFocus) });
  const root = $("#app");
  // A lazy route can take more than one frame on a cold cache. Remove the previous screen
  // immediately so assistive technology and automation never mistake stale content for the
  // destination, and expose a small, deterministic loading state until the view is ready.
  const swapPage = routeChanged && app.rendered && !inPlace;
  if (swapPage) {
    // Go to the top before the old screen is swapped out, so the page never collapses under a scrolled
    // window and then jumps a second time when the new screen arrives.
    if (scroll && restoreY == null) window.scrollTo({ top: 0, behavior: "instant" });
    root.setAttribute("aria-busy", "true");
    const loadingText = i18nFor(ctx).S("Loading…", "Cargando…");
    // The drawn bridge loads only on the Bridge City route, so it is not preloaded on every page.
    if (document.documentElement.dataset.bcVt === "on" && route.view === "city-path") {
      const { storyLoadingHTML } = await import("./bridge-city/loading.js");
      root.innerHTML = storyLoadingHTML(loadingText);
    } else {
      root.innerHTML = `<div class="panel route-loading" role="status"><p>${loadingText}</p></div>`;
    }
  }
  const fk = keepFocus ? focusKey(document.activeElement) : null;
  let out;
  let view;
  try {
    // Grades K-3 have their own home and player; rooms built for grades 3-8 say so instead of showing older
    // children's content under a K-3 label (src/early/gate.js).
    // Home with no ?grades= is the grade chooser (views/home.js), whatever band this device last used.
    const chooser = route.view === "home" && !route.grades;
    const gated = !chooser && isEarlyBand(app.band) && !earlyCanOpen(route);
    view = gated
      ? { render: (c) => earlyGateHTML(c, i18nFor(c)) }
      : await loadView(
          isEarlyBand(app.band) &&
            ((route.view === "home" && !chooser) || (route.view === "family" && !route.id))
            ? "early"
            : route.view,
        );
    if (token !== app.rendering) return;
    if (view !== app.view) {
      stopSpeech();
      rec.stop();
    }
    app.view = view;
    out = await view.render(ctx);
  } catch (error) {
    if (token === app.rendering && reloadForNewBuild(error)) return;
    console.error("[access-lab]", error);
    view = (await loadView("home").catch(() => null)) || {};
    app.view = view;
    out = {
      title: "Something went wrong",
      html: raw(
        `<section class="panel error-panel empty-state"><img src="${ART}/empty.svg" width="480" height="300" alt="" /><h1>We could not load this page.</h1><p>Check your internet connection, then try again.</p>${navigator.onLine === false ? `<p>You are offline, and this page is not saved on this device. / Estás sin internet y esta página no está guardada en este dispositivo.</p><p><a class="btn btn-primary" href="${BASE}/offline">My offline packs / Mis paquetes sin internet</a></p>` : ""}<p><a class="btn btn-primary" href="${BASE}/">Go to the lab home</a></p></section>`,
      ),
    };
  }
  if (token !== app.rendering) return;
  root.innerHTML = toHtml(out.html);
  root.removeAttribute("aria-busy");
  // A route listed in data/studio-videos.json gets its video card; every other route does nothing here.
  void mountStudioVideo(root, location.pathname, () => token === app.rendering);
  syncPresent();
  app.rendered = true;
  // Shared links carry their grade context into a fresh browser.
  for (const link of root.querySelectorAll("a[href]")) {
    // A same-page anchor (#section) stays bare: adding ?grades= would turn it into a reload of this page.
    if (link.getAttribute("href").startsWith("#")) continue;
    const url = new URL(link.href, location.href);
    if (
      url.origin !== location.origin ||
      !url.pathname.startsWith(`${BASE}/`) ||
      /\.[a-z0-9]+$/i.test(url.pathname) ||
      isStaticPage(url.pathname)
    )
      continue;
    // The home link stays bare so returning home always opens the grade chooser.
    if (
      !url.searchParams.has("grades") &&
      !url.searchParams.has("choose") &&
      url.pathname !== `${BASE}/`
    )
      url.searchParams.set("grades", app.band);
    const mode = new URLSearchParams(location.search).get("mode");
    if (mode && !url.searchParams.has("mode")) url.searchParams.set("mode", mode);
    link.href = url.pathname + url.search + url.hash;
  }
  document.title = brandTitle(out.title);
  document.body.dataset.labView = route.view;
  // A view may ask for activity chrome: brand, one language control and the page's own return link.
  if (out.chrome === "activity" || out.chrome === "stage")
    document.body.dataset.labChrome = out.chrome;
  else delete document.body.dataset.labChrome;
  document.body.dataset.labBand = app.band;
  document.body.dataset.labRegister = registerFor(route.view);
  mountShell(ctx);
  refinePlatformBar(route);
  mountReturnBar(ctx);
  mountBackFallback(root, route, i18nFor(ctx));
  mountCreateEntry(route);
  mountPageDownload(root, route);
  view.mount?.(root, ctx);
  void import("./my-level-strip.js").then(
    ({ mountLevelStrip }) => token === app.rendering && mountLevelStrip(root, i18nFor(ctx), route),
  );
  // Bridge City word hunt (flag memorable_hidden_words): its own layer beside the activity, never inside it. Off: nothing loads.
  if (route.view === "activity")
    void import("./bridge-city/load.js")
      .then(
        async (l) =>
          (await l.momentFlags(location.search)).memorable_hidden_words &&
          token === app.rendering &&
          (await import("./bridge-city/hidden-ui.js")).mountHidden(root, ctx),
      )
      .catch(() => {});
  syncVoiceMics(root);
  mountTeacherLayer(root, route, () => token === app.rendering);
  if (
    !document.body.dataset.labChrome &&
    !document.documentElement.classList.contains("is-framed") &&
    window === window.top &&
    /^(?:thelanguagepage\.com|www\.thelanguagepage\.com|localhost|127\.0\.0\.1)$/.test(
      location.hostname,
    )
  ) {
    void import("/lp/assets/luma/entry.js")
      .then(({ lumaEntry }) => {
        if (token !== app.rendering) return;
        const entry = lumaEntry(location.pathname, { lang: app.prefs.lang, grades: route.grades });
        if (!entry) return;
        // The Future Language Lab keeps one quiet row of links on its front page. Its other pages stay on the task.
        const foot = route.view === "future-language" ? root.querySelector(".fl-foot") : null;
        if (route.view === "future-language") {
          if (foot) {
            const quiet = document.createElement("a");
            quiet.dataset.lumaHandoff = "";
            quiet.href = entry.href;
            quiet.textContent = app.prefs.lang === "es" ? entry.es : entry.en;
            foot.append(quiet);
          }
          return;
        }
        const container = document.createElement("p");
        const link = document.createElement("a");
        link.className = "btn";
        link.dataset.lumaHandoff = "";
        link.href = entry.href;
        link.textContent = app.prefs.lang === "es" ? entry.es : entry.en;
        container.append(link);
        // On the grade-choice home the link belongs under the grades, not in a grid column of its own beside the title.
        const gradeColumn = route.view === "home" && root.querySelector(".lph-choose #lphFront");
        const near =
          route.view === "family-start"
            ? root.querySelector(".fs-more-list")
            : route.view === "home"
              ? gradeColumn || root.querySelector("#lphFront, .ll-hero")
              : null;
        const page = gradeColumn || root.querySelector(":scope > .stu-page");
        // On the student pages it is a plain line; elsewhere it keeps its card.
        if (!page) container.className = "panel";
        if (near && route.view === "family-start") near.append(container);
        else if (page) page.append(container);
        else if (near) near.after(container);
        else root.append(container);
      })
      .catch(() => {});
  }
  void import("./scaffold/baseline.js").then((m) => m.enable()).catch(() => {});
  void maybeHydrateBcpssLab(root);
  applyFolds(root);
  if (fk) {
    const target =
      root.querySelector(fk) ||
      (inPlace ? document.querySelector(fk) : null) ||
      root.querySelector(".feedback, .saved-note") ||
      root.querySelector("[data-check]") ||
      root.querySelector("h1");
    if (target && !target.matches("button, input, select, textarea, a[href]")) target.tabIndex = -1;
    target?.focus({ preventScroll: true });
    // New feedback that renders below the screen is moved up just enough to read; nothing else scrolls.
    const note = target?.matches(".feedback, .saved-note")
      ? target
      : fk.startsWith("[data-check")
        ? root.querySelector(".feedback, .saved-note")
        : null;
    const box = note?.getBoundingClientRect();
    if (box && box.top > 0 && box.bottom > innerHeight)
      note.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
  } else if (!keepFocus) {
    const hashTarget =
      scroll && location.hash
        ? document.getElementById(decodeURIComponent(location.hash.slice(1)))
        : null;
    if (restoreY != null) window.scrollTo({ top: restoreY, behavior: "instant" });
    else if (hashTarget) hashTarget.scrollIntoView({ block: "start" });
    else if (scroll) window.scrollTo({ top: 0, behavior: "instant" });
    // Inside a guide's activity frame, focusing the heading on load would pull the page's focus into the frame.
    const framed = document.documentElement.classList.contains("is-framed");
    // A view can name what a keyboard user should meet first ([data-focus-first]: the home page's Start Here cards
    // sit above its heading); otherwise the heading.
    if (!framed || document.hasFocus())
      (root.querySelector("[data-focus-first]") || root.querySelector("h1"))?.focus({
        preventScroll: true,
      });
  }
}

// Keep the workspace role/L1 bar aligned with the active audience in the header and compact on phones.
let roleManuallyPicked = false;
function refinePlatformBar(route) {
  const bar = document.getElementById("tlpControlBar");
  if (!bar) return;
  if (!bar.dataset.roleClickBound) {
    bar.dataset.roleClickBound = "1";
    bar.addEventListener(
      "click",
      (e) => {
        if (e.target.closest?.("[data-tlp-role-btn]")) roleManuallyPicked = true;
      },
      true,
    );
  }
  // Prevent contradictory active state: Row 1 shows Students active while Row 2 highlights Teacher.
  const top = currentTop(route);
  // Only when no hub door was remembered: a visitor who came through the Teacher or Family door keeps that role on
  // student pages (src/platform/role.js: switch choice, then door, then Student; tools/access-role-default-e2e.mjs).
  const doorRole = ["teacher", "family"].includes(readAudience());
  if (
    !roleManuallyPicked &&
    !doorRole &&
    top === "students" &&
    registerFor(route?.view) === "student"
  ) {
    const teacherBtn = bar.querySelector('[data-tlp-role-btn="teacher"]');
    const studentBtn = bar.querySelector('[data-tlp-role-btn="student"]');
    if (teacherBtn?.getAttribute("aria-pressed") === "true" && studentBtn) {
      bar.querySelectorAll("[data-tlp-role-btn]").forEach((btn) => {
        btn.setAttribute("aria-pressed", btn === studentBtn ? "true" : "false");
      });
      document.documentElement.dataset.tlpRole = "student";
    }
  }
  // Mobile collapsible toggle so phones don't stack extra rows above <h1>.
  if (!bar.querySelector(".tlp-bar-toggle")) {
    const activeRole =
      bar.querySelector('[data-tlp-role-btn][aria-pressed="true"]')?.textContent?.trim() ||
      "Student";
    const l1Select = bar.querySelector("#tlpGlobalL1");
    const activeL1 = l1Select?.selectedOptions?.[0]?.textContent?.trim() || "ES";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "tlp-bar-toggle";
    toggle.setAttribute("aria-expanded", bar.classList.contains("is-expanded") ? "true" : "false");
    toggle.textContent = `${activeRole} · L1: ${activeL1}`;
    toggle.addEventListener("click", () => {
      const open = bar.classList.toggle("is-expanded");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    bar.prepend(toggle);
  }
}

// Run live (src/live-class/) and the Presenter Toolkit (src/presenter/): teacher devices only, and each stays dark until
// its flag is on.
function mountTeacherLayer(root, route, alive) {
  if (!isTeacherDevice()) return;
  const I = i18nFor(ctx);
  void import("./live-class/entry.js")
    .then((m) => m.mountRunLive(root, route, I, app.band, alive))
    .catch(() => {});
  void import("./presenter/entry.js")
    .then((m) => m.mountPresenter(root, route, I, alive))
    .catch((err) => console.warn("[presenter] not available", err));
}

// Print, Word and PDF for every lesson and skill page (src/download/mount.js). Loaded after the page paints.
function mountPageDownload(root, route) {
  void import("./download/mount.js")
    .then((m) => (app.route === route ? m.mountPageDownload(root, ctx, route) : null))
    .catch((err) => console.warn("[download] not available", err));
}

// Project Studio: the Create button and packet chip in the header, teacher devices only (src/create/, CREATE.md).
function mountCreateEntry(route) {
  if (!mayTeach()) {
    for (const el of document.querySelectorAll("[data-create]")) el.remove();
    return;
  }
  const I = i18nFor(ctx);
  void import("./create/launcher.js")
    .then((m) => m.mountCreate({ route, S: I.S, lang: I.mode, navigate: (path) => navigate(path) }))
    .catch((err) => console.warn("[create] not available", err));
}

// ── shared interactions ───────────────────────────────────────────────────────
async function common(e) {
  const t = e.target;
  if (t.closest("[data-stop-audio]")) {
    stopSpeech();
    document
      .querySelectorAll(".listen-player.is-playing")
      .forEach((el) => el.classList.remove("is-playing"));
    announce(i18nFor(ctx).S("Audio stopped.", "Audio detenido."));
    return true;
  }
  const say = t.closest("[data-say]");
  if (say) {
    const rate = Number(say.dataset.sayRate) || app.prefs.rate;
    return (speak(say.dataset.say, { rate, voiceURI: app.prefs.readingVoice }), true);
  }
  const sayEs = t.closest("[data-say-es]");
  if (sayEs) {
    speakSpanish(sayEs.dataset.sayEs, { rate: 0.9 }).then((r) => {
      if (r === "no-voice")
        announce(
          i18nFor(ctx).S(
            "This device has no Spanish voice. Read the Spanish on the screen.",
            "Este dispositivo no tiene una voz en español. Lee el español en la pantalla.",
          ),
        );
    });
    return true;
  }
  const listen = t.closest("[data-listen]");
  if (listen) {
    const key = listen.dataset.listen;
    if (app.view?.canListen && !app.view.canListen(key)) return true;
    const startedAt = app.location;
    const player =
      listen.closest(".listen-player") ||
      document.querySelector(`[data-player="${CSS.escape(key)}"]`);
    player?.classList.add("is-playing");
    notePlay(key);
    app.view?.onListen?.(key);
    const recorded = app.view?.recordingFor?.(key);
    // A view may follow along (word highlighting): it names the pieces to speak and hears each word or second.
    const follow = app.view?.followListen?.(key);
    let done = recorded
      ? await playRecording(recorded, { rate: app.prefs.rate, onTime: follow?.onTime })
      : "failed";
    if (done === "failed")
      done = await speak(follow?.segments || scripts.get(key) || [], {
        rate: app.prefs.rate,
        onSegment: follow?.onSegment,
        onBoundary: follow?.onBoundary,
      });
    follow?.onEnd();
    player?.classList.remove("is-playing");
    if (done && app.location === startedAt) render({ keepFocus: true });
    return true;
  }
  const rate = t.closest("[data-rate]");
  if (rate) {
    ctx.setPrefs({ rate: Number(rate.dataset.rate) });
    render({ keepFocus: true });
    return true;
  }
  const langBtn = t.closest("[data-lang-mode]");
  if (langBtn) {
    const mode = LANG_MODES.includes(langBtn.dataset.langMode) ? langBtn.dataset.langMode : "en";
    ctx.setPrefs({ lang: mode, langChosen: true });
    // A link that names ?lang= is re-read on every render: carry the new choice in the address so it is not undone.
    const here = new URL(location.href);
    if (here.searchParams.has("lang")) {
      here.searchParams.set("lang", mode);
      history.replaceState(history.state, "", here.pathname + here.search + here.hash);
    }
    announce(
      {
        en: "Language: English.",
        es: "Idioma: español.",
        bi: "Language: English and Español. Idioma: inglés y español.",
      }[mode],
    );
    const fromPage = Boolean(langBtn.closest("#app"));
    await render({ keepFocus: true });
    // From the header, keep focus on the same control. From the page, a view may already have moved focus
    // (the setup wizard moves it to the next question); otherwise return to the control that was used.
    const stillLost = !document.activeElement || document.activeElement === document.body;
    if (!fromPage)
      document
        .querySelector(`.lab-tools [data-lang-mode="${mode}"]`)
        ?.focus({ preventScroll: true });
    else if (stillLost)
      document.querySelector(`#app [data-lang-mode="${mode}"]`)?.focus({ preventScroll: true });
    return true;
  }
  if (t.closest("[data-lang-keep]")) {
    ctx.setPrefs({ langChosen: true });
    document.getElementById("labLangBanner")?.remove();
    return true;
  }
  const jumpLevel = t.closest("[data-jump-level]");
  if (jumpLevel) {
    // The Jump in panel's "How much help?" choice is the practice plan's level (one preference, two surfaces).
    ctx.setPrefs({
      practicePlan: { ...(ctx.prefs.practicePlan || {}), level: jumpLevel.dataset.jumpLevel },
    });
    ctx.rerender();
    return true;
  }
  const gradeFocus = t.closest("[data-grade-focus]");
  if (gradeFocus) {
    const next = normalizeGradeFocus(gradeFocus.dataset.gradeFocus);
    ctx.setPrefs({ gradeFocus: next });
    const url = new URL(location.href);
    if (url.searchParams.has("gradeFocus")) {
      url.searchParams.set("gradeFocus", next || "all");
      history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
    announce(announceGradeFocus(i18nFor(ctx), next));
    ctx.rerender();
    return true;
  }
  const band = t.closest("[data-set-band]");
  if (band) {
    ctx.setBand(band.dataset.setBand);
    const url = new URL(location.href);
    url.searchParams.set("grades", app.band);
    navigate(url.pathname + url.search, { replace: true, inPlace: true });
    return true;
  }
  const recStart = t.closest("[data-rec-start]");
  if (recStart) {
    const key = recStart.dataset.recStart;
    const owner = app.view;
    const startedAt = app.location;
    const prep = Number(recStart.dataset.recPrep) || 0;
    const maxSeconds = Number(recStart.dataset.recMax) || 0;
    recStart.disabled = true;
    try {
      if (prep > 0) {
        const countdownEl = () =>
          document.querySelector(`[data-rec-countdown="${CSS.escape(key)}"]`);
        const ready = await rec.countdown(prep, {
          onTick: (n) => {
            const el = countdownEl();
            if (el)
              el.textContent =
                n > 0
                  ? i18nFor(ctx).S(`Recording starts in ${n}…`, `La grabación empieza en ${n}…`)
                  : "";
            if (n > 0) announce(String(n));
          },
        });
        if (!ready || app.location !== startedAt) {
          recStart.disabled = false;
          return true;
        }
      }
      const recording = await rec.start(key, {
        maxSeconds,
        onLevel: (lvl, secs, samples) => {
          voiceMicLevel(key, samples);
          owner?.onRecordLevel?.(lvl);
          const m = $(".rec-meter");
          if (m) m.style.setProperty("--lvl", lvl.toFixed(2));
          const s = $(".rec-time");
          if (s) s.textContent = maxSeconds ? `${secs}s of ${maxSeconds}s` : `${secs}s`;
        },
        onStop: async (_takes, { limited }) => {
          voiceMicStopped(key);
          owner?.onRecorded?.(key, ctx);
          if (app.location !== startedAt) return;
          if (limited)
            announce(
              i18nFor(ctx).S(
                "Time is up. Your recording was saved.",
                "Se acabó el tiempo. Se guardó tu grabación.",
              ),
            );
          await render({ keepFocus: true });
          // Move to the next thing the learner does: type or review what they said.
          document
            .querySelector("[data-transcript], [data-rec-start]")
            ?.focus({ preventScroll: false });
        },
      });
      if (recording && app.location === startedAt) {
        await render({ keepFocus: true });
        document.querySelector("[data-rec-stop]")?.focus();
        announce(
          i18nFor(ctx).S(
            "Recording. Press Stop when you are done.",
            "Grabando. Pulsa Detener cuando termines.",
          ),
        );
      } else {
        recStart.disabled = false;
      }
    } catch {
      recStart.disabled = false;
      if (app.location !== startedAt) return true;
      const message = micDeniedMessage(i18nFor(ctx));
      const status = document.querySelector(`[data-rec-error="${CSS.escape(key)}"]`);
      if (status) {
        status.textContent = message;
        status.hidden = false;
      }
      announce(message);
      document
        .querySelector(`[data-rec-start="${CSS.escape(key)}"]`)
        ?.focus({ preventScroll: true });
    }
    return true;
  }
  if (t.closest("[data-rec-stop]")) return (rec.stop(), true);
  const copy = t.closest("[data-copy]");
  if (copy) return (copyText(new URL(copy.dataset.copy, location.origin).href), true);
  if (t.closest("[data-print]")) return (window.print(), true);
  const size = t.closest("[data-text-size]");
  if (size) {
    // One text size for the whole site: the shared access profile (lp/assets/a11y-profile.js) steps through its sizes.
    const steps = window.lpA11y.SCHEMA.size.values;
    const at = steps.indexOf(window.lpA11y.get().size);
    const next =
      steps[Math.min(steps.length - 1, Math.max(0, at + Math.sign(Number(size.dataset.textSize))))];
    window.lpA11y.set({ size: next });
    announce(i18nFor(ctx).S(`Text size ${next}%`, `Tamaño del texto ${next}%`));
    return true;
  }
  return false;
}

function interceptLink(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return false;
  const a = e.target.closest("a[href]");
  if (!a || a.target || a.hasAttribute("download")) return false;
  // A Jump in set starts a practice session, so it ends on the session-done celebration and counts toward goals.
  if (a.dataset.jumpSet) {
    e.preventDefault();
    const rows = a.dataset.jumpSet
      .split(",")
      .filter(Boolean)
      .map((id) => ({ id }));
    // The set was built for the grade in its own link (a hub can offer another grade than the current one).
    const linkBand = new URL(a.href, location.href).searchParams.get("grades");
    const sessionCtx = linkBand && linkBand !== ctx.band ? { ...ctx, band: linkBand } : ctx;
    navigate(
      sessionHref(
        startSession(
          sessionCtx,
          rows,
          Number(a.dataset.jumpMinutes) || 0,
          a.dataset.jumpTitle || "Quick practice",
        ),
      ),
    );
    return true;
  }
  const url = new URL(a.href, location.href);
  if (url.hash && url.pathname === location.pathname && url.search === location.search) {
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (target) {
      e.preventDefault();
      const disclosure = target.closest("details:not([open])");
      if (disclosure) disclosure.open = true;
      target.focus();
      target.scrollIntoView({ block: "start" });
      return true;
    }
  }
  if (
    url.origin !== location.origin ||
    (!url.pathname.startsWith(`${BASE}/`) && !(onLanguagePage() && url.pathname === "/")) ||
    /\.[a-z0-9]+$/i.test(url.pathname) ||
    isStaticPage(url.pathname)
  )
    return false;
  e.preventDefault();
  // Same page, other query (?skill=, ?support=, ?grades=): redraw in place instead of throwing the learner to the top.
  // A link that really starts something new can opt out with data-scroll-top.
  const sameView =
    url.pathname === location.pathname &&
    url.search !== location.search &&
    !url.hash &&
    !a.hasAttribute("data-scroll-top") &&
    // A hub door (?door=) is its own page, so it opens at its heading.
    url.searchParams.get("door") === new URLSearchParams(location.search).get("door");
  navigate(url.pathname + url.search + url.hash, sameView ? { keepScroll: true } : {});
  return true;
}

document.addEventListener("click", async (e) => {
  // The shared Back control: the page the learner came from when there is one, else the link's own parent page.
  const back =
    e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
      ? e.target.closest?.("[data-nav-back]")
      : null;
  if (back && history.state?.from) {
    e.preventDefault();
    history.back();
    return;
  }
  if (interceptLink(e)) return;
  // Views run first and synchronously, so they can preventDefault (answer cards).
  if ((await app.view?.onClick?.(e, ctx)) === true) return;
  if (app.view?.onMissionEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  if (app.view?.onConversationEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  if (app.view?.onConstructionEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  if (app.view?.onEvidenceEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  common(e);
});
document.addEventListener("change", (e) => {
  // Header grade switch (src/wayfinding.js): change grade from any page without going back home first.
  const gradePick = e.target?.closest?.("[data-grade-select]");
  if (gradePick) {
    const next = gradePick.value;
    const from = parseRoute();
    if (!next || (next === app.band && !(from.view === "home" && !from.grades))) return;
    ctx.setBand(next);
    const to = gradeSwitchTarget(from, app.band, {
      canOpen: (r) => !isEarlyBand(app.band) || earlyCanOpen(r),
      currentPathname: location.pathname,
      currentSearch: location.search,
      currentHash: location.hash,
    });
    // Same page, other grade: change it in place (no new history entry, no jump). Another page is a real move.
    const samePage = new URL(to, location.origin).pathname === location.pathname;
    navigate(to, samePage ? { replace: true, inPlace: true } : {});
    return;
  }
  if (app.view?.onMissionEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  if (app.view?.onConversationEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  if (app.view?.onConstructionEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  if (app.view?.onEvidenceEvent?.(e.target, ctx) === true) {
    render({ keepFocus: true });
    return;
  }
  app.view?.onChange?.(e, ctx);
});
document.addEventListener("input", (e) => app.view?.onInput?.(e, ctx));
installPresentMode();
document.addEventListener("keydown", (e) => app.view?.onKey?.(e, ctx));
// The app renders asynchronously, so it restores scroll itself (navigate() saves scrollY into history.state).
if (typeof history !== "undefined" && "scrollRestoration" in history)
  history.scrollRestoration = "manual";
window.addEventListener("popstate", (e) =>
  render({ scroll: true, restoreY: e.state?.scrollY ?? null }),
);
window.addEventListener("pagehide", () => {
  try {
    app.view?.unmount?.();
  } catch {}
  stopSpeech();
  rec.stop();
});

function watchNetwork() {
  const note = $("#labNet");
  const show = (offline) => {
    if (!note) return;
    // The shell ships the English sentence; a family reading Spanish gets Spanish (or both) when it appears.
    if (offline)
      note.textContent = i18nFor(ctx).S(
        "You are offline. Practice and saved work keep working. Sharing and the official WIDA demo need a connection.",
        "No hay conexión. La práctica y el trabajo guardado siguen funcionando. Compartir y la demostración oficial de WIDA necesitan conexión.",
      );
    note.hidden = !offline;
  };
  window.addEventListener("online", () => show(false));
  window.addEventListener("offline", () => show(true));
  show(navigator.onLine === false);
}

/** Offline copy of the lab (sw.js). Driven browsers skip it unless the URL says ?sw=1, so tests never see a stale cache. */
function registerOffline() {
  if (!("serviceWorker" in navigator)) return;
  if (navigator.webdriver && !/[?&]sw=1\b/.test(location.search)) return;
  const register = async () => {
    try {
      await navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` });
      await navigator.serviceWorker.ready;
      let sent = false;
      const warm = () => {
        if (sent || !navigator.serviceWorker.controller) return;
        sent = true;
        navigator.serviceWorker.controller.postMessage({ type: "prepare-offline" });
      };
      const schedule = () =>
        "requestIdleCallback" in window
          ? window.requestIdleCallback(warm, { timeout: 5000 })
          : window.setTimeout(warm, 1200);
      schedule();
      navigator.serviceWorker.addEventListener("controllerchange", schedule, { once: true });
    } catch {
      // The online app remains fully usable when service workers are blocked.
    }
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

/**
 * The Family Tour and the video hub are their own pages, but an older service worker answers their URLs with this
 * app shell, so the lab home renders where they should be. Fetch the current worker (it sends the tour to the
 * network; skipWaiting + clients.claim make it take this page over), then load the URL again. At most once per tab.
 */
async function leaveStaleShell() {
  const own = [`${BASE}/family-tour`, `${BASE}/videos`, `${BASE}/future-language/worldquest`].some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`),
  );
  if (!own || !navigator.serviceWorker?.controller) return false;
  const key = "lab:stale-shell-reload";
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {
    return false;
  }
  try {
    const registration = await navigator.serviceWorker.getRegistration(`${BASE}/`);
    const changed = new Promise((resolve) =>
      navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }),
    );
    await registration?.update();
    const replaced = await Promise.race([
      changed.then(() => true),
      new Promise((resolve) => setTimeout(() => resolve(false), 4000)),
    ]);
    if (!replaced) await registration?.unregister();
  } catch {}
  location.reload();
  return true;
}

async function boot() {
  if (await leaveStaleShell()) return;
  initStartFresh();
  document.documentElement.style.removeProperty("--lab-scale"); // back to the size set in ds.css
  try {
    await loadIndex();
    app.bands = await availableBands();
  } catch {}
  mountGloss();
  // A learner who joined a class on this device keeps syncing from any page; everyone else loads nothing.
  if (storage.get("accessPracticeLabClass:v1:link"))
    import("./class/link.js").then((m) => m.bootClassSync()).catch(() => {});
  registerSaveResume(() => render({ keepFocus: true }));
  const stamp = $("#labBuild");
  if (stamp)
    stamp.textContent =
      stamp.dataset.build = `${brandName("ACCESS Practice Lab")} · build ${BUILD}`;
  await render({ scroll: false });
  document.documentElement.classList.add("lab-ready");
  watchNetwork();
  registerOffline();
  mountTourGuide();
}

/** The Family Expedition guide panel loads only for families who opened a lab page from the tour. */
function mountTourGuide() {
  let saved = null;
  try {
    saved = sessionStorage.getItem("ewl-tour-dock");
  } catch {}
  if (!new URLSearchParams(location.search).has("tour") && saved === null) return;
  import("./tour-dock.js").then((m) => m.mountTourDock()).catch(() => {});
}
boot();

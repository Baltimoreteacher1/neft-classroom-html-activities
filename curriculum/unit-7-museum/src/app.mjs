// ZERO POINT: boot, routes, header and the glue between pages, progress and the 3D building.
import { announce, btn, h, icon, iconBtn, isCalm, chooseMotion, motionChoice } from "./dom.mjs";
import { getLang, setLang, storedLang, text } from "./i18n/i18n.mjs";
import { atFloor, FLOORS, GALLERIES, ROUTE, VAULT } from "./data/museum.mjs";
import { createStore, isOpen, lowerDone } from "./state.mjs";
import { loadBank } from "./problems/bank.mjs";
import { cue, setSound } from "./sound.mjs";
import { hush } from "./speech.mjs";
import { collectionPage, floorName, lobbyPage } from "./pages/lobby.mjs";
import { galleryPage, STATIONS } from "./pages/gallery.mjs";
import { dailyPage, turnPage, vaultPage } from "./pages/special.mjs";
import { settingsDialog, storyDialog, wordsDialog } from "./pages/dialogs.mjs";
import { createStage } from "./pages/stage.mjs";

const params = new URLSearchParams(location.search);
const teacher = params.get("teacher") === "1" && params.get("student") !== "1";
const openAll = teacher || params.get("open") === "1";
const $ = (id) => document.getElementById(id);
const PAGES = ["lobby", "gallery", "collection", "daily", "turn"];

let bank = {};
let route = readRoute();
let riding = false;
let viewNow = "guide"; // what is on screen; a failed 3D start never overwrites the saved choice
const store = createStore(() => {
  applySettings();
  render({ focus: false });
  announce("save.restored");
});
const scene = createStage($("stage"), {
  onFail() {
    document.body.classList.add("no-3d");
    $("toast").replaceChildren(h("p", { msg: "view.failed" }));
    setView("guide", false);
  },
});

const app = {
  store, scene, teacher, openAll, save: () => store.get(), go, ride, remember,
  stories: (id) => bank[id] ?? [], openWords: wordsDialog, openStory: storyDialog, applySettings,
  say(msg) {
    $("toast").replaceChildren(h("p", { msg }));
    announce(msg);
  },
  reset() {
    store.reset();
    go({ page: "lobby" });
    announce("set.reset.done");
  },
  refreshLights: () => scene.lights(lightState()),
  afterPaint: (fn) => requestAnimationFrame(() => requestAnimationFrame(fn)),
  backBar: () => h("div", { class: "back-bar" }, h("button", { type: "button", class: "btn quiet", onclick: () => ride(0, null, "lobby") }, icon("back"), h("span", { msg: "nav.elevator" }))),
  /** Where the story goes after a gallery's challenge. */
  onward(g) {
    const save = store.get();
    const i = GALLERIES.indexOf(g);
    if (g.id === "7-4" && !save.turn) return { label: "nav.turn", go: () => (lowerDone(store.get()) ? go({ page: "turn" }) : ride(0, null, "lobby")) };
    const next = GALLERIES[i + 1] ?? VAULT;
    return { label: { k: "nav.next", p: { name: { k: next.name } } }, go: () => (isOpen(store.get(), next.floor, openAll) ? ride(next.floor, "explore") : ride(0, null, "lobby")) };
  },
};

function readRoute() {
  const p = new URLSearchParams(location.search);
  const floor = p.has("floor") ? Number(p.get("floor")) : null;
  if (FLOORS.includes(floor)) return { page: "gallery", floor, at: STATIONS.includes(p.get("at")) ? p.get("at") : null };
  return { page: PAGES.includes(p.get("page")) && p.get("page") !== "gallery" ? p.get("page") : "lobby" };
}
function urlFor(r) {
  const p = new URLSearchParams();
  for (const k of ["teacher", "open", "student", "view"]) if (params.has(k)) p.set(k, params.get(k));
  if (r.page === "gallery") {
    p.set("floor", r.floor);
    if (r.at) p.set("at", r.at);
  } else if (r.page !== "lobby") p.set("page", r.page);
  const q = p.toString();
  return `${location.pathname.startsWith(ROUTE) ? ROUTE : location.pathname}${q ? `?${q}` : ""}`;
}
/** Update the address for a station change without adding a Back step for every tab. */
function remember(r) {
  route = r;
  history.replaceState(r, "", urlFor(r));
}
function go(r) {
  route = r;
  history.pushState(r, "", urlFor(r));
  render();
}
async function ride(floor, at = null, page = "gallery") {
  if (riding) return;
  const next = page === "lobby" ? { page: "lobby" } : { page: "gallery", floor, at };
  const here = route.page === "gallery" ? route.floor : 0;
  cue("lift");
  if (here !== floor) announce(text({ k: "lift.to", p: { n: floorName(floor), name: { k: page === "lobby" ? "museum.lobby" : atFloor(floor).name } } }));
  go(next);
}

function guard(r) {
  const save = store.get();
  if (r.page === "turn" && !lowerDone(save) && !openAll) return { page: "lobby" };
  if (r.page === "gallery" && !isOpen(save, r.floor, openAll)) return { page: "lobby" };
  return r;
}
const lightState = () => {
  const s = store.get();
  return { lit: Object.fromEntries([...GALLERIES.map((g) => [g.floor, s.galleries[g.id].lit]), [-4, s.vaultOpen]]), turn: s.turn, vault: s.vaultOpen, beam: s.galleries["7-9"].sealed, finds: GALLERIES.flatMap((g) => s.galleries[g.id].finds) };
};

async function render({ focus = true } = {}) {
  hush();
  const allowed = guard(route);
  if (allowed !== route) remember(allowed);
  $("toast").replaceChildren();
  scene.lights(lightState());
  const place = route.page === "gallery" ? { kind: "gallery", floor: route.floor } : { kind: route.page };
  riding = true;
  const arrive = scene.go(place);
  const g = route.page === "gallery" ? atFloor(route.floor) : null;
  const page = route.page === "gallery" ? (g === VAULT ? vaultPage(app) : galleryPage(app, g, route.at)) : { lobby: lobbyPage, collection: collectionPage, daily: dailyPage, turn: turnPage }[route.page](app);
  $("panel").replaceChildren(page);
  if (route.page === "lobby") scene.pick((n) => (isOpen(store.get(), n, openAll) ? ride(n) : app.say(n > 0 ? "lobby.why.up" : "lobby.why.vault")));
  document.body.dataset.page = route.page;
  document.body.dataset.zone = route.page === "gallery" && route.floor < 0 ? "deep" : "high";
  document.title = `${text(g ? g.name : route.page === "lobby" ? "museum.name" : { collection: "col.name", daily: "daily.name", turn: "turn.name" }[route.page])} | ${text("museum.unit")}`;
  if (focus) {
    page.querySelector("h1").focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: "auto" });
  }
  riding = false;
  await arrive;
}

function header() {
  const es = getLang() === "es";
  $("hud").replaceChildren(
    h("a", { class: "brand", href: "/curriculum/units/#unit-7" }, icon("back"), h("span", { msg: "nav.unit" })),
    h("p", { class: "hud-name", msg: "museum.short" }),
    h("div", { class: "hud-tools" },
      h("button", { type: "button", class: "hud-btn", lang: es ? "en" : "es", onclick: () => {
        setLang(es ? "en" : "es");
        refresh();
      } }, es ? "English" : "Español"),
      h("button", { type: "button", class: "hud-btn", id: "view-btn", onclick: () => setView(viewNow === "3d" ? "guide" : "3d") }, icon(viewNow === "3d" ? "list" : "cube"), h("span", { msg: viewNow === "3d" ? "view.guide" : "view.3d" })),
      h("button", { type: "button", class: "hud-btn", onclick: () => wordsDialog() }, icon("book"), h("span", { msg: "hud.words" })),
      h("button", { type: "button", class: "hud-btn sound-btn", "aria-pressed": String(store.get().settings.sound), onclick: (e) => {
        store.update((s) => { s.settings.sound = !s.settings.sound; });
        applySettings();
        cue("tick");
        e.currentTarget.focus();
      } }, icon("sound"), icon("soundOn"), h("span", { msg: "hud.sound" })),
      iconBtn("gear", "hud.settings", () => settingsDialog(app), "hud-btn")));
  $("skip").textContent = text("nav.skip");
  document.body.classList.toggle("teacher", teacher);
  $("teacher").replaceChildren(...(teacher ? teacherBar() : []));
}
function teacherBar() {
  const pick = h("select", { id: "t-floor", onchange: (e) => e.target.value !== "" && ride(Number(e.target.value), "solve") }, h("option", { value: "", msg: "t.pick" }), FLOORS.map((n) => h("option", { value: n }, `${floorName(n)}  ${text(atFloor(n).name)}`)));
  const note = h("span", { role: "status" });
  return [h("strong", { msg: "t.bar" }), h("label", { for: "t-floor", msg: "t.jump" }), pick,
    btn("t.projector", () => {
      store.update((s) => { s.settings.big = !s.settings.big; });
      applySettings();
    }, "btn quiet"),
    btn("t.link", async () => {
      const url = new URL(ROUTE, location.origin);
      url.searchParams.set("open", "1");
      if (route.page === "gallery") url.searchParams.set("floor", route.floor);
      try {
        await navigator.clipboard.writeText(url.href);
        note.textContent = text("t.copied");
      } catch {
        note.textContent = url.href;
      }
    }, "btn quiet"), note];
}

function applySettings() {
  const st = store.get().settings;
  setSound(st.sound);
  document.querySelector(".sound-btn")?.setAttribute("aria-pressed", String(st.sound));
  // A choice saved by an earlier visit moves to the site-wide setting once.
  if (st.motion !== "auto") {
    if (motionChoice() === "auto") chooseMotion(st.motion);
    store.update((s) => { s.settings.motion = "auto"; });
  }
  document.documentElement.classList.toggle("contrast", st.contrast);
  document.documentElement.classList.toggle("big", st.big);
}
function setView(view, save = true) {
  if (save) {
    params.delete("view");
    store.update((s) => { s.settings.view = view; });
    history.replaceState(route, "", urlFor(route));
  }
  viewNow = view;
  document.body.classList.toggle("guide", view === "guide");
  if (view === "3d") scene.start();
  else if (scene.on()) scene.stop();
  header();
  if (save) {
    announce(view === "3d" ? "view.on" : "view.off");
    $("view-btn").focus();
  }
}
function refresh() {
  header();
  render({ focus: false });
  if (scene.on()) {
    scene.stop();
    scene.start();
  }
}

setLang(storedLang(), { persist: false });
applySettings();
header();
const asked = params.get("view");
const start = asked === "guide" || asked === "3d" ? asked : store.get().settings.view;
render({ focus: false });
setView(start, false);
history.replaceState(route, "", urlFor(route));
addEventListener("popstate", (e) => {
  route = e.state?.page ? e.state : readRoute();
  render();
});
loadBank().then((b) => {
  bank = b;
});
$("boot")?.remove();
globalThis.__museum = { stage: scene, calm: isCalm };

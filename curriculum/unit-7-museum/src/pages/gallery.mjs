// A gallery page: Explore, Solve, the signature challenge and, once the floor is lit, the hidden artifacts.
import { announce, btn, h, icon } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { lessonNo } from "../data/museum.mjs";
import { challengeItem, challengeLength, findItem } from "../problems/index.mjs";
import { createExplore } from "../stations/explore.mjs";
import { createRun, explainCard } from "../stations/run.mjs";
import { createSolve, litCard } from "../stations/solve.mjs";
import { cue } from "../sound.mjs";
import { floorName } from "./lobby.mjs";

export const STATIONS = ["explore", "solve", "challenge", "finds"];

export function galleryPage(app, g, station) {
  const no = lessonNo(g.id);
  const vertical = g.axis === "v";
  const { scene, store } = app;
  const record = () => store.get().galleries[g.id];
  const body = h("div", { class: "station" });
  const tabs = h("nav", { class: "stations", "aria-label": text("st.nav") });
  let at = STATIONS.includes(station) ? station : "explore";

  function paintTabs() {
    const r = record();
    tabs.replaceChildren(...STATIONS.map((s) => h("button", { type: "button", class: "station-tab", "aria-current": s === at ? "page" : null, onclick: () => go(s) },
      h("span", { msg: s === "challenge" ? g.challenge : `st.${s}` }), (s === "solve" && r.lit) || (s === "challenge" && r.sealed) || (s === "finds" && r.finds.every(Boolean)) ? h("span", { class: "tab-done" }, icon("check"), h("span", { class: "sr-only" }, text("st.done"))) : null)));
  }
  function go(next, focus = true) {
    at = next;
    app.remember({ page: "gallery", floor: g.floor, at });
    paintTabs();
    scene.show(null);
    scene.cursor(null);
    scene.pick(null);
    body.replaceChildren(build[at]());
    if (focus) body.querySelector("h3, .prompt, .lead")?.focus?.({ preventScroll: true });
  }
  const explain = () => h("details", { class: "explain-wrap" }, h("summary", { msg: "explain.open" }), explainCard([1, 2, 3].map((i) => `frame.${no}.${i}`), g.words.map((w) => `word.${w}`)));

  const build = {
    explore: () => h("div", {}, createExplore(g.id, { scene }), h("div", { class: "actions" }, btn("explore.done", () => go("solve"), "btn primary")), explain()),
    solve: () => createSolve({
      lesson: g.id, store, scene, vertical, teacher: app.teacher, level: () => (store.get().curator ? 3 : 2), stories: () => app.stories(g.id), sealed: () => record().sealed, go,
      onLit() {
        app.refreshLights();
        scene.celebrate("power");
        cue("power");
        paintTabs();
        const card = litCard({ name: { k: g.name }, upgrade: `nil.up.${no}`, onChallenge: () => go("challenge"), onMore: () => card.el.remove() });
        body.append(card.el);
        announce(`${text({ k: "lit.head", p: { name: { k: g.name } } })} ${text(`nil.up.${no}`)}`);
      },
    }),
    challenge() {
      const r = record();
      if (!r.lit && !app.openAll) return locked("ch.locked");
      const seed = `${store.get().id}${r.sealed ? `-${r.n}` : ""}`;
      return createRun({
        title: g.challenge, intro: `ch.${no}.intro`, total: challengeLength(g.id), from: r.sealed ? 0 : r.challenge, item: (i, a) => challengeItem(g.id, seed, i, a), scene, vertical: () => vertical, teacher: app.teacher, stopwatch: g.id === "7-4",
        onRound: (i) => !r.sealed && store.update((s) => { s.galleries[g.id].challenge = i + 1; }),
        onDone(seconds) {
          store.update((s) => { s.galleries[g.id].sealed = true; });
          app.refreshLights();
          scene.celebrate(g.id === "7-9" ? "beam" : "power");
          cue("power");
          paintTabs();
          const head = h("h3", { tabindex: "-1", msg: { k: "ch.done", p: { name: { k: g.challenge } } } });
          body.replaceChildren(h("section", { class: "lit-card" }, head, h("p", { msg: `ch.${no}.end` }), seconds === null ? null : h("p", { msg: { k: "race.time", p: { n: seconds } } }), h("div", { class: "actions" }, btn(onward.label, onward.go, "btn primary"), btn("st.finds.go", () => go("finds"), "btn quiet"))), explain());
          head.focus();
          announce(text({ k: "ch.done", p: { name: { k: g.challenge } } }));
        },
      });
    },
    finds() {
      const r = record();
      if (!r.lit && !app.openAll) return locked("finds.locked");
      const hunt = (i) => {
        body.replaceChildren(createRun({
          title: "finds.one", intro: "finds.intro", total: 1, item: (_, a) => findItem(g.id, store.get().id, i, a), scene, vertical: () => vertical, teacher: app.teacher, roundLabel: "finds.round", onRound() {},
          onDone() {
            store.update((s) => { s.galleries[g.id].finds[i] = 1; });
            go("finds");
            announce(text({ k: "finds.found", p: { name: { k: `find.${g.id}.${i + 1}` } } }));
          },
        }));
      };
      return h("section", { class: "finds" }, h("h3", { tabindex: "-1", msg: "st.finds" }), h("p", { class: "lead", msg: "finds.lead" }), h("ul", { class: "find-list" }, r.finds.map((found, i) => h("li", { class: found ? "pedestal found" : "pedestal" }, icon("gem"), found ? h("span", { msg: `find.${g.id}.${i + 1}` }) : btn({ k: "finds.search", p: { n: i + 1 } }, () => hunt(i), "btn quiet")))));
    },
  };
  const locked = (msg) => h("section", { class: "locked" }, icon("lock"), h("p", { msg }), btn("st.toSolve", () => go("solve"), "btn primary"));
  const onward = app.onward(g);

  const el = h("div", { class: "page gallery" }, h("div", { class: "top-row" }, app.backBar(), h("p", { class: "kicker", msg: { k: "g.kicker", p: { n: floorName(g.floor), id: g.id } } })), h("h1", { tabindex: "-1", msg: g.name }), h("p", { class: "objective", msg: `g${no}.goal` }),
    tabs, body, h("div", { class: "chips words" }, h("span", { class: "chips-label", msg: "g.words" }), g.words.map((w) => btn(`word.${w}`, () => app.openWords(w), "chip"))));
  paintTabs();
  go(at, false);
  return el;
}

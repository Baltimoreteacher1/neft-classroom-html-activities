// The lobby: the elevator directory is itself a vertical number line, from the observatory (+5) to the vault (−4).
import { btn, h, icon } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { atFloor, FLOORS, GALLERIES, VAULT } from "../data/museum.mjs";
import { findCount, isOpen, litCount, lowerDone } from "../state.mjs";
import { DAILY_COUNT, dayKey } from "../problems/index.mjs";

export const floorName = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

function statusOf(save, g, open) {
  if (!open) return "lobby.locked";
  if (g === VAULT) return save.vaultOpen ? "lobby.sealed" : "lobby.ready";
  const r = save.galleries[g.id];
  if (r.sealed) return "lobby.sealed";
  if (r.lit) return "lobby.lit";
  return r.stage === "worked" && !r.n ? "lobby.new" : "lobby.going";
}

export function directory(app) {
  const save = app.save();
  return h("ol", { class: "directory", "aria-label": text("lobby.directory") }, FLOORS.map((n) => {
    const g = atFloor(n);
    const open = isOpen(save, n, app.openAll);
    const r = save.galleries[g.id];
    const lit = g === VAULT ? save.vaultOpen : r.lit;
    const status = statusOf(save, g, open);
    return h("li", { class: `floor ${lit ? "is-lit" : ""} ${n === 0 ? "is-zero" : ""} ${n < 0 ? "below" : ""}` },
      h("button", { type: "button", class: "floor-btn", "aria-disabled": open ? null : "true", onclick: () => (open ? app.ride(n) : app.say(n > 0 ? "lobby.why.up" : "lobby.why.vault")) },
        h("span", { class: "floor-num" }, floorName(n)), h("span", { class: "floor-tick", "aria-hidden": "true" }),
        h("span", { class: "floor-text" }, h("strong", { msg: g.name }), h("span", { class: "floor-sub", msg: g === VAULT ? "vault.sub" : { k: "lobby.lesson", p: { id: g.id, title: { raw: { en: g.title, es: g.titleEs } } } } })),
        h("span", { class: `floor-status s-${status.slice(6)}` }, icon({ "lobby.locked": "lock", "lobby.lit": "check", "lobby.sealed": "star" }[status] ?? "drop"), h("span", { msg: status }))));
  }));
}

/** The next thing worth doing, in one button. */
function nextStep(app) {
  const save = app.save();
  if (lowerDone(save) && !save.turn) return btn("lobby.turn", () => app.go({ page: "turn" }), "btn primary big");
  const g = GALLERIES.find((x) => !save.galleries[x.id].lit) ?? GALLERIES.find((x) => !save.galleries[x.id].sealed);
  if (!g) return btn(save.vaultOpen ? "lobby.daily" : "lobby.vault", () => app.go(save.vaultOpen ? { page: "daily" } : { page: "gallery", floor: -4 }), "btn primary big");
  const at = save.galleries[g.id].lit ? "challenge" : save.galleries[g.id].n || save.galleries[g.id].stage !== "worked" ? "solve" : "explore";
  return btn({ k: save.started ? "lobby.continue" : "lobby.begin", p: { name: { k: g.name } } }, () => {
    app.store.update((s) => {
      s.started = true;
    });
    app.ride(g.floor, at);
  }, "btn primary big");
}

export function lobbyPage(app) {
  const save = app.save();
  const day = dayKey();
  const done = save.daily[day] ?? 0;
  const intro = save.vaultOpen ? "lobby.story.done" : save.turn ? "lobby.story.up" : save.started ? "lobby.story.down" : "lobby.story.new";
  return h("div", { class: "page lobby" },
    h("h1", { tabindex: "-1", msg: "museum.name" }), h("p", { class: "nil-says", msg: intro }), h("div", { class: "actions" }, nextStep(app), save.started ? null : btn("lobby.how", () => app.openStory(), "btn quiet")),
    h("p", { class: "tally" }, text({ k: "lobby.tally", p: { n: litCount(save), f: findCount(save) } })),
    h("h2", { msg: "lobby.elevator" }), directory(app),
    h("h2", { msg: "lobby.more" }),
    h("div", { class: "doors" },
      h("button", { type: "button", class: "door", onclick: () => app.go({ page: "daily" }) }, icon("star"), h("strong", { msg: "daily.name" }), h("span", { msg: done >= DAILY_COUNT ? "daily.done.short" : "daily.short" })),
      h("button", { type: "button", class: "door", onclick: () => app.go({ page: "collection" }) }, icon("gem"), h("strong", { msg: "col.name" }), h("span", { msg: { k: "col.short", p: { n: findCount(save) } } })),
      save.vaultOpen || app.teacher ? h("label", { class: "door switch" }, h("input", { type: "checkbox", checked: save.curator, onchange: (e) => app.store.update((s) => { s.curator = e.target.checked; }) }), h("strong", { msg: "curator.name" }), h("span", { msg: "curator.text" })) : null));
}

/** The Collection Hall: 27 pedestals, three for each gallery. An empty one says where its artifact is hidden. */
export function collectionPage(app) {
  const save = app.save();
  return h("div", { class: "page collection" }, app.backBar(), h("h1", { tabindex: "-1", msg: "col.name" }), h("p", { class: "lead", msg: "col.intro" }),
    GALLERIES.map((g) => h("section", { class: "shelf" }, h("h2", { msg: g.name }), h("ul", {}, save.galleries[g.id].finds.map((found, i) => h("li", { class: found ? "pedestal found" : "pedestal" }, icon("gem"), h("span", { msg: found ? `find.${g.id}.${i + 1}` : save.galleries[g.id].lit ? "col.empty" : "col.empty.dark" })))),
      save.galleries[g.id].lit && !save.galleries[g.id].finds.every(Boolean) ? btn({ k: "col.search", p: { name: { k: g.name } } }, () => app.ride(g.floor, "finds"), "btn quiet") : null)));
}


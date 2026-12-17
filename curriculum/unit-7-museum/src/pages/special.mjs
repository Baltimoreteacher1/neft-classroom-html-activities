// Pages that are not galleries: the turn, the Vault of Zero and the Daily Curator's Request.
import { announce, btn, h, icon, isCalm, s } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { gallery } from "../data/museum.mjs";
import { allLit } from "../state.mjs";
import { DAILY_COUNT, dailyItems, dayKey, makeItem, VAULT_LOCKS, vaultItem } from "../problems/index.mjs";
import { createRun } from "../stations/run.mjs";
import { cue } from "../sound.mjs";

const upright = (item) => gallery(item.lesson).axis === "v";

/** Two number lines, drawn flat: the same idea as the cinematic, for reduced motion and Gallery Guide. */
function axesPicture() {
  const u = 34;
  const O = 170;
  const g = s("svg", { viewBox: "0 0 340 340", class: "axes-picture", role: "img", "aria-label": text("turn.picture") });
  for (let n = -4; n <= 4; n++) {
    const name = n < 0 ? `−${-n}` : String(n);
    g.append(s("path", { d: `M${O + n * u} ${O - 7}v14M${O - 7} ${O - n * u}h14`, class: "tick" }));
    if (n) g.append(s("text", { x: O + n * u, y: O + 24, "text-anchor": "middle", class: "num" }, name), s("text", { x: O - 14, y: O - n * u + 5, "text-anchor": "end", class: "num" }, name));
  }
  g.append(s("path", { d: `M10 ${O}H330`, class: "axis sea" }), s("path", { d: `M${O} 10V330`, class: "axis shaft" }), s("circle", { cx: O, cy: O, r: 9, class: "stone" }), s("text", { x: 326, y: O - 10, "text-anchor": "end", class: "axis-name" }, "x"), s("text", { x: O + 10, y: 20, class: "axis-name" }, "y"), s("text", { x: O + 14, y: O - 14, class: "num" }, "(0, 0)"));
  return g;
}

export function turnPage(app) {
  const caption = h("p", { class: "caption", role: "status" });
  const body = h("div", { class: "turn-body" });
  const finish = () => {
    skip.remove();
    caption.replaceChildren();
    app.store.update((x) => { x.turn = true; });
    app.refreshLights();
    const head = h("h2", { tabindex: "-1", msg: "turn.head" });
    body.replaceChildren(h("p", { class: "nil-says", msg: "turn.nil" }), axesPicture(), head, h("ul", { class: "steps" }, [1, 2, 3].map((i) => h("li", { msg: `turn.fact.${i}` }))), h("div", { class: "actions" }, btn("turn.go", () => app.ride(1, "explore"), "btn primary"), btn("turn.again", () => app.go({ page: "turn" }), "btn quiet")));
    head.focus({ preventScroll: true });
  };
  let film = null;
  const skip = btn("turn.skip", () => {
    film?.skip();
    finish();
  }, "btn quiet");
  app.afterPaint(async () => {
    film = isCalm() ? null : app.scene.turn((n) => { caption.textContent = text(`turn.cap.${n}`); });
    if (!film) return finish();
    await film.done;
    if (skip.isConnected) finish();
  });
  return h("div", { class: "page turn" }, app.backBar(), h("h1", { tabindex: "-1", msg: "turn.name" }), caption, skip, body);
}

export function vaultPage(app) {
  const { store, scene } = app;
  const body = h("div", {});
  const save = store.get();
  if (!allLit(save) && !app.openAll) body.append(h("section", { class: "locked" }, icon("lock"), h("p", { msg: "lobby.why.vault" })));
  else {
    const seed = `${save.id}${save.vaultOpen ? `-${save.galleries["7-9"].n}` : ""}`;
    body.append(createRun({
      title: "vault.run", intro: save.vaultOpen ? "vault.again" : "vault.intro", total: VAULT_LOCKS, from: save.vaultOpen ? 0 : save.vault, item: (i, a) => vaultItem(seed, i, a), scene, vertical: upright, teacher: app.teacher, roundLabel: "vault.lock",
      onRound(i) {
        store.update((x) => { if (!x.vaultOpen) x.vault = i + 1; });
        scene.celebrate("lock");
      },
      onDone() {
        store.update((x) => { x.vaultOpen = true; });
        app.refreshLights();
        scene.show(null);
        scene.celebrate("finale");
        cue("power");
        const head = h("h2", { tabindex: "-1", msg: "vault.done" });
        body.replaceChildren(h("section", { class: "lit-card" }, icon("star"), head, h("p", { msg: "vault.end" }), h("p", { class: "nil-says", msg: "vault.nil" }), h("p", { msg: "curator.text" }), h("div", { class: "actions" }, btn("vault.lobby", () => app.ride(0, null, "lobby"), "btn primary"))));
        head.focus();
        announce("vault.end");
      },
    }));
  }
  return h("div", { class: "page vault" }, app.backBar(), h("p", { class: "kicker", msg: "vault.kicker" }), h("h1", { tabindex: "-1", msg: "vault.name" }), body);
}

/** A miss on a shared problem gives a similar one from the same generator, seeded by the date, so classmates still match. */
export function dailyPage(app) {
  const day = dayKey();
  const items = dailyItems(day);
  const { store, scene } = app;
  const body = h("div", {});
  const date = new Intl.DateTimeFormat(document.documentElement.lang === "es" ? "es-US" : "en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const finished = () => h("section", { class: "lit-card" }, h("h2", { tabindex: "-1", msg: "daily.done" }), h("p", { msg: "daily.end" }), h("div", { class: "actions" }, btn("nav.lobby", () => app.go({ page: "lobby" }), "btn primary")));
  const from = store.get().daily[day] ?? 0;
  if (from >= DAILY_COUNT && !app.teacher) body.append(finished());
  else body.append(createRun({
    title: "daily.today", intro: "daily.intro", total: DAILY_COUNT, from: from >= DAILY_COUNT ? 0 : from, item: (i, a) => (a ? makeItem(items[i].lesson, items[i].gen, items[i].level, `daily-${day}-${i}-${a}`) : items[i]), scene, vertical: upright, teacher: app.teacher, roundLabel: "daily.round",
    onRound: (i) => store.update((x) => { x.daily[day] = Math.max(x.daily[day] ?? 0, i + 1); }),
    onDone() {
      scene.celebrate("spark");
      body.replaceChildren(finished());
      body.querySelector("h2").focus();
    },
  }));
  return h("div", { class: "page daily" }, app.backBar(), h("p", { class: "kicker" }, date), h("h1", { tabindex: "-1", msg: "daily.name" }), body);
}

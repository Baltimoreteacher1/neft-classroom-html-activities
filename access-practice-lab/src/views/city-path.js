// Bridge City, the Path: /path/<band>[/<episode>] and its rooms (album, place, bridge, week/<n>, projector/<ep>, home/<ep>,
// cine/<ep>, print/<ep>, tour). While a band is switched off its address shows My Language Path, exactly as it did before.
import { BAND_MAP, PER_SEASON, PER_WEEK, epNumber, standing, weekOf } from "../bridge-city/model.js";
import { craftFlags, mountPolish } from "../bridge-city/craft.js";
import { loadCalendar, loadEpisode, loadHidden, loadKit, loadPathIndex, loadSeason, loadSigns, momentFlags, openBands } from "../bridge-city/load.js";
import { closePlayer, openPlayer, playerClick, playerHTML, playerInput, playerKey } from "../bridge-city/player.js";
import { albumClick, albumHTML, bridgeHTML, cityHTML, closeAlbum, contentOf, placeHTML, saveName, screenChange } from "../bridge-city/screens.js";
import { loadCity } from "../bridge-city/state.js";
import { dropVoice, hush, say } from "../bridge-city/voice.js";
import { i18nFor } from "../i18n.js";
import { $, announce, ensureStylesheet, html, todayISO, toHtml } from "../util.js";

// Memorable keepsake rooms (G3): each opens only while its flag is on, otherwise the address shows the city as before.
const KEEPSAKES = { capsule: { flag: "memorable_time_capsule", title: ["Time capsule", "Cápsula del tiempo"] }, year: { flag: "memorable_my_year", title: ["My Year in Bridge City", "Mi año en Ciudad Puente"] }, classbook: { flag: "memorable_my_year", title: ["Class book", "Libro de la clase"] } };
let now = null; // { room, band, ep, signs, calendar, cut }
let old = null; // My Language Path, when the band is off
let fui = null; // the festival and remember-me screens, once opened
let undoPolish = null;

export async function render(ctx) {
  const { band, room, id } = ctx.route;
  const [bands, moments, craft] = await Promise.all([openBands(location.search), momentFlags(location.search), craftFlags(location.search), ensureStylesheet("bridge-city.css")]);
  now = null;
  old = null;
  if (!bands.includes(band)) {
    old = await import("./path.js");
    return old.render(ctx);
  }
  const I = i18nFor(ctx);
  const [calendar, index] = await Promise.all([loadCalendar(), loadPathIndex()]);
  const base = { band, calendar, index, moments, craft, content: contentOf(band, ctx.band), ready: !new URLSearchParams(location.search).has("pilot") };
  const title = (en, es) => `${I.S(en, es)} · ${I.S("Bridge City", "Ciudad Puente")}`;
  const page = (name, en, es, body, chrome) => ((now = { ...base, ...(now || {}), room: name }), { title: title(en, es), html: body, ...(chrome ? { chrome } : {}) });

  if (epNumber(room)) {
    const ep = await loadEpisode(band, room);
    const st = standing(loadCity().bands[band], todayISO(), calendar.off);
    const ahead = epNumber(room) > st.open && !loadCity().bands[band]?.done?.[room];
    if (ep) {
      openPlayer(ep);
      now = { ep };
      return page("episode", ep.title[0], ep.title[1], html`<div class="bc bc-episode" data-band="${band}">${ahead ? html`<p class="bc-small bc-ahead">${I.T("This episode is ahead of today. You can look at it now.", "Este episodio va más adelante. Puedes verlo ahora.")}</p>` : ""}<div data-bc-stage>${playerHTML(I)}</div></div>`, "activity");
    }
  }
  if (room === "side" && moments.memorable_hidden_words) {
    const { sideHTML } = await import("../bridge-city/hidden-ui.js");
    const week = Math.max(1, Math.min(12, Number(id) || 1));
    now = { ...base, room: "side", week, step: 0, data: await loadHidden() };
    return page("side", `Side story, week ${week}`, `Historia nueva, semana ${week}`, sideHTML(I, now.data, band, week, 0));
  }
  if (room === "maker" || room === "premiere") {
    // Episode Maker (flag memorable_episode_maker). Off, or k-1: the city opens as before.
    if (await (await import("../bridge-city/maker-store.js")).makerOn(location.search, band)) {
      const mk = await import("../bridge-city/maker-ui.js");
      return page(room, room === "maker" ? "Make an episode" : "Friday premiere", room === "maker" ? "Haz un episodio" : "Estreno del viernes", mk.pageHTML(I, room, band));
    }
  }
  const keep = KEEPSAKES[room];
  if (keep && moments[keep.flag]) {
    const [{ keepsakeRoom }] = await Promise.all([import("../bridge-city/capsule-ui.js"), ensureStylesheet("keepsakes.css")]);
    return page(room, keep.title[0], keep.title[1], await keepsakeRoom(I, room, base, id));
  }
  // G5: festivals (flag memorable_festivals) and characters that grow (flag memorable_growing_characters).
  if ((room === "festival" && craft.memorable_festivals) || (room === "remember" && craft.memorable_growing_characters)) {
    fui = await import("../bridge-city/festival-ui.js");
    if (room === "festival") {
      const [cal, eps] = await Promise.all([fui.loadFestivals(), fui.loadFestivalEpisodes()]);
      const ep = eps[id];
      if (ep) fui.openMini("festival", ep, band, `festival:${id}`);
      else fui.closeMini();
      return page(room, "Festivals", "Fiestas", fui.festivalHTML(I, base, cal, id, ep));
    }
    const rem = await fui.loadRemember();
    const ep = rem.episodes[band];
    if (ep) fui.openMini("remember", ep, band, `remember:${band}`);
    else fui.closeMini();
    return page(room, "Remember me?", "¿Te acuerdas de mí?", fui.rememberHTML(I, base, rem, ep));
  }
  if (room === "film" && moments.memorable_class_film) {
    const f = await import("../bridge-city/film.js");
    await ensureStylesheet("bridge-city-kit.css");
    await f.openFilm(base, Math.ceil(Math.max(1, standing(loadCity().bands[band], todayISO(), calendar.off).open) / PER_SEASON));
    return page(room, "Class film", "Película de la clase", f.filmHTML(I, base));
  }
  if (room === "print-kit" && moments.memorable_printables) {
    const [{ kitHTML }, kit] = await Promise.all([import("../bridge-city/print-kit.js"), loadKit(), ensureStylesheet("bridge-city-kit.css")]);
    return page(room, "Print kit", "Kit para imprimir", kitHTML(I, { band, kit }));
  }
  if (room === "album") return page(room, "My words", "Mis palabras", albumHTML(I, base));
  if (room === "place") return page(room, "My place", "Mi lugar", placeHTML(I, base));
  if (room === "bridge") return page(room, "The bridge", "El puente", bridgeHTML(I, base));
  if (room === "week") {
    const { classOf, weekDropHTML, weekEpisodes } = await import("../bridge-city/class-room.js");
    const week = Math.max(1, Math.min(12, Number(id) || weekOf(epNumber(classOf(loadCity(), band).next) || 1)));
    const eps = weekEpisodes(await loadSeason(band, Math.ceil((week * PER_WEEK) / PER_SEASON)), week);
    return page(room, `Week ${week}`, `Semana ${week}`, weekDropHTML(I, { ...base, week, eps }));
  }
  if (room === "tour") {
    const { tourHTML } = await import("../bridge-city/tour-room.js");
    now = { eps: await loadSeason(band, 1) };
    return page(room, "A week in one minute", "Una semana en un minuto", tourHTML(I, { band, eps: now.eps }), "stage");
  }
  if (["projector", "home", "cine", "print"].includes(room)) {
    const ep = await loadEpisode(band, epNumber(id) ? id : "s1-01");
    now = { ep };
    if (room === "projector") {
      const [{ projectorHTML }, signs] = await Promise.all([import("../bridge-city/class-room.js"), loadSigns(band)]);
      now.signs = signs;
      return page(room, ep.title[0], ep.title[1], projectorHTML(I, { ...base, ep, signs }), "stage");
    }
    if (room === "print") return page(room, ep.title[0], ep.title[1], (await import("../bridge-city/class-room.js")).comicHTML(I, ep));
    const family = await import("../bridge-city/family.js");
    now.cut = 0;
    return room === "home" ? page(room, "Teach it at home", "Enséñalo en casa", family.homeHTML(I, ep)) : page(room, ep.title[0], ep.title[1], family.cutHTML(I, ep, 0));
  }
  return page("city", BAND_MAP[band].label[0], BAND_MAP[band].label[1], cityHTML(I, base));
}

export function mount(root, ctx) {
  if (old) return old.mount?.(root, ctx);
  const m = now?.moments;
  if (m?.memorable_first_visit && ["", "week", "home"].includes(ctx.route.room)) void import("../bridge-city/first-visit.js").then((f) => now && f.mountFirstVisit(root, ctx, i18nFor(ctx))).catch(() => {});
  if (m?.memorable_hidden_words && !ctx.route.room) void import("../bridge-city/hidden-ui.js").then((h) => now && h.mountCityHunt(root, ctx)).catch(() => {});
  if (now && (now.room === "maker" || now.room === "premiere")) void import("../bridge-city/maker-ui.js").then((mk) => now && mk.mountRoom(root, ctx));
  else if (["", "week"].includes(ctx.route.room)) void import("../bridge-city/maker-store.js").then(async (st) => now && (await st.makerOn(location.search, ctx.route.band)) && (await import("../bridge-city/maker-ui.js")).mountEntry(root, ctx, i18nFor(ctx))).catch(() => {});
  if (KEEPSAKES[ctx.route.room] && m?.[KEEPSAKES[ctx.route.room].flag]) void import("../bridge-city/capsule-ui.js").then((k) => now && k.mountKeepsakes(root, ctx, i18nFor(ctx))).catch(() => {});
  if (now?.craft?.memorable_polish) {
    undoPolish?.();
    undoPolish = mountPolish(root);
  }
  const c = now?.craft;
  if (c && (c.memorable_festivals || c.memorable_growing_characters) && !ctx.route.room) {
    const stamp = now;
    void import("../bridge-city/festival-ui.js").then((f) => f.mountCity(root, ctx, i18nFor(ctx), c, () => now === stamp)).catch(() => {});
  }
  if ((m?.memorable_class_film || m?.memorable_printables) && ctx.route.room === "week") void import("../bridge-city/print-kit.js").then((k) => now && k.mountKitLinks(root, i18nFor(ctx), ctx.route.band, m)).catch(() => {});
  root.querySelector("[data-bc-name]")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (saveName(e.currentTarget)) ctx.rerender();
  });
}
function repaint(root, body, focus) {
  root.innerHTML = toHtml(body);
  const to = (focus && root.querySelector(focus.startsWith("#") || focus === "h1" ? focus : `[data-fk="${CSS.escape(focus)}"]`)) || root.querySelector("[data-bc-focus]");
  to?.focus({ preventScroll: Boolean(focus) });
  if (!focus) window.scrollTo({ top: 0, behavior: "instant" });
}

export async function onClick(e, ctx) {
  if (old) return old.onClick?.(e, ctx);
  const b = e.target.closest?.("[data-bc]");
  if (!b || !now) return undefined;
  const root = $("#app");
  const I = i18nFor(ctx);
  const kind = b.dataset.bc;
  if (kind === "print") return window.print(), true;
  if (kind === "full") {
    void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});
    return true;
  }
  if (now.room === "episode") return playerClick(e, ctx, root);
  if ((now.room === "festival" || now.room === "remember") && fui) return fui.miniClick(e, ctx, root);
  if (now.room === "film") return (await import("../bridge-city/film.js")).filmClick(b, i18nFor(ctx), root);
  if (now.room === "print-kit") return (await import("../bridge-city/print-kit.js")).kitClick(b, root);
  if (now.room === "side" && kind === "side") {
    if (b.getAttribute("aria-disabled") === "true") return true;
    const { sideHTML } = await import("../bridge-city/hidden-ui.js");
    now.step = Math.max(0, now.step + Number(b.dataset.v));
    repaint(root, sideHTML(I, now.data, now.band, now.week, now.step), b.dataset.v === "1" ? "side-next" : "side-back");
    return true;
  }
  if (now.room === "album")
    return albumClick(b, I, root, (focus, word) => {
      repaint(root, albumHTML(I, now), focus);
      if (word) announce(word);
    });
  if (now.room === "projector") {
    const { projectorClick, projectorHTML } = await import("../bridge-city/class-room.js");
    if (kind === "pj-clip") return void say(now.ep, [{ key: "clip", text: now.ep.task.clip.slice(1) }], "en"), true;
    hush();
    const r = projectorClick(b, I, now);
    if (r === false) return true;
    if (r?.go) return ctx.navigate(r.go), true;
    repaint(root, projectorHTML(I, now), r);
    return true;
  }
  if (now.room === "tour") {
    const { TOUR_SCENES, tourClick, tourHTML } = await import("../bridge-city/tour-room.js");
    return tourClick(b, TOUR_SCENES, (focus) => now?.room === "tour" && repaint(root, tourHTML(I, now), focus));
  }
  const family = await import("../bridge-city/family.js");
  if (kind === "card-save") {
    await family.savePostcard(now.ep, $("[data-bc-home-line]", root)?.value.trim() || "", I);
    return true;
  }
  if (kind === "cut" || kind === "cut-play") {
    if (b.getAttribute("aria-disabled") === "true") return true;
    const show = (i, focus) => {
      now.cut = i;
      repaint(root, family.cutHTML(I, now.ep, i), focus);
    };
    if (kind === "cut") return hush(), show(Number(b.dataset.v)), true;
    void family.playCut(now.ep, now.cut, (i) => show(i, "h1"));
    return true;
  }
  return undefined;
}
export function onInput(e, ctx) {
  if (old) return old.onInput?.(e, ctx);
  if (now?.room === "episode") playerInput(e, $("#app"));
  if ((now?.room === "festival" || now?.room === "remember") && fui) fui.miniInput(e, $("#app"));
  if (e.target.matches?.("[data-bc-home-line]")) {
    const out = $("[data-bc-home-out]");
    out.textContent = e.target.value.trim();
    out.hidden = !out.textContent;
  }
}
export function onChange(e, ctx) {
  if (old) return old.onChange?.(e, ctx);
  if (now?.room === "film") return void import("../bridge-city/film.js").then((m) => m.filmChange(e, $("#app"), i18nFor(ctx)));
  if (now?.room === "print-kit") return void import("../bridge-city/print-kit.js").then((m) => m.kitChange(e, $("#app")));
  const pin = e.target.dataset?.bcPin;
  if (pin) return void import("../bridge-city/class-room.js").then((m) => (m.pinEpisode(pin, e.target.value), ctx.rerender()));
  const said = screenChange(e.target, i18nFor(ctx));
  if (said) {
    announce(said);
    ctx.rerender();
  }
}
export function onKey(e, ctx) {
  if (old) return old.onKey?.(e, ctx);
  if (now?.room === "episode") playerKey(e, ctx, $("#app"));
}
export function unmount() {
  old?.unmount?.();
  closePlayer();
  fui?.closeMini();
  undoPolish?.();
  undoPolish = null;
  closeAlbum();
  if (now?.room === "maker" || now?.room === "premiere") void import("../bridge-city/maker-ui.js").then((mk) => mk.closeRoom());
  dropVoice();
  if (now?.room === "projector") void import("../bridge-city/class-room.js").then((m) => m.closeProjector());
  if (now?.room === "film") void import("../bridge-city/film.js").then((m) => m.closeFilm());
  if (now?.room === "tour") void import("../bridge-city/tour-room.js").then((m) => m.closeTour());
  now = null;
}


// The learner's own screens: the city (Path home), the word album, my place and the class bridge.
import { getStudentName, setStudentName } from "../store.js";
import { BASE, formatDate, html, icon, raw, todayISO } from "../util.js";
import { SPOTS, cityMap, placeScene } from "./city-art.js";
import { placeArt } from "./art-places.js";
import { propPicture } from "./art-props.js";
import { foxArt } from "./art-cast.js";
import { at, frame } from "./art-core.js";
import { capsuleOf, loadCapsule } from "./capsule.js";
import { pathHref } from "./load.js";
import { BAND_MAP, DISTRICTS, EPISODES, PER_WEEK, epId, epNumber, seasonOf, standing, weekOf } from "./model.js";
import { districtProps, skyAt } from "./moments.js";
import { bandState, cardState, factOfDay, itemsOf, linesOf, loadCity, recordRecall, saveCity, stonesOf, trueFacts } from "./state.js";
import { pick, str } from "./task-ui.js";

export const foxPic = (pose = "idle", cls = "bc-tilo") => raw(frame(120, 124, at(60, 118, foxArt(pose, 116)), cls));
const go = (band, rest, label, cls = "btn") => html`<a class="${cls}" href="${pathHref(band, rest)}">${label}</a>`;
export const itemFinder = (index) => (band, id) => index?.[band]?.[id]?.[4] || "";
/** Where the light comes from: the clock of this device, nothing from the network. */
export function cityTime(now = new Date()) {
  const h = now.getHours();
  if (h < 6 || h >= 20) return "night";
  if (h < 9) return "morning";
  if (h >= 17) return "evening";
  const seed = Number(todayISO(now).replaceAll("-", ""));
  return seed % 11 === 0 ? (now.getMonth() === 11 || now.getMonth() < 2 ? "snow" : "rain") : "day";
}
/** The light and weather of this moment: the living city when its flag is on, otherwise the earlier clock-only light. */
export const skyOf = (base) => (base?.moments?.memorable_living_city ? skyAt(new Date()) : { time: cityTime(), weather: "clear", part: "", key: "", text: null });
/** The nickname on the city sign (first visit): real text beside the picture, never drawn into it. */
const citySign = (I, base) => {
  const name = base.moments?.memorable_first_visit ? getStudentName() : "";
  return name ? html`<div class="bc-citysign" data-bc-sign><span class="visually-hidden">${I.T("City sign:", "Letrero de la ciudad:")}</span> <span class="bc-citysign-name">${name}</span></div>` : "";
};
/** The doors to everything that is always open: each district's own activities, nothing locked. */
const FREE = { Listening: "Listening", Reading: "Reading", Speaking: "Speaking", Writing: "Writing" };
const freeHref = (band, domain, content) => (band === "k-1" || band === "2-3" ? `${BASE}/early?grades=${content}#${domain.toLowerCase()}` : `${BASE}/${FREE[domain]}?grades=${content}`);

export function greetingHTML(I, band, facts) {
  const name = getStudentName();
  const fact = factOfDay(facts);
  return html`<div class="bc-hello">${foxPic(fact ? "cheer" : "idle")}<div><h1 tabindex="-1" data-bc-focus>${name ? I.T(`Hello, ${name}.`, `Hola, ${name}.`) : I.T("Welcome to Bridge City.", "Te damos la bienvenida a Ciudad Puente.")}</h1>
    <p data-bc-fact="${fact ? fact.kind : "none"}">${fact ? pick(I, fact.t) : I.T("I am Tilo. A storm broke our bridge, and the city needs your words.", "Soy Tilo. Una tormenta rompió nuestro puente y la ciudad necesita tus palabras.")}</p>
    ${name ? "" : html`<form class="bc-name" data-bc-name><label>${I.T("What should I call you?", "¿Cómo te llamo?")} <input name="nick" maxlength="20" autocomplete="off" /></label><button class="btn small" type="submit">${I.T("Save", "Guardar")}</button> <span class="bc-small">${I.T("It stays on this device. A nickname is fine.", "Se queda en este dispositivo. Puede ser un apodo.")}</span></form>`}</div></div>`;
}

export function cityHTML(I, base) {
  const { band, content, index, calendar, ready } = base;
  const city = loadCity();
  const b = bandState(city, band);
  const st = standing(b, todayISO(), calendar.off);
  const n = Math.min(st.next, EPISODES);
  const id = epId(n);
  const ep = index[band]?.[id];
  const season = calendar.seasons[seasonOf(n) - 1];
  const stones = stonesOf(city, band, season.n);
  const items = itemsOf(city, itemFinder(index));
  const d = ep ? DISTRICTS[ep[2]] : null;
  const week = weekOf(n);
  const sky = skyOf(base);
  const title = ep ? [ep[0], ep[1]] : ["", ""];
  const today = st.state === "complete"
    ? html`<h2>${I.T("The bridge is open. You told the whole story.", "El puente está abierto. Contaste toda la historia.")}</h2><p>${I.T("You can read any episode again.", "Puedes volver a leer cualquier episodio.")}</p>`
    : st.state === "tomorrow"
      ? html`<p class="bc-tag">${icon("check")} ${I.T("Done for today", "Listo por hoy")}</p><h2>${I.T("The next episode opens on the next school day.", "El próximo episodio se abre el siguiente día de clases.")}</h2><p>${I.T("The whole city is open. Pick any place on the map.", "Toda la ciudad está abierta. Elige cualquier lugar del mapa.")}</p>`
      : html`<p class="bc-tag ${d?.cls || ""}">${d ? icon(d.icon) : ""} ${I.T("Today’s episode", "El episodio de hoy")}${d ? html` · ${pick(I, d.name)}` : ""}</p><h2>${pick(I, title)}</h2>
        <p>${st.waiting > 1 ? I.T(`${st.waiting} episodes are waiting for you. Start with this one.`, `${st.waiting} episodios te esperan. Empieza con este.`) : I.T("About three minutes.", "Unos tres minutos.")}</p>
        <p class="bc-go">${go(band, id, I.T("Open the episode", "Abrir el episodio"), "btn btn-primary btn-big")}</p>`;
  return html`<div class="bc bc-city" data-band="${band}">
    ${greetingHTML(I, band, trueFacts(city, band))}
    <section class="bc-today" aria-label="${I.S("Today’s episode", "El episodio de hoy")}">${today}</section>
    ${sky.text ? html`<p class="bc-small bc-sky" data-bc-sky="${sky.key}">${I.T(sky.text[0], sky.text[1])}</p>` : ""}
    <section class="bc-map" aria-labelledby="bcMap"><h2 id="bcMap" class="visually-hidden">${I.T("The city", "La ciudad")}</h2>
      ${raw(cityMap(band, { time: sky.time, weather: sky.weather, districts: sky.text ? districtProps(calendar, season.n) : {}, stage: st.state === "complete" ? 3 : season.n - 1, extra: Math.ceil(stones.laid / 2), items: items.slice(-8).map((x) => x.prop), decor: season.decor }))}
      ${citySign(I, base)}
      <ul class="bc-doors" role="list">${Object.entries(DISTRICTS).map(([domain, x]) => html`<li class="${x.cls}${ep?.[2] === domain && st.state === "ready" ? " is-today" : ""}" style="--x:${SPOTS[domain][0]}%;--y:${SPOTS[domain][1]}%"><a href="${freeHref(band, domain, content)}">${icon(x.icon)}<span><strong>${pick(I, x.name)}</strong> <span class="bc-small">${I.T(...WORD[domain])}</span></span></a></li>`)}</ul></section>
    <section aria-labelledby="bcWeek"><h2 id="bcWeek">${I.T(`Season ${season.n}: ${season.name[0]}. Week ${week}`, `Temporada ${season.n}: ${season.name[1]}. Semana ${week}`)}</h2>${weekHTML(I, { band, week, index, b, st })}</section>
    <nav class="bc-more" aria-label="${I.S("More in your city", "Más en tu ciudad")}">
      ${tile(I, band, "album", "book", ["My words", "Mis palabras"], wordLine(I, city))}
      ${tile(I, band, "place", "basket", ["My place", "Mi lugar"], I.T(`${items.length} things so far`, `${items.length} cosas hasta ahora`))}
      ${tile(I, band, "bridge", "stone", ["The bridge", "El puente"], I.T(`${stones.laid} stones this season`, `${stones.laid} piedras esta temporada`))}
      ${keepsakeTiles(I, base)}
      ${momentTiles(I, base)}
      <a class="bc-tile" href="${BASE}/road?grades=${content}">${raw(propPicture("map"))}<span><strong>${I.T("The whole year as a list", "Todo el año en una lista")}</strong></span></a></nav>
    ${ready ? "" : html`<p class="bc-small">${I.T("You are seeing a preview of this Path.", "Estás viendo una vista previa de este Camino.")}</p>`}
    <p class="bc-adult">${base.moments?.memorable_my_year ? html`${go(band, "classbook", I.T("Class book", "Libro de la clase"), "btn small")} ` : ""}${base.moments?.memorable_class_film ? html`${go(band, "film", I.T("Class film", "Película de la clase"), "btn small")} ` : ""}${base.moments?.memorable_printables ? html`${go(band, "print-kit", I.T("Print kit and Family Night", "Kit para imprimir y Noche familiar"), "btn small")} ` : ""}${go(band, "week", I.T("For teachers: this week", "Para docentes: esta semana"), "btn small")} ${go(band, `home/${epId(Math.max(1, st.state === "ready" ? n - 1 : st.next - 1))}`, I.T("For families", "Para familias"), "btn small")}</p></div>`;
}
/** Doors to the keepsakes (flags memorable_time_capsule, memorable_my_year). The capsule's words are never read here, only whether one is sealed. */
function keepsakeTiles(I, base) {
  const { band, moments } = base;
  const sealed = moments?.memorable_time_capsule && band !== "k-1" ? capsuleOf(loadCapsule(), band) : null;
  return html`${moments?.memorable_time_capsule && band !== "k-1" ? tile(I, band, "capsule", "letter", ["Time capsule", "Cápsula del tiempo"], sealed ? I.T(`Sealed on ${formatDate(sealed.t.slice(0, 10))}`, `Sellada el ${formatDate(sealed.t.slice(0, 10))}`) : I.T("Seal one sentence about you", "Sella una oración sobre ti")) : ""}${moments?.memorable_my_year ? tile(I, band, "year", "book", ["My Year in Bridge City", "Mi año en Ciudad Puente"], I.T("A book to print", "Un libro para imprimir")) : ""}`;
}
/** Doors to the Episode Maker, the festivals and "remember me" (flags memorable_episode_maker, memorable_festivals, memorable_growing_characters). Grade K-1 does not type, so it has no Maker. */
function momentTiles(I, base) {
  const { band, moments } = base;
  const typing = band !== "k-1";
  return html`${moments?.memorable_episode_maker && typing ? tile(I, band, "maker", "ticket", ["Make an episode", "Haz un episodio"], I.T("Build your own story", "Crea tu propia historia")) : ""}${moments?.memorable_festivals ? tile(I, band, "festival", "star", ["Festivals", "Fiestas"], I.T("Celebrations in the city", "Celebraciones en la ciudad")) : ""}${moments?.memorable_growing_characters && typing ? tile(I, band, "remember", "tree", ["Remember me?", "¿Te acuerdas de mí?"], I.T("See your friends grow up", "Mira crecer a tus amigos")) : ""}`;
}
const WORD = { Listening: ["Listening", "Escuchar"], Reading: ["Reading", "Leer"], Speaking: ["Speaking", "Hablar"], Writing: ["Writing", "Escribir"] };
const tile = (I, band, rest, prop, name, line) => html`<a class="bc-tile" href="${pathHref(band, rest)}">${raw(propPicture(prop))}<span><strong>${pick(I, name)}</strong><span class="bc-small">${line}</span></span></a>`;
function wordLine(I, city) {
  const cards = Object.values(city.words).map((c) => cardState(c));
  const due = cards.filter((c) => c.due).length;
  return due ? I.T(`${due} sleepy cards to wake up`, `${due} tarjetas con sueño por despertar`) : I.T(`${cards.length} cards`, `${cards.length} tarjetas`);
}

export function weekHTML(I, { band, week, index, b, st }) {
  const from = (week - 1) * PER_WEEK + 1;
  return html`<ol class="bc-week">${[0, 1, 2, 3, 4].map((i) => {
    const n = from + i;
    const id = epId(n);
    const e = index[band]?.[id];
    if (!e) return "";
    const d = DISTRICTS[e[2]];
    const done = b.done?.[id];
    const open = done || n <= st.open;
    const state = done ? (done.stage === "independent" ? I.T("Done on your own", "Hecho por tu cuenta") : I.T("Done with help", "Hecho con ayuda")) : n === st.next && open ? I.T("Ready", "Listo") : open ? I.T("Waiting for you", "Te espera") : I.T("Opens later", "Se abre después");
    const inside = html`<span class="bc-day-n">${n}</span><span class="bc-day-t">${pick(I, [e[0], e[1]])}</span><span class="bc-small">${icon(d.icon)} ${pick(I, d.name)}</span><span class="bc-day-s">${done ? icon("check") : ""} ${state}</span>`;
    return html`<li class="${d.cls}${done ? " is-done" : ""}${n === st.next && open ? " is-next" : ""}">${done || n === st.next && open ? html`<a href="${pathHref(band, id)}">${inside}</a>` : html`<div>${inside}</div>`}</li>`;
  })}</ol>`;
}

// ── the living word collection ───────────────────────────────────────────────
let quiz = { word: "", shown: false };
export function albumHTML(I, { band }) {
  const city = loadCity();
  const all = Object.values(city.words).sort((a, b) => String(a.met).localeCompare(String(b.met)));
  const rows = all.map((c) => ({ c, s: cardState(c) }));
  const due = rows.filter((r) => r.s.due);
  const q = rows.find((r) => r.c.w === quiz.word) || null;
  const STAGE = { sketch: ["Sketch: you met this word", "Boceto: conociste esta palabra"], color: ["In color: you used it on your own", "En color: la usaste por tu cuenta"], gold: ["Gold edge: you used it and remembered it", "Borde dorado: la usaste y la recordaste"] };
  return html`<div class="bc bc-album">${back(I, band)}<h1 tabindex="-1" data-bc-focus>${I.T("My words", "Mis palabras")}</h1>
    <p>${I.T("A card starts as a sketch. It gets its color when you use the word in a sentence of your own, anywhere on this site. It gets a gold edge when you also remember it after 1, 3 and 7 days.", "Una tarjeta empieza como boceto. Toma color cuando usas la palabra en una oración tuya, en cualquier parte de este sitio. Recibe un borde dorado cuando además la recuerdas después de 1, 3 y 7 días.")}</p>
    ${q ? html`<section class="bc-wake" aria-labelledby="bcWake"><h2 id="bcWake" tabindex="-1">${I.T("Which word means this?", "¿Qué palabra significa esto?")}</h2><p class="bc-def">${pick(I, q.c.def)}</p>
        <p class="bc-go">${wakeChoices(rows, q.c).map((w) => html`<button type="button" class="btn btn-big" data-bc="wake" data-v="${w}" lang="en">${w}</button> `)}</p><p role="status" data-bc-wake></p></section>`
      : due.length ? html`<p class="bc-go"><button type="button" class="btn btn-primary btn-big" data-bc="wake-start" data-v="${due[0].c.w}">${I.T(`Wake up ${due.length} sleepy cards`, `Despertar ${due.length} tarjetas con sueño`)}</button></p>` : ""}
    ${rows.length ? html`<ul class="bc-cards" role="list">${rows.map(({ c, s }) => html`<li class="bc-card is-${s.stage}${s.due ? " is-sleepy" : ""}">${raw(propPicture(c.pic || "book"))}<strong lang="en">${c.w}</strong><span lang="es">${c.es}</span><span class="bc-small" lang="en">${c.def[0]}</span><em lang="en">${c.ex}</em><span class="bc-card-s">${pick(I, STAGE[s.stage])}${s.due ? html`. ${I.T("Sleepy today", "Hoy tiene sueño")}` : ""}</span></li>`)}</ul>`
      : html`<p class="bc-empty">${I.T("Every episode gives you three words. Your first cards come with your first episode.", "Cada episodio te da tres palabras. Tus primeras tarjetas llegan con tu primer episodio.")}</p>`}
    ${rows.length ? html`<p><button type="button" class="btn" data-bc="print">${icon("print")} ${I.T("Print my cards", "Imprimir mis tarjetas")}</button></p>` : ""}</div>`;
}
function wakeChoices(rows, card) {
  const others = rows.map((r) => r.c.w).filter((w) => w !== card.w);
  const k = (card.w.length * 7 + others.length) % Math.max(1, others.length);
  const two = [...others.slice(k), ...others.slice(0, k)].slice(0, 2);
  return [card.w, ...two].sort((a, b) => a.localeCompare(b));
}
export function albumClick(b, I, root, rerender) {
  if (b.dataset.bc === "wake-start") {
    quiz = { word: b.dataset.v, tries: 0 };
    rerender("#bcWake");
    return true;
  }
  if (b.dataset.bc !== "wake") return false;
  const right = b.dataset.v === quiz.word;
  recordRecall(quiz.word, right, right && !quiz.tries);
  if (!right) {
    quiz.tries++;
    root.querySelector("[data-bc-wake]").textContent = I.S("Not that one. Read the meaning again and try another word.", "Esa no. Lee otra vez el significado y prueba otra palabra.");
    return true;
  }
  const next = Object.values(loadCity().words).find((c) => c.w !== quiz.word && cardState(c).due);
  quiz = { word: next?.w || "", tries: 0 };
  rerender(next ? "#bcWake" : "h1", I.S("Yes. That card is awake.", "Sí. Esa tarjeta ya despertó."));
  return true;
}
export const closeAlbum = () => (quiz = { word: "", tries: 0 });

const back = (I, band) => html`<p class="bc-back"><a class="btn small" href="${pathHref(band)}">${icon("arrow-left")} ${I.T("Back to the city", "Volver a la ciudad")}</a></p>`;
export { back as backHTML };

export function placeHTML(I, base) {
  const { band, index } = base;
  const city = loadCity();
  const items = itemsOf(city, itemFinder(index));
  const lines = linesOf(city, band).filter((l) => !l.spoken);
  const shown = lines.filter((l) => city.shown.includes(`${band}/${l.id}`));
  const homes = Object.entries(DISTRICTS);
  return html`<div class="bc bc-place">${back(I, band)}<h1 tabindex="-1" data-bc-focus>${I.T("My place in the city", "Mi lugar en la ciudad")}</h1>
    <fieldset class="bc-homes"><legend>${I.T("Where is your stall?", "¿Dónde está tu puesto?")}</legend>${homes.map(([, d]) => html`<label class="bc-bin"><input type="radio" name="bcHome" value="${d.id}" data-bc-home ${raw(city.home === d.id ? "checked" : "")} />${icon(d.icon)} ${pick(I, d.name)}</label>`)}</fieldset>
    <div class="bc-pic" role="img" aria-label="${items.length ? I.S(`Your stall holds: ${items.map((x) => x.prop).join(", ")}.`, `Tu puesto tiene ${items.length} cosas.`) : I.S("Your stall is empty for now.", "Tu puesto está vacío por ahora.")}">${raw(placeScene(items.map((x) => x.prop), { time: skyOf(base).time }))}</div>
    <p>${I.T("Each episode you finish brings one thing. So does every third piece of work you do on your own anywhere else on this site.", "Cada episodio que terminas trae una cosa. También cada tercer trabajo que haces por tu cuenta en cualquier otra parte de este sitio.")}</p>
    <section aria-labelledby="bcWin"><h2 id="bcWin">${I.T("My window", "Mi vitrina")}</h2><p class="bc-small">${I.T("Choose the sentences you want in your window. They stay on this device.", "Elige las oraciones que quieres en tu vitrina. Se quedan en este dispositivo.")}</p>
      ${shown.length ? html`<ul class="bc-window" role="list">${shown.map((l) => html`<li><blockquote lang="en">${l.line}</blockquote></li>`)}</ul>` : ""}
      ${lines.length ? html`<ul class="bc-pick" role="list">${lines.map((l) => html`<li><label class="bc-check"><input type="checkbox" data-bc-show value="${band}/${l.id}" ${raw(city.shown.includes(`${band}/${l.id}`) ? "checked" : "")} /> <span lang="en">${l.line}</span> <span class="bc-small">${formatDate(l.t.slice(0, 10))}</span></label></li>`)}</ul>` : html`<p class="bc-empty">${I.T("Your sentences will be here after your first episode.", "Tus oraciones estarán aquí después de tu primer episodio.")}</p>`}</section></div>`;
}

export function bridgeHTML(I, base) {
  const { band, calendar } = base;
  const city = loadCity();
  const cls = city.extra.klass?.[band];
  return html`<div class="bc bc-bridge">${back(I, band)}<h1 tabindex="-1" data-bc-focus>${I.T("The bridge", "El puente")}</h1>
    <p>${I.T("Every finished episode puts one stone in the bridge. A stone is golden when you did the episode on your own.", "Cada episodio terminado pone una piedra en el puente. La piedra es dorada cuando hiciste el episodio por tu cuenta.")}</p>
    ${calendar.seasons.map((s) => {
      const x = stonesOf(city, band, s.n);
      const full = x.laid >= x.of;
      return html`<section class="bc-season" aria-labelledby="bcS${s.n}"><h2 id="bcS${s.n}">${I.T(`Season ${s.n}: ${s.name[0]}`, `Temporada ${s.n}: ${s.name[1]}`)}</h2>
        ${x.laid || s.n === 1 ? html`<div class="bc-pic">${raw(placeArt("bridge", skyOf(base).time, { stage: full ? s.n : s.n - 1, extra: Math.ceil((x.laid / x.of) * 12) }))}</div>` : ""}
        <p class="bc-stones" role="img" aria-label="${I.S(`${x.laid} of ${x.of} stones, ${x.alone} on your own`, `${x.laid} de ${x.of} piedras, ${x.alone} por tu cuenta`)}">${raw(Array.from({ length: x.of }, (_, i) => `<i class="${i < x.alone ? "is-gold" : i < x.laid ? "is-on" : ""}"></i>`).join(""))}</p>
        <p>${full ? pick(I, s.stage) : I.T(`${x.laid} of ${x.of} stones. ${x.alone} on your own.`, `${x.laid} de ${x.of} piedras. ${x.alone} por tu cuenta.`)}</p></section>`;
    })}
    ${cls ? html`<section aria-labelledby="bcClass"><h2 id="bcClass">${I.T("The class bridge on this device", "El puente de la clase en este dispositivo")}</h2><p>${I.T(`${cls.stones || 0} stones from the whole class.`, `${cls.stones || 0} piedras de toda la clase.`)}</p></section>` : ""}</div>`;
}

/** Small changes that only touch the saved city: a nickname, the stall's district, the window. */
export function screenChange(t, I) {
  const city = loadCity();
  if (t.matches("[data-bc-home]")) city.home = t.value;
  else if (t.matches("[data-bc-show]")) city.shown = t.checked ? [...new Set([...city.shown, t.value])] : city.shown.filter((x) => x !== t.value);
  else return false;
  saveCity(city);
  return I.S("Saved on this device.", "Guardado en este dispositivo.");
}
export function saveName(form) {
  const v = String(new FormData(form).get("nick") || "").trim();
  if (v) setStudentName(v);
  return Boolean(v);
}
export const lastDone = (band) => Object.keys(loadCity().bands[band]?.done || {}).sort((a, b) => epNumber(a) - epNumber(b)).at(-1) || "";
export const contentOf = (band, current) => (BAND_MAP[band].content.includes(current) ? current : BAND_MAP[band].content.at(-1));

// Families: teach the episode at home, send a postcard, watch the Spanish cut. Nothing here is sent anywhere: a postcard is
// printed or saved as a picture on this device. The child's English stays the child's English; it is never machine-translated.
import { announce, html, icon, raw } from "../util.js";
import { panelArt } from "./art-places.js";
import { pathHref } from "./load.js";
import { epNumber, seasonOf } from "./model.js";
import { panelHTML } from "./player.js";
import { backHTML } from "./screens.js";
import { loadCity } from "./state.js";
import { say } from "./voice.js";

const art = (ep) => ({ stage: seasonOf(epNumber(ep.id)) - 1 });
const both = (p) => html`<p lang="es">${p[1]}</p><p lang="en" class="bc-small">${p[0]}</p>`;
const doneOf = (ep) => loadCity().bands[ep.band]?.done?.[ep.id] || null;
const endPanel = (ep) => ep[doneOf(ep)?.path || "strong"][0];

export function homeHTML(I, ep) {
  const d = doneOf(ep);
  return html`<div class="bc bc-home">${backHTML(I, ep.band)}
    <h1 tabindex="-1" data-bc-focus>${I.T("Teach it at home", "Enséñalo en casa")}</h1>
    <p>${I.T("Your child is the teacher tonight. It takes about five minutes, and you can use your own language.", "Esta noche su hijo o hija enseña. Toma unos cinco minutos y ustedes pueden usar su propio idioma.")}</p>
    <ol class="bc-teach">
      <li><h2>${I.T("1. Your child tells the story", "1. Su hijo o hija cuenta la historia")}</h2><div class="bc-strip" aria-hidden="true">${[ep.open[0], ep.open.at(-1), endPanel(ep)].map((p) => raw(panelArt(p, ep.band, art(ep))))}</div>
        <p>${I.T("In English, with this start:", "En inglés, con este comienzo:")} <strong lang="en">At first, ___. Then ___. In the end, ___.</strong></p></li>
      <li><h2>${I.T("2. Your family answers out loud", "2. Su familia contesta en voz alta")}</h2><p>${I.T("In the language you speak at home:", "En el idioma que hablan en casa:")}</p><blockquote class="bc-text">${both(ep.home.q)}</blockquote></li>
      <li><h2>${I.T("3. Your child writes your answer in English", "3. Su hijo o hija escribe la respuesta en inglés")}</h2><p lang="en"><strong>${ep.home.frame}</strong></p>
        <label class="bc-write"><span class="bc-small">${I.T("Write it here for the postcard, or on paper.", "Escríbanla aquí para la postal, o en papel.")}</span><textarea rows="2" maxlength="160" data-bc-home-line lang="en"></textarea></label></li></ol>
    <section aria-labelledby="bcPost"><h2 id="bcPost">${I.T("A postcard from Bridge City", "Una postal de Ciudad Puente")}</h2>${postcardHTML(I, ep, d?.line || "")}
      <p class="bc-go"><button type="button" class="btn btn-primary" data-bc="card-save">${icon("download")} ${I.T("Save as a picture", "Guardar como imagen")}</button> <button type="button" class="btn" data-bc="print">${icon("print")} ${I.T("Print", "Imprimir")}</button></p>
      <p class="bc-small">${I.T("The postcard is made on this device. We do not receive it.", "La postal se hace en este dispositivo. Nosotros no la recibimos.")}</p></section>
    <p><a class="btn btn-big" href="${pathHref(ep.band, `cine/${ep.id}`)}">${icon("play")} ${I.T("See the episode in Spanish", "Ver el episodio en español")}</a></p></div>`;
}
export function postcardHTML(I, ep, line) {
  const p = endPanel(ep);
  return html`<article class="bc-postcard" data-bc-postcard><div class="bc-pic" role="img" aria-label="${I.S(p.alt[0], p.alt[1])}">${raw(panelArt(p, ep.band, art(ep)))}</div>
    <div class="bc-postcard-text"><p lang="es">${ep.sum[1]}</p><p lang="en" class="bc-small">${ep.sum[0]}</p>
      ${line ? html`<p lang="es" class="bc-small">Así lo dijo su hijo o hija en inglés:</p><blockquote lang="en" class="bc-mine">${line}</blockquote>` : html`<p class="bc-small">${I.T("The sentence your child makes in the episode goes here.", "Aquí va la oración que su hijo o hija hace en el episodio.")}</p>`}
      <p class="bc-mine" lang="en" data-bc-home-out hidden></p></div></article>`;
}

/** Draws the postcard to a PNG in this tab and hands it to the browser's own download. */
export async function savePostcard(ep, homeLine, I) {
  const W = 1200;
  const H = 1500;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = canvas.getContext("2d");
  g.fillStyle = "#F7F4EC";
  g.fillRect(0, 0, W, H);
  const svg = panelArt(endPanel(ep), ep.band, art(ep)).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750"');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  g.drawImage(img, 0, 0, W, 750);
  let y = 830;
  const write = (text, font, color, lead) => {
    g.font = font;
    g.fillStyle = color;
    let row = "";
    for (const w of text.split(/\s+/)) {
      if (g.measureText(`${row} ${w}`).width > W - 140 && row) {
        g.fillText(row, 70, y);
        y += lead;
        row = w;
      } else row = row ? `${row} ${w}` : w;
    }
    if (row) g.fillText(row, 70, y);
    y += lead + 14;
  };
  write(ep.sum[1], "600 38px system-ui, sans-serif", "#17324D", 48);
  write(ep.sum[0], "30px system-ui, sans-serif", "#3F4C5E", 40);
  const line = doneOf(ep)?.line;
  if (line) write(`“${line}”`, "italic 40px Georgia, serif", "#17324D", 52);
  if (homeLine) write(`“${homeLine}”`, "italic 36px Georgia, serif", "#884326", 48);
  g.font = "28px system-ui, sans-serif";
  g.fillStyle = "#3F4C5E";
  g.fillText("Ciudad Puente · Bridge City", 70, H - 50);
  const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `bridge-city-${ep.id}.png` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  announce(I.S("The postcard is saved on this device.", "La postal está guardada en este dispositivo."));
}

/** The Spanish cut: the same episode, panel after panel, narrated in Spanish. The family turns the pages or lets it run. */
export const cutPanels = (ep) => {
  const path = doneOf(ep)?.path || "strong";
  return [...ep.open.map((p, i) => [`open${i}`, p]), ...ep[path].map((p, i) => [`${path}${i}`, p]), ...ep.end.map((p, i) => [`end${i}`, p])];
};
const ES = { T: (_, es) => raw(`<span lang="es">${String(es).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</span>`), S: (_, es) => es, mode: "es", spanish: true };
export function cutHTML(I, ep, i) {
  const list = cutPanels(ep);
  return html`<div class="bc bc-cut" lang="es">${backHTML(ES, ep.band)}<h1 tabindex="-1" data-bc-focus>${ep.title[1]}</h1>${panelHTML(ES, list[i][1], ep.band, art(ep))}
    <p class="bc-small">${i + 1} de ${list.length}</p><div class="bc-nav"><button type="button" class="btn" data-bc="cut" data-v="${i - 1}" ${i ? "" : raw('aria-disabled="true"')}>Atrás</button>
      <button type="button" class="btn btn-primary btn-big" data-bc="cut-play">${icon("play")} Escuchar todo</button>
      <button type="button" class="btn" data-bc="cut" data-v="${i + 1}" ${i < list.length - 1 ? "" : raw('aria-disabled="true"')}>Siguiente</button></div></div>`;
}
export async function playCut(ep, from, show) {
  const list = cutPanels(ep);
  for (let i = from; i < list.length; i++) {
    show(i);
    const [key, p] = list[i];
    const heard = await say(ep, [{ key, text: p.t }, ...(p.say ? [{ key: `${key}s`, text: [p.say[1], p.say[2]] }] : [])], "es");
    if (!heard) return;
  }
}

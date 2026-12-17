// /class/quest?code=ABC234: the Class Quest for a projector. It reads the public class page (title and class totals),
// asks again every 20 seconds, and shows nothing about any one student.
import { classInfo } from "../../../shared/class-platform/client.js";
import { isQuest } from "../../../shared/class-platform/contract.js";
import { engageFlags } from "../engage/flags.js";
import { i18nFor } from "../i18n.js";
import { joinCodeFromSearch } from "../class/session.js";
import { BASE, ensureStylesheet, html, icon } from "../util.js";
import { offPage } from "../quick-builder/play.js";
import { mountQuest } from "./panel.js";

let stop = null;
const codeOf = () => (new URLSearchParams(location.search).get("code") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) || joinCodeFromSearch(location.search);

export async function render(ctx) {
  const I = i18nFor(ctx);
  await ensureStylesheet("class-quests.css");
  const title = I.S("Class quest", "Misión de la clase");
  if (!(await engageFlags()).class_quests) return offPage(I, title);
  return {
    title,
    html: html`<div class="cq-screen" data-cq-screen>
      <div class="cq-bar"><a class="btn" href="${BASE}/class">${icon("arrow-left")}${I.T("Close", "Cerrar")}</a><button type="button" class="btn" data-cq-full>${I.T("Full screen", "Pantalla completa")}</button></div>
      <div data-cq-host><h1 class="cq-wait" tabindex="-1">${I.T("Looking for the class quest", "Buscando la misión de la clase")}</h1></div>
    </div>`,
  };
}

export function mount(root, ctx) {
  unmount();
  const host = root.querySelector("[data-cq-host]");
  if (!host) return;
  const I = i18nFor(ctx);
  document.documentElement.dataset.cqScreen = "";
  let quest = null;
  let live = true;
  const say = (text) => {
    quest?.unmount();
    quest = null;
    host.innerHTML = `<h1 class="cq-wait" tabindex="-1"></h1>`;
    host.firstElementChild.textContent = text;
  };
  async function load() {
    const info = await classInfo(codeOf());
    if (!live) return;
    if (info.ok && isQuest(info.goal)) {
      quest ||= mountQuest(host, { I, big: true });
      quest.update(info.goal);
    } else if (info.ok) say(I.S("This class has no quest yet.", "Esta clase todavía no tiene una misión."));
    else if (!quest) say(I.S("That class code did not work. Open this page from the class panel.", "Ese código de clase no funcionó. Abre esta página desde el panel de la clase.")); // a lost connection keeps the last picture
  }
  const full = root.querySelector("[data-cq-full]");
  full.hidden = !document.documentElement.requestFullscreen;
  full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  void load();
  const timer = setInterval(load, 20_000);
  stop = () => {
    live = false;
    clearInterval(timer);
    quest?.unmount();
    delete document.documentElement.dataset.cqScreen;
  };
}
export function unmount() {
  stop?.();
  stop = null;
}

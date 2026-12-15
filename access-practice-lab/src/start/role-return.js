// The returning visitor's "Continue as …" in the home hero. Loaded by views/home.js after first paint, and only when
// this device already has a role (src/audience.js). It never redirects: the doors below keep working as they did, Switch
// points at them, and Forget removes the role. The bar takes the place of the hero's lead line and keeps the space that
// line had, so nothing under it moves.
import { AUDIENCE_KEY, audienceRecord, forgetAudience, roleHome } from "../audience.js";
import { announce, ensureStylesheet, html, icon, storage, toHtml } from "../util.js";

const CONTINUE = {
  teacher: ["Continue as a teacher", "Continuar como docente"],
  student: ["Continue as a student", "Continuar como estudiante"],
  family: ["Continue as a family member", "Continuar como familia"],
};

/** The bar's markup for a saved role, or "" when this device has none. */
export function roleReturnHTML(I, record) {
  const label = CONTINUE[record.audience];
  if (!label) return "";
  return html`<div class="rs-return" role="group" aria-label="${I.S("Welcome back", "Hola de nuevo")}">
    <a class="rs-return-go" href="${roleHome(record)}" data-role-continue="${record.audience}">${I.T(...label)} ${icon("arrow-right")}</a>
    <button type="button" class="rs-return-alt" data-role-switch>${I.T("Switch", "Cambiar")}</button>
    <button type="button" class="rs-return-alt" data-role-forget>${I.T("Forget", "Olvidar")}<span class="visually-hidden"> ${I.T("my role on this device", "mi opción en este dispositivo")}</span></button>
  </div>`;
}

let off = null;
export function unmountRoleReturn() {
  off?.();
  off = null;
}

export async function mountRoleReturn(root, I) {
  unmountRoleReturn();
  let gone = false;
  off = () => {
    gone = true;
  };
  await ensureStylesheet("role-start.css");
  const lead = root.querySelector(".lpa-lead");
  const markup = roleReturnHTML(I, audienceRecord(storage.get(AUDIENCE_KEY)));
  if (gone || !lead?.isConnected || !markup) return;

  const column = lead.parentElement;
  const height = column.getBoundingClientRect().height;
  const holder = document.createElement("div");
  holder.className = "rs-return-slot";
  holder.innerHTML = toHtml(markup);
  lead.after(holder);
  lead.hidden = true;
  // Keep the text column exactly as tall as it was: a shorter bar leaves room below it, a taller one (two rows on a
  // narrow phone) uses the hero's own bottom padding. The column, not the hero: beside the picture on a wide screen the
  // picture sets the hero's least height, which would hide part of the difference. One task, so no frame shows it.
  holder.style.marginBottom = `${height - column.getBoundingClientRect().height}px`;

  const onClick = (e) => {
    if (e.target.closest("[data-role-switch]")) {
      const door = document.querySelector("#homeDoors a");
      document.getElementById("homeDoors")?.scrollIntoView({ block: "nearest" });
      door?.focus({ preventScroll: true });
      announce(I.S("Choose a different role.", "Elige otra opción."), { toast: false });
    } else if (e.target.closest("[data-role-forget]")) {
      forgetAudience();
      restore();
      document.getElementById("homeTitle")?.focus({ preventScroll: true });
      announce(
        I.S(
          "Your role is forgotten on this device. Saved work is still here.",
          "Este dispositivo ya no recuerda tu opción. El trabajo guardado sigue aquí.",
        ),
      );
    }
  };
  const restore = () => {
    holder.remove();
    lead.hidden = false;
  };
  holder.addEventListener("click", onClick);
  off = () => {
    gone = true;
    holder.removeEventListener("click", onClick);
  };
}

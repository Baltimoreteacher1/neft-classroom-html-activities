// Bridge City first visit (flag memorable_first_visit): once per device, a short skippable welcome the first time a room opens.
//   student: Tilo crosses the bridge, asks for a nickname and paints it on a city sign (the name is the one the rest of the lab
//            already keeps on this device: store.js setStudentName)
//   teacher: "Your class in Bridge City", ending at the class bridge on the projector
//   family:  a bilingual welcome postcard
// Every step has Skip. Nothing is fetched, sent or stored except the name and a "seen" mark on this device (moments.js).
import { getStudentName, setStudentName } from "../store.js";
import { html, raw, toHtml } from "../util.js";
import { placeArt } from "./art-places.js";
import { pathHref } from "./load.js";
import { epId } from "./model.js";
import { loadMoments, markSeen, saveMoments, wasSeen } from "./moments.js";
import { foxPic } from "./screens.js";
import { loadCity } from "./state.js";

const KINDS = { city: "student", week: "teacher", home: "family" };
/** The key a kind is remembered under: a student's first visit is per band, the other two are per device. */
const seenKey = (kind, band) => (kind === "student" ? `city:${band}` : kind);
const both = (en, es) =>
  html`<span lang="es">${es}</span> <span lang="en" class="bc-small">${en}</span>`;

const steps = {
  student: (I, s) => [
    {
      art: "fox",
      h: I.T("Hi, I’m Tilo.", "Hola, soy Tilo."),
      p: I.T(
        "I just walked out on the bridge to meet you. It is not finished, but it holds a fox.",
        "Acabo de caminar por el puente para conocerte. Todavía no está terminado, pero aguanta a un zorro.",
      ),
    },
    {
      art: "fox",
      h: I.T("What should I call you?", "¿Cómo te llamo?"),
      p: I.T(
        "A nickname is fine. It stays on this device.",
        "Puede ser un apodo. Se queda en este dispositivo.",
      ),
      ask: true,
    },
    {
      art: "sign",
      h: I.T(`There it is, ${s.name}.`, `Ahí está, ${s.name}.`),
      p: I.T(
        "Your name is on the city sign. Welcome to Bridge City.",
        "Tu nombre está en el letrero de la ciudad. Te damos la bienvenida a Ciudad Puente.",
      ),
      last: I.T("Go to the city", "Ir a la ciudad"),
    },
  ],
  teacher: (I, s) => [
    {
      art: "market",
      h: I.T("Your class in Bridge City", "Su clase en Ciudad Puente"),
      p: I.T(
        "Each school day your class opens one short story. The story stops, and the class needs words to go on.",
        "Cada día de clases su clase abre una historia corta. La historia se detiene y la clase necesita palabras para seguir.",
      ),
    },
    {
      art: "plaza",
      h: I.T("Ten minutes on the projector", "Diez minutos en el proyector"),
      p: I.T(
        "Partners talk, the class votes on an answer with reasons, fixes a sign, and you tap in the hands you count. There are no accounts. Nothing leaves this device.",
        "Las parejas conversan, la clase vota por una respuesta con razones, arregla un letrero y usted anota las manos que cuenta. No hay cuentas. Nada sale de este dispositivo.",
      ),
    },
    {
      art: "bridge",
      h: I.T("The class bridge", "El puente de la clase"),
      p: I.T(
        `Every session adds stones to the class bridge (${s.stones} so far). Open it on the projector to start.`,
        `Cada sesión agrega piedras al puente de la clase (${s.stones} hasta ahora). Ábralo en el proyector para empezar.`,
      ),
      last: I.T(
        "Open the class bridge on the projector",
        "Abrir el puente de la clase en el proyector",
      ),
      go: s.projector,
    },
  ],
  family: () => [
    {
      art: "market",
      card: true,
      h: both("Welcome to Bridge City", "Bienvenidos a Ciudad Puente"),
      p: both(
        "A storm broke the city’s bridge. Your child helps build it again with English words.",
        "Una tormenta rompió el puente de la ciudad. Su hijo o hija ayuda a construirlo otra vez con palabras en inglés.",
      ),
    },
    {
      art: "bridge",
      card: true,
      h: both("What to do tonight", "Qué hacer esta noche"),
      list: [
        both(
          "Your child tells you the story in English.",
          "Su hijo o hija le cuenta la historia en inglés.",
        ),
        both(
          "You answer one question in your own language.",
          "Ustedes contestan una pregunta en su idioma.",
        ),
        both(
          "Your child writes one sentence in English for the postcard.",
          "Su hijo o hija escribe una oración en inglés para la postal.",
        ),
      ],
      p: both(
        "The postcard is made on this device. We do not receive it.",
        "La postal se hace en este dispositivo. Nosotros no la recibimos.",
      ),
      last: both("Got it", "Entendido"),
    },
  ],
};

const picture = (step, band) => {
  if (step.art === "fox")
    return html`<div class="bc-first-scene">
      <div class="bc-pic" aria-hidden="true">
        ${raw(placeArt("bridge", "morning", { stage: 1 }))}
      </div>
      <span class="bc-first-fox">${foxPic("stand", "bc-tilo")}</span>
    </div>`;
  if (step.art === "sign")
    return html`<div class="bc-first-scene">
      <div class="bc-pic" aria-hidden="true">
        ${raw(placeArt("bridge", "morning", { stage: 1 }))}
      </div>
      <span class="bc-first-fox is-landed">${foxPic("cheer", "bc-tilo")}</span>
    </div>`;
  return html`<div class="bc-pic" aria-hidden="true">
    ${raw(placeArt(step.art === "bridge" ? "bridge" : step.art, "day", { stage: 1, extra: step.art === "bridge" ? 3 : 0 }))}
  </div>`;
};

/** Shows the first visit of this room once on this device. Returns true when it was shown. */
export function mountFirstVisit(root, ctx, I) {
  const { band, room, id } = ctx.route;
  const kind = KINDS[room] || (room === "" ? "student" : "");
  const host = root.querySelector(".bc");
  if (!kind || !host || host.querySelector("[data-bc-first]")) return false;
  const m = loadMoments();
  const key = seenKey(kind, band);
  if (wasSeen(m, key)) return false;
  saveMoments(markSeen(m, key)); // seen the moment it opens: a reload or a back button never shows it twice

  const week = Math.max(1, Number(id) || 1);
  const state = {
    i: 0,
    name: getStudentName(),
    stones: loadCity().extra.klass?.[band]?.stones || 0,
    projector: pathHref(band, `projector/${epId((week - 1) * 5 + 1)}`),
  };
  const box = document.createElement("section");
  box.className = `bc-first bc-first-${kind}`;
  box.dataset.bcFirst = kind;
  box.setAttribute("aria-label", I.S("Welcome", "Bienvenida"));
  host.prepend(box);

  const paint = (focus) => {
    const list = steps[kind](I, state);
    const step = list[state.i];
    const last = state.i === list.length - 1;
    box.innerHTML = toHtml(
      html`<div class="bc-first-card${step.card ? " is-postcard" : ""}">
        ${picture(step, band)}
        <div class="bc-first-text">
          <p class="bc-small">${state.i + 1} / ${list.length}</p>
          <h2 tabindex="-1" data-bc-first-focus>${step.h}</h2>
          <p>${step.p}</p>
          ${
            step.list
              ? html`<ol>
                  ${step.list.map((x) => html`<li>${x}</li>`)}
                </ol>`
              : ""
          }
          ${step.art === "sign" ? html`<div class="bc-citysign" data-bc-sign><span class="visually-hidden">${I.T("City sign:", "Letrero de la ciudad:")}</span> <span class="bc-citysign-name">${state.name}</span></div>` : ""}
          ${
            step.ask
              ? html`<form class="bc-name" data-bc-first-form>
                    <label
                      >${I.T("Your name or nickname", "Tu nombre o apodo")}
                      <input
                        name="nick"
                        maxlength="20"
                        autocomplete="off"
                        value="${state.name}" /></label
                    ><button class="btn btn-primary" type="submit">
                      ${I.T("Paint it on the sign", "Pintarlo en el letrero")}
                    </button>
                  </form>
                  <p role="status" class="bc-small" data-bc-first-note></p>`
              : ""
          }
          <p class="bc-go">
            ${step.ask ? "" : step.go ? html`<a class="btn btn-primary" href="${step.go}" data-bc-first-go>${step.last}</a>` : html`<button type="button" class="btn btn-primary" data-bc-first-next>${step.last || I.T("Next", "Siguiente")}</button>`}
            <button type="button" class="btn" data-bc-first-skip>
              ${kind === "family" ? both("Skip", "Omitir") : I.T("Skip", "Omitir")}
            </button>
          </p>
          
        </div>
      </div>`,
    );
    if (focus) box.querySelector("[data-bc-first-focus]")?.focus({ preventScroll: true });
  };
  const close = (rerender) => {
    box.remove();
    if (rerender) ctx.rerender();
    else document.querySelector("#app [data-bc-focus]")?.focus({ preventScroll: true });
  };
  const advance = () => {
    const list = steps[kind](I, state);
    if (state.i >= list.length - 1) return close(state.saved);
    state.i += 1;
    paint(true);
  };
  box.addEventListener("click", (e) => {
    if (e.target.closest("[data-bc-first-skip]"))
      close(state.saved);
    else if (e.target.closest("[data-bc-first-next]")) advance();
    else if (e.target.closest("[data-bc-first-go]")) box.remove();
  });
  box.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = String(new FormData(e.target).get("nick") || "").trim();
    if (!v) {
      box.querySelector("[data-bc-first-note]").textContent = I.S(
        "Type a name, or choose Skip.",
        "Escribe un nombre o elige Omitir.",
      );
      return;
    }
    setStudentName(v);
    state.name = v;
    state.saved = true;
    advance();
  });
  paint(false);
  return true;
}

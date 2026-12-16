import { html, rawText, icon, ensureStylesheet } from "../util.js";
import { i18nFor } from "../i18n.js";
import { speak, stop } from "../speech.js";
import { freshSupport, recordAttempt, restoreSupport } from "../ui/support-fade.js";
import { sceneSVG, SCENE_SPOTS } from "./family-scenes.js";
import { places } from "./picture-rounds.js";
import { readLevel, saveLevel } from "../../../shared/activity-tools/level.js";
import { listenPadHTML, mountListenPad, listenAttempt } from "./listen-pad.js";

export async function pictureHTML(I, domain) {
  await ensureStylesheet("family-picture.css");
  return html`<section
    class="fp no-print"
    data-picture-talk="${domain}"
    aria-labelledby="fp-heading"
  >
    <div class="fp-head">
      <h2 id="fp-heading">
        ${
          domain === "Listening"
            ? I.T("Listen and find it", "Escucha y encuentra el objeto")
            : I.T("Can you guess my object?", "¿Adivinas mi objeto?")
        }
      </h2>
      <label
        >${I.T("Scene", "Escena")}
        <select data-place>
          ${places.map((p, i) => html`<option value="${i}">${I.S(p.en, p.es)}</option>`)}
        </select></label
      >
    </div>
    <div data-round></div>
  </section>`;
}

/** `pad: false` leaves out the sketch pad, for a quick game on the Family Hub. */
export function mountPicture(panel, ctx, { pad = true } = {}) {
  const I = i18nFor(ctx);
  const listening = panel.dataset.pictureTalk === "Listening";
  const area = panel.querySelector("[data-round]");
  const picker = panel.querySelector("[data-place]");
  const HELP = ["l5_6", "l3_4", "l1_2"]; // help 0, 1, 2
  // Full help until a family has chosen a level somewhere on the site.
  let support = { ...freshSupport(), level: readLevel() ? HELP.indexOf(readLevel()) : 2 };
  let playback = 0;
  function cancel() {
    playback++;
    stop();
  }
  let index = 0,
    order,
    turn,
    wrong,
    revealed,
    done,
    helped,
    message;
  function reset() {
    wrong = new Set();
    revealed = done = helped = false;
    message = "";
  }
  function start() {
    index = Number(picker.value);
    order = [0, 1, 2];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    turn = 0;
    reset();
    draw();
  }
  const button = (action, label, cls = "") =>
    html`<button type="button" class="${cls}" data-fp="${action}">${label}</button>`;
  function draw(focus = "") {
    const p = places[index],
      item = p.items[order[turn]];
    const level = support.level;
    const show = revealed || done;
    const guessing = listening || revealed || done;
    // The listening round leads with audio; the speaking round leads with the handoff, so audio stays outlined there.
    const play = button(
      "play",
      html`${icon("listening")} ${I.T("Hear the clue", "Oír la pista")}`,
      listening ? "fp-primary" : "",
    );
    area.innerHTML = rawText(
      html`<div class="fp-grid">
        <div>
          <div class="fp-image">
            ${sceneSVG(p.id)}
            <span aria-hidden="true">
              ${p.items.map(({ key }, i) => {
                const [x, y] = SCENE_SPOTS[p.id][key];
                return html`<span class="fp-pin" style="left:${x}%;top:${y}%">${i + 1}</span>`;
              })}
            </span>
          </div>
          <div class="fp-row fp-choices">
            ${p.items.map(({ word, gloss }, i) =>
              button(
                "pick" + i,
                html`<b>${i + 1}</b> <span lang="en">${I.TARGET(word, gloss)}</span>`,
                (done || !guessing) && i === order[turn]
                  ? "fp-right"
                  : wrong.has(i)
                    ? "fp-tried"
                    : "",
              ),
            )}
          </div>
          <p class="fp-note">
            ${guessing ? I.T("Choose the object that matches the clue.", "Elige el objeto que corresponde a la pista.") : I.T("Choose a secret word below the picture or use the one shown.", "Elige una palabra secreta debajo de la imagen o usa la que aparece.")}
          </p>
        </div>
        <div class="fp-turn">
          <strong class="fp-count"
            >${I.T("Turn " + (turn + 1) + " of 3", "Turno " + (turn + 1) + " de 3")}</strong
          >
          <h3 tabindex="-1">
            ${
              done
                ? I.T("You found it!", "¡Lo encontraron!")
                : listening
                  ? I.T("What do you hear?", "¿Qué escuchas?")
                  : revealed
                    ? I.T("Your partner’s turn", "Turno de tu compañero")
                    : I.T("Give a clue", "Da una pista")
            }
          </h3>
          <p>
            ${
              done
                ? I.T(
                    "Tell each other which detail helped. Then try this question.",
                    "Comenten qué detalle les ayudó. Luego prueben esta pregunta.",
                  )
                : listening
                  ? I.T(
                      "Listen in English. Then pick a picture word.",
                      "Escucha en inglés. Luego elige una palabra de la imagen.",
                    )
                  : revealed
                    ? I.T(
                        "Which object did your partner describe? Ask for another detail if you need one.",
                        "¿Qué objeto describió tu compañero? Pide otro detalle si lo necesitas.",
                      )
                    : I.T(
                        "Let your partner look away. Describe this object in English without saying its name. Try it in your home language first if you like.",
                        "Pídele a tu compañero que mire a otro lado. Describe este objeto en inglés sin decir su nombre. Puedes empezar en tu idioma.",
                      )
            }
          </p>
          ${
            !listening && !revealed && !done
              ? html`<div class="fp-word" lang="en">${I.TARGET(item.word, item.gloss)}</div>
                  <div class="fp-row">
                    ${[
                      ["Starter", "Inicial"],
                      ["Core", "Intermedio"],
                      ["Stretch", "Avanzado"],
                    ].map(
                      (pair, i) =>
                        html`<button
                          type="button"
                          data-fp="level${2 - i}"
                          aria-pressed="${level === 2 - i}"
                        >
                          ${I.T(...pair)}
                        </button>`,
                    )}
                  </div>
                  ${level ? html`<p class="fp-example" lang="en">${level === 2 ? I.TARGET(item.clue, item.translation) : item.frame}</p>` : ""}
                  ${level === 2 ? play : ""}
                  ${button(
                    "pass",
                    I.T("Hide my clue and switch", "Ocultar mi pista y cambiar de turno"),
                    "fp-primary",
                  )}`
              : ""
          }
          ${
            !done && guessing
              ? html`<div class="fp-row">
                    ${play} ${button("slow", I.T("Slower", "Más lento"))}
                    ${button("stop", I.T("Stop", "Detener"))}
                  </div>
                  <details class="fp-text">
                    <summary>${I.T("Read the clue", "Leer la pista")}</summary>
                    <p lang="en">${I.TARGET(item.clue, item.translation)}</p>
                  </details>`
              : ""
          }
          <p role="status" tabindex="-1">${message}</p>
          ${listening && pad ? listenPadHTML(I, "picture-" + p.id + "-" + item.key, "gist", true) : ""}
          ${
            done
              ? html`<p class="fp-example" lang="en">
                    ${I.TARGET(item.word, item.gloss)} · ${I.TARGET(item.clue, item.translation)}
                  </p>
                  <p lang="en"><strong>${I.TARGET(item.ask, item.pregunta)}</strong></p>
                  <div class="fp-row">
                    ${button("ask", I.T("Hear the question", "Oír la pregunta"))}
                    ${button("next", turn === 2 ? I.T("Next scene", "Siguiente escena") : I.T("Switch roles", "Cambiar de turno"), "fp-primary")}
                  </div>`
              : ""
          }
        </div>
      </div>`,
    );
    if (listening && pad) mountListenPad(area);
    area.querySelector(".fp-text")?.addEventListener("toggle", (e) => {
      if (e.target.open) helped = true;
    });
    if (focus) {
      area.querySelector(focus)?.focus();
      if (focus === "h3" && !done) area.scrollIntoView({ block: "start" });
    }
  }
  picker.addEventListener("change", () => {
    cancel();
    start();
  });
  area.addEventListener("click", (e) => {
    const action = e.target.closest("[data-fp]")?.dataset.fp;
    if (!action) return;
    const p = places[index],
      item = p.items[order[turn]];
    const n = Number(action.at(-1));
    const status = area.querySelector("[role=status]");
    const audio = (text, rate) => {
      status.textContent = "";
      const request = ++playback;
      speak(text, { rate }).then((ok) => {
        if (!ok && request === playback && status.isConnected && !status.textContent) {
          helped = true;
          status.textContent = text;
        }
      });
    };
    if (action === "stop") return cancel();
    if (action === "play" || action === "slow") {
      helped ||= !listening || action === "slow";
      return audio(item.clue, action === "slow" ? 0.68 : undefined);
    }

    if (action === "ask") return audio(item.ask);
    if (action.startsWith("level")) {
      saveLevel(HELP[n]);
      support = { ...restoreSupport(), level: n };
      return draw('[data-fp="' + action + '"]');
    }
    if (action === "pass") {
      cancel();
      revealed = true;
      draw("h3");
      return;
    }
    if (action === "next") {
      cancel();
      if (++turn === 3) {
        picker.value = String((index + 1) % places.length);
        start();
        area.querySelector("h3").focus();
        area.scrollIntoView({ block: "start" });
      } else {
        reset();
        draw("h3");
      }
      return;
    }
    if (!action.startsWith("pick")) return;
    if (done) return audio(p.items[n].word);
    if (!listening && !revealed) {
      cancel();
      const slot = order.indexOf(n);
      [order[turn], order[slot]] = [n, order[turn]];
      return draw("h3");
    }
    cancel();
    const correct = n === order[turn];
    if (!wrong.has(n)) {
      if (listening) listenAttempt(correct, !wrong.size, helped);
      else
        support = recordAttempt(support, {
          correct,
          firstTry: !wrong.size,
          helpUsed: helped,
        }).support;
    }
    if (!correct) {
      wrong.add(n);
      message =
        wrong.size === 1
          ? I.T(
              "Try again. Listen for where it is or what it does.",
              "Inténtalo otra vez. Escucha dónde está o para qué sirve.",
            )
          : I.T(
              "Read the clue together. Point to each detail.",
              "Lean la pista juntos. Señalen cada detalle.",
            );
      draw("[role=status]");
      if (wrong.size > 1) area.querySelector("details").open = true;
    } else {
      done = true;
      message = "";
      draw("h3");
    }
  });
  start();
}

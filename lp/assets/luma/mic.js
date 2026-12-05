// Push-to-talk for Luma's panel, split from panel.js. The first use asks in the panel (not a browser dialog) because
// some browsers send speech to their own service; Luma records and stores nothing. Typing always works.
import { capabilities, listen, stopSpeaking } from "./voice.js";
import { el, put, t } from "./ui.js";

/**
 * p: { state, chips, input, micBtn, root, status, avatar, ask(text), showStarts(), note(key) }
 * Returns talk(): starts listening, or stops when already listening.
 */
export function makeTalk(p) {
  const { state, chips, input, micBtn, root, status, avatar } = p;
  const label = (key) => {
    micBtn.lastChild.textContent = t(key, state.lang);
  };
  function confirmFirst(talk) {
    put(
      chips,
      el("p.luma-confirm", { text: t("micFirst", state.lang) }),
      el(
        "button.luma-btn.luma-primary",
        {
          type: "button",
          on: {
            click: () => {
              state.micOk = true;
              p.showStarts();
              talk();
            },
          },
        },
        t("yes", state.lang),
      ),
      el(
        "button.luma-btn",
        {
          type: "button",
          on: {
            click: () => {
              p.showStarts();
              input.focus();
            },
          },
        },
        t("noType", state.lang),
      ),
    );
    chips.querySelector("button")?.focus();
  }
  return async function talk() {
    if (state.mic) return state.mic.stop();
    if (!capabilities().listen) return p.note("micNet");
    if (!state.micOk) return confirmFirst(talk);
    stopSpeaking();
    avatar.set("listening");
    micBtn.setAttribute("aria-pressed", "true");
    label("stop");
    root.classList.add("is-listening");
    status.textContent = t("listening", state.lang);
    state.mic = listen({
      lang: state.lang,
      onText: (interim, fin) => {
        input.value = `${fin}${interim}`;
      },
    });
    try {
      const heard = await state.mic;
      if (heard) p.ask(heard);
      else status.textContent = t("micNone", state.lang);
    } catch (err) {
      status.textContent = "";
      const key =
        err.code === "denied"
          ? "micDenied"
          : err.code === "no-speech"
            ? "micNone"
            : err.code === "aborted"
              ? null
              : "micNet";
      if (key) p.note(key);
      if (err.code === "denied") state.micOk = false;
      avatar.set("idle");
    } finally {
      state.mic = null;
      root.classList.remove("is-listening");
      micBtn.setAttribute("aria-pressed", "false");
      label("talk");
      if (status.textContent === t("listening", state.lang))
        status.textContent = t("micOff", state.lang);
    }
  };
}

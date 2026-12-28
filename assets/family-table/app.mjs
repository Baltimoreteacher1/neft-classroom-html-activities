// Math at the table: the shell around the four parts (Play, Prove, Solve, Send).
import common from "./common-data.mjs";
import { aria, button, h, icon, langMode, t } from "./kit.mjs";
import { BEATS, readState, writeState } from "./state.mjs";
import { hush, listen, preload } from "./voice.mjs";

const html = document.documentElement;
const LANGS = [["en", "EN"], ["es", "ES"], ["bilingual", "EN + ES"]];
const PARTS = {
  play: () => import("./beat-play.mjs"),
  prove: () => import("./beat-prove.mjs"),
  solve: () => import("./beat-solve.mjs"),
  send: () => import("./beat-send.mjs"),
  // The Singing Mural is its own activity: no progress bar, no part to finish.
  mural: () => import("./mural.mjs"),
};
let table = null;

// Loaded in this order, so a later sheet can refine an earlier one.
const SHEETS = ["base", "parts", "finish"];
const styles = () => {
  if (document.getElementById("ft_css_base")) return Promise.resolve();
  const links = SHEETS.map((name) =>
    h("link", { id: `ft_css_${name}`, rel: "stylesheet", href: `/assets/family-table/${name}.css` }),
  );
  const loaded = links.map(
    (link) =>
      new Promise((done, fail) => {
        link.addEventListener("load", done, { once: true });
        link.addEventListener("error", fail, { once: true });
      }),
  );
  document.head.append(...links);
  return Promise.all(loaded).catch((error) => {
    for (const link of links) link.remove();
    throw error;
  });
};

function languageButtons() {
  const group = h("div", { class: "ft-lang", role: "group", ...aria({ en: "Language", es: "Idioma" }) });
  const mark = () => {
    for (const b of group.children) b.setAttribute("aria-pressed", String(b.dataset.mode === langMode()));
  };
  for (const [mode, label] of LANGS)
    group.append(
      button(label, () => {
        hush();
        window.setLanguageMode?.(mode);
        mark();
      }, "", { "data-mode": mode }),
    );
  mark();
  return group;
}

export async function open({ root, beat, join = false, table: number, onclose }) {
  const lesson = root.dataset.lesson;
  const [res] = await Promise.all([fetch(`/assets/family-table/lessons/${lesson}.json`), styles()]);
  if (!res.ok) throw new Error(`family-table: lesson ${lesson} did not load (${res.status})`);
  const content = await res.json();
  preload();
  if (table) table.close();

  const stage = h("div", { class: "ft-stage", tabindex: "-1" });
  const steps = h("ol", { class: "ft-prog", ...aria(common.nav.steps) });
  const top = h(
    "div",
    { class: "ft-top" },
    button(icon("close"), () => history.back(), "ft-top__x", aria(common.nav.exit)),
    steps,
    languageButtons(),
  );
  const app = h("div", { class: "ft-app", "data-nsr-ignore": "" }, top, stage);
  let cleanup = null;
  let current = "";

  const ctx = {
    lesson,
    content,
    common,
    state: readState(lesson),
    stage,
    save: () => writeState(lesson, ctx.state),
    /** Swap the whole stage for one screen and move focus to its heading. */
    screen(...kids) {
      hush();
      stage.replaceChildren(...kids.flat(Infinity).filter(Boolean));
      const head = stage.querySelector("h2");
      head?.setAttribute("tabindex", "-1");
      (head ?? stage).focus({ preventScroll: true });
      window.scrollTo(0, 0);
    },
    finish(name) {
      if (!ctx.state.done[name]) {
        ctx.state.done[name] = 1;
        ctx.save();
        document.dispatchEvent(new CustomEvent("family-table:beat", { detail: name }));
      }
      paintSteps();
    },
    go,
    end,
    fail,
    /** A quiet way out offered at the end of every part. */
    stopLink: () => button(t(common.nav.stop), () => end(), "ft-link"),
  };

  function paintSteps() {
    steps.replaceChildren(
      ...BEATS.map((b) =>
        h(
          "li",
          { "data-on": b === current, "data-done": Boolean(ctx.state.done[b]), "aria-current": b === current ? "step" : null },
          button([h("i", { "aria-hidden": "true" }, ctx.state.done[b] ? icon("check") : null), h("span", {}, t(common.beats[b]))], () => go(b), "ft-prog__b"),
        ),
      ),
    );
  }
  async function go(name, options = {}) {
    cleanup?.();
    cleanup = null;
    current = name;
    html.dataset.ftLive = name;
    steps.hidden = name === "mural";
    paintSteps();
    try {
      const part = await PARTS[name]();
      cleanup = (await part.mount(ctx, options)) ?? null;
    } catch (error) {
      fail(error);
    }
  }
  /** Offline or a failed download: leave the table and show the whole lesson. */
  function fail(error) {
    console.error(error);
    window.addEventListener("popstate", () => { html.dataset.ftMore = ""; }, { once: true });
    history.back();
  }
  function end() {
    cleanup?.();
    cleanup = null;
    current = "";
    html.dataset.ftLive = "end";
    steps.hidden = false;
    paintSteps();
    const all = BEATS.every((b) => ctx.state.done[b]);
    const scene = root.querySelector(".ft-scene").cloneNode(true);
    for (const b of BEATS)
      for (const el of scene.querySelectorAll(`[data-beat="${b}"]`)) {
        el.toggleAttribute("data-done", Boolean(ctx.state.done[b]));
        el.removeAttribute("data-next");
      }
    const praise = content.end.praise;
    ctx.screen(
      h(
        "section",
        { class: "ft-end" },
        scene,
        h("h2", {}, t(all ? common.end.title : common.end.partial)),
        ctx.state.done.prove
          ? h("div", { class: "ft-say" }, h("p", { class: "ft-say__who" }, t(common.end.tell)), h("p", { class: "ft-say__line" }, t(praise)), listen(praise))
          : null,
        button(t(common.end.home), () => history.back(), "ft-btn ft-btn--gold"),
      ),
    );
  }
  function close() {
    window.removeEventListener("popstate", close);
    hush();
    cleanup?.();
    app.remove();
    html.removeAttribute("data-ft-live");
    table = null;
    onclose?.();
    root.querySelector("[data-ft-start]")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  table = { close };
  root.append(app);
  // The phone's Back button leaves the table and lands on the lesson page.
  history.pushState({ familyTable: true }, "");
  window.addEventListener("popstate", close);
  await go(beat, { join, table: number });
}

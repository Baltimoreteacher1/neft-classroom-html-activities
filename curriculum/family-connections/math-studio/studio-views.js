/** One step on screen at a time. Without this module every section stays on the page, in order. */
const STEPS = [
  ["choose", "step1"],
  ["predict", "step2"],
  ["explain", "step3"],
  ["replay", "step4"],
];
const viewFor = (hash) =>
  document.getElementById(hash.slice(1))?.closest("[data-view]")?.dataset.view ?? null;

/** `copy(key)` returns the page's text in the current language; `fill` puts values into it. */
export function mountViews({ start, copy, fill }) {
  const root = document.documentElement;
  const links = [...document.querySelectorAll(".steps a")];
  const back = document.getElementById("step-back");
  const next = document.getElementById("step-next");
  let current = viewFor(location.hash) ?? start;

  const at = () => STEPS.findIndex(([id]) => id === current);

  function label() {
    const i = at();
    back.hidden = i < 1;
    next.hidden = i < 0 || i === STEPS.length - 1;
    back.textContent = copy("back");
    if (!next.hidden) next.textContent = fill(copy("next"), { step: copy(STEPS[i + 1][1]) });
  }

  function show(id, { focus = true } = {}) {
    current = id;
    root.dataset.studioView = id;
    for (const link of links) {
      if (link.hash === `#${id}`) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    label();
    if (!focus) return;
    const heading = document.querySelector(`#${id} h2`);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    document.querySelector(".steps").scrollIntoView({ block: "start" });
  }

  function go(id) {
    if (location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
    show(id);
  }

  // Back, Forward and a typed address all arrive as popstate.
  addEventListener("popstate", () => show(viewFor(location.hash) ?? start));
  for (const link of links)
    link.addEventListener("click", (event) => {
      event.preventDefault();
      go(link.hash.slice(1));
    });
  back.addEventListener("click", () => go(STEPS[at() - 1][0]));
  next.addEventListener("click", () => go(STEPS[at() + 1][0]));
  document.getElementById("step-nav").hidden = false;
  show(current, { focus: false });
  return { show, label };
}

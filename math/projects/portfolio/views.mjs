/**
 * Student / Family / Teacher switch for the portfolio page. The student view is the page itself;
 * the other two are built on demand from the same on-device records and loaded only when opened.
 */
const VIEWS = ["student", "family", "teacher"];

export function initViews({ getRows, storage }) {
  const nav = document.querySelector("#pf-views");
  const host = document.querySelector("#pf-view");
  if (!nav || !host) return { refresh() {} };
  let current = "student";
  let familyState = { lang: "en" };

  let token = 0;
  async function show(view, { push = true } = {}) {
    const mine = ++token;
    current = VIEWS.includes(view) ? view : "student";
    document.body.dataset.view = current;
    for (const b of nav.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === current));
    host.hidden = current === "student";
    if (push) {
      const url = new URL(location.href);
      if (current === "student") url.searchParams.delete("view");
      else url.searchParams.set("view", current);
      history.replaceState(null, "", url);
    }
    if (current === "student") return host.replaceChildren();
    try {
      const module = await import(current === "family" ? "./view-family.mjs" : "./view-teacher.mjs");
      if (mine !== token) return; // a newer choice won while this one was loading
      if (current === "family") module.mountFamily(host, getRows(), familyState);
      else module.mountTeacher(host, getRows(), storage);
    } catch (error) {
      host.textContent = "This view could not load. The student view still works.";
      console.error(error);
    }
  }

  nav.hidden = false;
  nav.addEventListener("click", (event) => {
    const b = event.target.closest("[data-view]");
    if (b) show(b.dataset.view);
  });
  show(new URLSearchParams(location.search).get("view") || "student", { push: false });
  return { refresh: () => current === "family" && show("family", { push: false }) };
}

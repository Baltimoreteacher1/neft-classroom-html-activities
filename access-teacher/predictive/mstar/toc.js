// "Jump to a section" list for long panels. Built from the panel's own card headings, so it never drifts from the content.
import { h } from "../dom.js";

const reduce = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function addToc(panel, minHeadings = 5) {
  if (!panel || panel.querySelector(".msx-toc")) return;
  const heads = [...panel.querySelectorAll("h3")].filter((el) => el.textContent.trim() && !el.closest(".msx-toc"));
  if (heads.length < minHeadings) return;
  const items = heads.map((el, i) => {
    el.id ||= `msx-sec-${i + 1}`;
    el.tabIndex = -1;
    return h(
      "li",
      {},
      h(
        "a",
        {
          href: `#${el.id}`,
          on: {
            click: (e) => {
              e.preventDefault();
              el.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
              el.focus({ preventScroll: true });
            },
          },
        },
        el.textContent.trim(),
      ),
    );
  });
  const nav = h(
    "nav",
    { class: "msx-toc no-print", "aria-label": "Sections on this page" },
    h("details", {}, h("summary", {}, `Jump to a section (${items.length})`), h("ol", {}, items)),
  );
  const banner = panel.querySelector(".msx-banner");
  if (banner) banner.after(nav);
  else panel.prepend(nav);
}

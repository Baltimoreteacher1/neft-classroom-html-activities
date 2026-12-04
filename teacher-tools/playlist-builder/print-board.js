// Print-only "choice board": one big card per activity with a check box, for students without devices.
import { chipLine, h } from "./dom.js";
import { GRADE_LABEL, resolveHref, timeText } from "./playlist-core.js";

const shortLink = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

export function renderBoard(root, draft, items, host, shareLink) {
  const rule =
    draft.mode === "choice"
      ? `Choose any ${draft.pick}. Check each box when you finish.`
      : "Do these in order. Check each box when you finish.";
  root.replaceChildren(
    h("h1", { text: draft.title || "Practice playlist" }),
    h("p", {
      class: "pb-board-sub",
      text: [draft.date, `${items.length} activities`, timeText(items), rule]
        .filter(Boolean)
        .join(" · "),
    }),
    draft.note && h("p", { class: "pb-board-note", text: draft.note }),
    h(
      "ol",
      { class: "pb-board-grid" },
      items.map((it) =>
        h("li", { class: "pb-board-card" }, [
          h("span", { class: "pb-board-box", "aria-hidden": "true" }),
          h("strong", { text: it.title }),
          chipLine(
            it.skill && it.skill[0].toUpperCase() + it.skill.slice(1),
            GRADE_LABEL[it.grade],
            it.minutes && `${it.minutes} min`,
          ),
          h("small", { text: shortLink(resolveHref(it, host)) }),
        ]),
      ),
    ),
    h("p", {
      class: "pb-board-foot",
      text: `Whole playlist: ${shortLink(shareLink).slice(0, 80)}…`,
    }),
  );
}

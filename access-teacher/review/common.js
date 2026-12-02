// Pieces the review page modules share: names, the live region, the reviewer entry and the per-target badge.
import { h } from "/bcpss-teachers/studio/core/dom.js";
import { getKey, getReviewer } from "/bcpss-teachers/studio/views/review/api.js";
import { badge } from "/bcpss-teachers/studio/views/review/badges.js";

export const TARGET_NAME = {
  translation: "Spanish",
  language_qa: "Language check (WIDA/ELD)",
  pedagogy: "Content and teaching",
  math_science_accuracy: "Content accuracy",
};
export const STATE_NAME = { draft: "pending", in_review: "pending", reviewed: "reviewed", needs_changes: "changes requested" };
export const say = (text) => {
  const el = document.getElementById("rvLive");
  if (el) el.textContent = text;
};
export const signedIn = () => Boolean(getKey() && getReviewer().name);
export const reviewerPayload = () => ({ ...getReviewer(), actor: "human" });

export const targetBadge = (t) =>
  h("li", {}, badge(t.state === "reviewed" ? "reviewed" : t.state === "draft" ? "draft" : "in_review", { detail: t.stale ? "The text changed after it was reviewed." : "" }), ` ${TARGET_NAME[t.dimension]}: ${t.state === "reviewed" ? `reviewed by ${t.reviewer.role}, ${t.reviewer.date}` : t.stale ? "pending (text changed since review)" : STATE_NAME[t.state]}`);


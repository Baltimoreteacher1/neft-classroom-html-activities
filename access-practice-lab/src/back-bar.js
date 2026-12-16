// A Back control for pages that draw no breadcrumb trail (most student pages, hubs, doors, lobbies). With history it
// steps back to the page the learner came from (main.js, data-nav-back); a learner who opened the link directly gets Home.
import { backLinkHTML } from "./components.js";
import { BASE, toHtml } from "./util.js";

const NO_BACK_VIEWS = new Set(["home", "students", "early", "session-done", "test", "assess"]);
const OWN_BACK = ".crumbs, .acc-crumbs, .am-crumbs, [data-nav-back], [data-hub-back], [data-fl-bar-back], [data-fl-labback]";
const inChrome = () => document.querySelector("#labSectionBar [data-nav-back]");

export function mountBackFallback(root, route, I) {
  root.querySelector(":scope > .back-bar")?.remove();
  if (NO_BACK_VIEWS.has(route.view || "home") || root.querySelector(OWN_BACK) || inChrome()) return;
  const bar = document.createElement("p");
  bar.className = "back-bar no-print";
  bar.innerHTML = toHtml(backLinkHTML(`${BASE}/`, I));
  root.prepend(bar);
}

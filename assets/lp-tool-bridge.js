// Teacher tools on The Language Page (served from /teacher-tools/<slug>/ on thelanguagepage.com only; the host adds
// this script on the way out, functions/_lib/language-page.js toolBridgeHtml). It does three things and nothing else:
//   1. a slim "Back to Teacher Hub" bar at the top of the page;
//   2. links that pointed at the eduwonderlab.com directory now point at the Teacher Hub's "Teacher tools" tab;
//   3. links to a tool that lives on eduwonderlab.com open there, so no link ends in a redirect that cannot sign in;
//   4. the tool is added to the hub's "Recent" shelf (this browser only).
// The catalog (access-teacher/tools-catalog.js) is the single list; nothing here repeats it.
import {
  EDU_ORIGIN,
  isLpToolPath,
  TEACHER_TOOLS,
  toolForPath,
} from "/access-teacher/tools-catalog.js";
import { recordOpen } from "/access-teacher/tools-shelf.js";

const HUB = "/access-teacher/#view-tools";
const DIRECTORY = /^\/teacher-tools\/?$/i;
const EDU_PATHS = TEACHER_TOOLS.filter((t) => t.home === "edu").map((t) => t.path.toLowerCase());

function addBar() {
  if (document.getElementById("lp-tool-bar")) return;
  const style = document.createElement("style");
  style.textContent =
    "#lp-tool-bar{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:.4rem 1rem;padding:.55rem 1rem;" +
    "background:#f4f7f6;border-bottom:1px solid #cfdad7;font:600 .875rem/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;color:#1c2b2a}" +
    "#lp-tool-bar a{color:#0b5f5b;text-decoration:none;min-height:44px;display:inline-flex;align-items:center;padding:0 .25rem}" +
    "#lp-tool-bar a:hover,#lp-tool-bar a:focus-visible{text-decoration:underline}" +
    "#lp-tool-bar .lp-tool-name{color:#44605d;font-weight:500}" +
    "@media print{#lp-tool-bar{display:none}}";
  document.head.append(style);
  const bar = document.createElement("nav");
  bar.id = "lp-tool-bar";
  bar.setAttribute("aria-label", "The Language Page teacher area");
  bar.innerHTML =
    `<a href="${HUB}">← Teacher Hub</a>` +
    `<span class="lp-tool-name">The Language Page · Teacher tools</span>` +
    `<a href="${HUB}">All teacher tools</a>`;
  document.body.prepend(bar);
}

function retarget(a) {
  let url;
  try {
    url = new URL(a.getAttribute("href"), location.href);
  } catch {
    return;
  }
  if (url.origin !== location.origin || a.closest("#lp-tool-bar")) return;
  if (DIRECTORY.test(url.pathname) || url.pathname === "/") {
    a.setAttribute("href", HUB);
    return;
  }
  const lower = url.pathname.toLowerCase();
  if (!isLpToolPath(lower) && EDU_PATHS.some((p) => lower.startsWith(p))) {
    a.setAttribute("href", `${EDU_ORIGIN}${url.pathname}${url.search}${url.hash}`);
    a.setAttribute("rel", "noopener");
  }
}

function start() {
  addBar();
  const here = toolForPath(location.pathname);
  if (here) recordOpen(here.slug);
  document.querySelectorAll("a[href]").forEach(retarget);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();

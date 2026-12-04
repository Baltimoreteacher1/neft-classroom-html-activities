// Playlist Builder entry: loads the catalog, then opens the student view (link has #p=) or the builder.
import { $, h } from "./dom.js";
import { decodePlaylist } from "./playlist-core.js";
import { startBuilder } from "./builder-ui.js";
import { startStudent } from "./student-ui.js";
import { readTheme, writeTheme } from "./store.js";

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("themeBtn").setAttribute("aria-pressed", String(theme === "dark"));
  $("themeBtn").textContent = theme === "dark" ? "Light mode" : "Dark mode";
}

async function loadCatalog() {
  const res = await fetch("./catalog.json");
  if (!res.ok) throw new Error(`catalog ${res.status}`);
  const catalog = await res.json();
  if (!Array.isArray(catalog.items)) throw new Error("catalog shape");
  return catalog;
}

function showLoadError() {
  for (const id of ["builderRoot", "studentRoot"]) $(id).hidden = true;
  $("topSub").replaceChildren(
    h("span", { text: "The activity list did not load. Check your connection, then try again. " }),
    h("button", {
      class: "tt-btn",
      type: "button",
      text: "Try again",
      onclick: () => location.reload(),
    }),
  );
}

async function init() {
  setTheme(readTheme());
  $("themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    writeTheme(next);
  });
  let catalog;
  try {
    catalog = await loadCatalog();
  } catch {
    showLoadError();
    return;
  }
  const link = location.hash.match(/[#&]p=([^&]+)/);
  const payload = link && decodePlaylist(decodeURIComponent(link[1]));
  if (payload) startStudent(payload, new Map(catalog.items.map((i) => [i.id, i])));
  else startBuilder(catalog);
}

init();

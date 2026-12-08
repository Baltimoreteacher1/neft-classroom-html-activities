// Connects the studio to its graphics. app.js dispatches `lp:state` after each render; each module below finds
// its own anchor in the fresh DOM and mounts through bridge.js. A module that fails to load or throws is
// skipped: the studio never depends on it.
import { mountRive, riveOn, sweep } from "./bridge.js";

const MODULES = ["states", "hero", "uncertainty", "evidence-key", "ladders", "import-dropzone"];
const SHEETS = ["rive", "states", "hero", "uncertainty", "evidence-key", "ladders", "import-dropzone"];
const sheet = (name) =>
  new Promise((done) => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: `/access-teacher/predictive/rive/${name}.css` });
    link.onload = link.onerror = done;
    document.head.append(link);
  });
let loaded = null;
// Nothing below is fetched until Rive may run, and none of it blocks the page's first paint.
const load = () =>
  (loaded ||= Promise.all(SHEETS.map(sheet)).then(() =>
    Promise.all(
      MODULES.map((name) =>
        import(`./${name}.js`).catch((e) => {
          console.debug(`rive module ${name} unavailable (${e.message})`);
          return null;
        }),
      ),
    ),
  ));

let last = null;
async function run(detail) {
  last = detail;
  sweep();
  if (!riveOn()) return;
  const modules = await load();
  if (last !== detail || !detail.root.isConnected) return; // a newer render replaced this one
  for (const m of modules) {
    try {
      m?.attach?.({ ...detail, mount: mountRive });
    } catch (e) {
      console.debug(`rive attach failed (${e.message})`);
    }
  }
}

document.addEventListener("lp:state", (e) => run(e.detail));
if (globalThis.lpState) run(globalThis.lpState);

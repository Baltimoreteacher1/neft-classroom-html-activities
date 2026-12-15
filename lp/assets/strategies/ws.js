// The one Teacher Workspace store for every page. A sample class uses session storage, so it never touches real plans.
import { store } from "./ui.js";
import { createWorkspace, DEMO_WORKSPACE_KEY, WORKSPACE_KEY } from "./workspace-store.js";

const area = (name) => {
  try {
    return globalThis[name];
  } catch {
    return undefined; // storage blocked: the store keeps working in memory and says so when a save fails
  }
};
export const ws = createWorkspace(area(store.demo ? "sessionStorage" : "localStorage"), { key: store.demo ? DEMO_WORKSPACE_KEY : WORKSPACE_KEY });
addEventListener("storage", (e) => {
  if (e.key === WORKSPACE_KEY && !store.demo) ws.reload();
});
let catalog;
/** The shared activity catalog (one row per activity, stable ids). */
export function loadCatalog() {
  catalog ||= fetch("/lp/assets/strategies/catalog.json").then((r) => {
    if (!r.ok) throw new Error(`catalog ${r.status}`);
    return r.json();
  }).catch((e) => {
    catalog = null;
    throw e;
  });
  return catalog;
}

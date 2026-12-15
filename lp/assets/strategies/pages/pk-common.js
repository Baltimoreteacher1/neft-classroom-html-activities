// Shared by the pack catalog and the pack page: the teacher's on-device workspace, and pack favorites.
import { store } from "../ui.js";
import {
  createWorkspace,
  DEMO_WORKSPACE_KEY,
  WORKSPACE_KEY,
} from "../workspace-store.js";

/** Browsers with storage blocked throw on access; the workspace then lives in memory for this page. */
const area = (name) => {
  try {
    return globalThis[name];
  } catch {
    return null;
  }
};
export const ws = store.demo
  ? createWorkspace(area("sessionStorage"), { key: DEMO_WORKSPACE_KEY })
  : createWorkspace(area("localStorage"), { key: WORKSPACE_KEY });

/** Favorites hold every kind of item, so a pack's entry carries its kind. */
const ref = (id) => `pack:${id}`;
export const isFavorite = (id) => ws.state.favorites.includes(ref(id));
export const toggleFavorite = (id) => ws.toggleFavorite(ref(id));

// Presenter Toolkit: one floating button with teaching tools on every lab page. main.js loads this on teacher devices
// only, after each page render, and it stays off until the presenter_toolkit flag is on (src/engage/flags.js).
//
// The toolkit never touches the page's own content. Nothing in it is sent anywhere: names stay in this tab.
import { engageFlags } from "../engage/flags.js";

// Screens with their own presenter controls, and the student's live page.
const OWN_SCREEN = new Set(["live-present", "live-join", "test", "assess"]);

export async function mountPresenter(_root, route, I, alive) {
  const blocked = OWN_SCREEN.has(route.view) || globalThis.self !== globalThis.top;
  if (!(await engageFlags()).presenter_toolkit || !alive()) return;
  const { showToolkit, hideToolkit } = await import("./toolbar.js");
  if (!alive()) return;
  if (blocked) hideToolkit();
  else await showToolkit(I);
}

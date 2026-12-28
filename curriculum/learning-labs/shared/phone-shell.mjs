// Phones: the lab's breadcrumbs, session HUD, level, save and print tools and lesson chips fold into one
// disclosure, and the Mission panel's Start button moves to the top of the panel. A wider screen (or a phone
// turned sideways) gets every part back where it was. Units 1 and 10 keep their own layout.
export const PHONE_QUERY = '(max-width: 600px)';
export const foldsOnPhone = (unit) => unit >= 2 && unit <= 9;

const PARTS = [':scope > .crumbs', ':scope > .micro-hud', ':scope > .toolbar', '.lab-header .lesson-chips'];

// A comment marks an element's own place, so moving it back cannot change the original order.
function home(node) {
  const mark = node.ownerDocument.createComment('phone-home');
  node.before(mark);
  return mark;
}

export function createPhoneShell(win = window) {
  const query = win.matchMedia(PHONE_QUERY);
  let view = null; // the mounted shell, or null for a lab that does not fold

  function placeStart() {
    const start = view.start;
    if (!start) return;
    if (query.matches) start.panel.prepend(start.button);
    else start.mark.after(start.button);
  }

  function apply() {
    if (!view) return;
    const { shell, header, tools, alert, parts } = view;
    const focused = shell.ownerDocument.activeElement;
    const phone = query.matches;
    shell.toggleAttribute('data-phone-fold', phone);
    if (phone) {
      header.after(alert, tools);
      tools.append(...parts.map(([node]) => node));
    } else {
      for (const [node, mark] of parts) mark.after(node);
      alert.remove();
      tools.remove();
    }
    placeStart();
    // Moving an element drops its focus; put it back, opening the disclosure if it went inside.
    if (focused && focused !== shell && shell.contains(focused)) {
      if (tools.contains(focused)) tools.open = true;
      focused.focus({ preventScroll: true });
    }
  }
  query.addEventListener('change', apply);

  return {
    /** Call once for each newly built shell. */
    mount(shell, unit) {
      view = null;
      if (!foldsOnPhone(unit)) return;
      const doc = shell.ownerDocument;
      const tools = doc.createElement('details');
      tools.className = 'lab-tools';
      tools.innerHTML = '<summary>Level, progress and save tools</summary>';
      const alert = doc.createElement('p');
      alert.className = 'lab-tools-warn';
      alert.setAttribute('role', 'status');
      const parts = PARTS.map((selector) => shell.querySelector(selector)).filter(Boolean);
      view = { shell, tools, alert, header: shell.querySelector(':scope > .lab-header'), parts: parts.map((node) => [node, home(node)]) };
      apply();
    },
    /** Call each time the Mission panel is drawn. */
    placeStart(panel) {
      const button = view && panel.querySelector('[data-start]');
      if (!button) return;
      view.start = { panel, button, mark: home(button) };
      placeStart();
    },
    /** A warning that must stay visible while the save tools are folded away. Empty clears it. */
    warn(message) {
      if (view && view.alert.textContent !== message) view.alert.textContent = message;
    },
  };
}

// Enhances the four standalone WIDA ACCESS domain studios (/wida-access/{listening,reading,speaking,writing}/) with a
// spacious, uncrowded layout: a collapsible task drawer and a Previous / Next command bar.
// The generic 3D stage that used to sit above the task is gone: it never showed what the text was about. Each task
// already carries its own picture.

function detectStudioDomain() {
  const p = location.pathname.toLowerCase();
  if (p.includes("/listening")) return "Listening";
  if (p.includes("/reading")) return "Reading";
  if (p.includes("/speaking")) return "Speaking";
  if (p.includes("/writing")) return "Writing";
  return "";
}

function wireUncrowdedShell(domain) {
  const shell = document.querySelector(".studio-shell");
  const sidebar = shell?.querySelector(".sidebar-wrapper");
  if (!shell || !sidebar || document.querySelector(".ws3-command-bar")) return;

  // Start spacious & uncrowded on desktop and mobile; full task drawer opens with one click.
  shell.dataset.ws3Drawer = "closed";

  const bar = document.createElement("div");
  bar.className = "ws3-command-bar no-print";
  bar.setAttribute("data-nsr-ignore", "true");
  bar.innerHTML =
    `<div class="ws3-cmd-left">` +
    `<button type="button" class="ws3-drawer-btn" data-ws3-toggle-drawer aria-expanded="false">` +
    `<span aria-hidden="true">☰</span> <span data-ws3-drawer-label>Browse ${domain} Tasks</span>` +
    `</button>` +
    `<span class="ws3-active-task-pill" data-ws3-task-pill>${domain} Studio · Spacious View</span>` +
    `</div>` +
    `<div class="ws3-cmd-right">` +
    `<button type="button" class="ws3-step-btn" data-ws3-step="-1">← Previous</button>` +
    `<button type="button" class="ws3-step-btn" data-ws3-step="1">Next task →</button>` +
    `</div>`;

  shell.parentNode.insertBefore(bar, shell);

  const toggleBtn = bar.querySelector("[data-ws3-toggle-drawer]");
  const pill = bar.querySelector("[data-ws3-task-pill]");

  const getCards = () => [
    ...sidebar.querySelectorAll(".concept-card, button[data-task], #sidebarNav button"),
  ];

  const syncTaskPill = () => {
    const cards = getCards();
    const activeIdx = cards.findIndex(
      (c) => c.classList.contains("active") || c.getAttribute("aria-current") === "true",
    );
    const heading =
      document.getElementById("currentTaskHeading")?.textContent?.trim() ||
      cards[activeIdx]?.textContent?.trim()?.replace(/\s+/g, " ")?.slice(0, 48) ||
      `${domain} Studio`;
    if (pill) {
      pill.textContent =
        cards.length && activeIdx >= 0
          ? `Task ${activeIdx + 1} of ${cards.length} · ${heading.slice(0, 42)}`
          : heading.slice(0, 52);
    }
  };

  toggleBtn?.addEventListener("click", () => {
    const open = shell.dataset.ws3Drawer !== "open";
    shell.dataset.ws3Drawer = open ? "open" : "closed";
    toggleBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      const details = sidebar.querySelector("details#allTasks");
      if (details) details.open = true;
    }
  });

  bar.addEventListener("click", (e) => {
    const stepBtn = e.target.closest("[data-ws3-step]");
    if (!stepBtn) return;
    const dir = Number(stepBtn.dataset.ws3Step) || 1;
    // Use native Listening stepper buttons if present
    if (dir < 0 && document.getElementById("listenPrevTask")) {
      document.getElementById("listenPrevTask").click();
      setTimeout(syncTaskPill, 40);
      return;
    }
    if (dir > 0 && document.getElementById("listenNextTask")) {
      document.getElementById("listenNextTask").click();
      setTimeout(syncTaskPill, 40);
      return;
    }
    const cards = getCards();
    if (!cards.length) return;
    const curIdx = Math.max(
      0,
      cards.findIndex(
        (c) => c.classList.contains("active") || c.getAttribute("aria-current") === "true",
      ),
    );
    const nextIdx = (curIdx + dir + cards.length) % cards.length;
    cards[nextIdx]?.click();
    setTimeout(syncTaskPill, 40);
  });

  sidebar.addEventListener("click", (e) => {
    if (e.target.closest(".concept-card, #sidebarNav button")) {
      setTimeout(() => {
        syncTaskPill();
        if (window.innerWidth < 960) {
          shell.dataset.ws3Drawer = "closed";
          toggleBtn?.setAttribute("aria-expanded", "false");
        }
      }, 60);
    }
  });

  setTimeout(syncTaskPill, 120);
}

function boot() {
  const domain = detectStudioDomain();
  if (!domain) return;
  document.body.classList.add("ws3-enhanced");
  wireUncrowdedShell(domain);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}

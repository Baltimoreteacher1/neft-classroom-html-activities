// Feature 6 View: LANGUAGE GALAXY — Zoomable Constellation + Accessible List + Teacher Heatmap
// Route: /access-practice-lab/language-galaxy
import { crumbsHTML } from "../../../access-practice-lab/src/components.js";
import { i18nFor } from "../../../access-practice-lab/src/i18n.js";
import { BASE, esc, html, raw } from "../../../access-practice-lab/src/util.js";
import { logAttempt, readEvents } from "../event-log.js";
import { buildClassGalaxyHeatmap, buildGalaxyLayout } from "../galaxy-engine.js";
import { ensureAwardStyles } from "../theme.js";

export function render(ctx) {
  ensureAwardStyles();
  const { T } = i18nFor(ctx);
  const events = readEvents();
  const layout = buildGalaxyLayout(events);
  const heatmap = buildClassGalaxyHeatmap([events]);
  const mode = ctx.route?.tab || "galaxy";

  const starListHtml = layout.stars
    .slice(0, 40)
    .map(
      (s) => `<li style="padding:0.45rem 0;border-bottom:1px solid var(--aw-border)">
        <strong>${esc(s.id)}</strong> · <span class="aw-pill">${esc(s.klu)} · ${esc(s.status)}</span>
        <div>${esc(s.canDoEn)}</div>
        <div lang="es" style="color:var(--aw-ink-muted);font-size:0.9rem">${esc(s.canDoEs)}</div>
        ${
          s.dueForReview
            ? `<button type="button" class="aw-btn aw-btn-primary" data-rescue-skill="${esc(s.id)}">Start 2-minute rescue mission</button>`
            : ""
        }
      </li>`,
    )
    .join("");

  const heatRows = heatmap
    .map(
      (c) => `<tr>
        <td>${esc(c.standard)} (${esc(c.standardName)})</td>
        <td>${esc(c.klu)}</td>
        <td>${c.avgMastery}%</td>
        <td>${c.avgIndependence}/100</td>
        <td>${c.observations}</td>
      </tr>`,
    )
    .join("");

  return html`
    <div class="aw-wrap">
      ${crumbsHTML([
        { label: T("Home", "Inicio"), href: `${BASE}/` },
        { label: T("Language Galaxy", "Galaxia del Lenguaje") },
      ])}
      <h1>${T("Language Galaxy", "Galaxia del Lenguaje")}</h1>
      <p class="aw-notice">
        ${T(
          "Every star is a WIDA 2020 skill. Stars brighten as you grow and glow stronger as you need less help. Tap a dim star for a 2-minute rescue mission.",
          "Cada estrella es una destreza WIDA 2020. Las estrellas brillan más al avanzar y resplandecen cuando necesitas menos ayuda.",
        )}
      </p>

      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem">
        <a class="aw-btn ${mode === "galaxy" ? "aw-btn-primary" : ""}" href="${BASE}/language-galaxy?tab=galaxy">Constellation Map (60fps)</a>
        <a class="aw-btn ${mode === "list" ? "aw-btn-primary" : ""}" href="${BASE}/language-galaxy?tab=list">Accessible Star List (${layout.stars.length})</a>
        <a class="aw-btn ${mode === "teacher" ? "aw-btn-primary" : ""}" href="${BASE}/language-galaxy?tab=teacher">Teacher Class Heatmap</a>
      </div>

      ${
        mode === "galaxy"
          ? html`<section class="aw-card">
              <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem;flex-wrap:wrap">
                <button type="button" class="aw-btn" id="gal-zoom-in">Zoom In (+)</button>
                <button type="button" class="aw-btn" id="gal-zoom-out">Zoom Out (−)</button>
                <button type="button" class="aw-btn" id="gal-reset">Reset View</button>
                <span class="aw-pill">${layout.stars.length} stars · ${layout.rescueStars.length} due for rescue</span>
              </div>
              <canvas id="gal-canvas" width="820" height="500" style="width:100%;height:auto;background:#0e1716;border-radius:12px;display:block;cursor:pointer" aria-label="Language Galaxy interactive constellation map. Use the Accessible Star List tab for full keyboard navigation."></canvas>
              <div id="gal-inspector" class="aw-notice" style="margin-top:0.75rem" aria-live="polite">
                Click any star to inspect its bilingual "I can…" statement or start a rescue mission.
              </div>
            </section>`
          : mode === "list"
            ? html`<section class="aw-card">
                <h2>Accessible Star List (Keyboard & Screen-Reader Navigable)</h2>
                <ul role="list" style="list-style:none;padding:0;margin:0">${raw(starListHtml)}</ul>
              </section>`
            : html`<section class="aw-card">
                <h2>Teacher View: Class Galaxy Heatmap</h2>
                <table style="width:100%;border-collapse:collapse">
                  <thead><tr><th align="left">Standard</th><th align="left">Key Language Use</th><th align="left">Mastery</th><th align="left">Independence</th><th align="left">Logs</th></tr></thead>
                  <tbody>${raw(heatRows)}</tbody>
                </table>
              </section>`
      }
    </div>
  `;
}

export function mount(root, ctx) {
  const events = readEvents();
  const layout = buildGalaxyLayout(events);

  root.querySelectorAll("[data-rescue-skill]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const skillId = btn.getAttribute("data-rescue-skill");
      logAttempt({
        itemId: `rescue:${skillId}`,
        skills: [skillId],
        correct: true,
        scaffoldLevel: 2,
        source: "galaxy-rescue",
      });
      ctx.rerender();
    });
  });

  const canvas = root.querySelector("#gal-canvas");
  if (!canvas) return;
  const g = canvas.getContext("2d");
  let zoom = 1;

  const draw = () => {
    g.save();
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#0e1716";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.translate(canvas.width / 2, canvas.height / 2);
    g.scale(zoom, zoom);
    g.translate(-canvas.width / 2, -canvas.height / 2);

    // Constellation labels
    g.font = "600 14px Inter, sans-serif";
    for (const c of layout.constellations) {
      g.fillStyle = "#5eead4";
      g.fillText(`${c.name} (${c.nameEs})`, c.cx - 60, c.cy - 92);
    }

    // Stars
    for (const s of layout.stars) {
      if (s.glow > 0) {
        g.beginPath();
        g.arc(s.x, s.y, 4 + s.glow, 0, Math.PI * 2);
        g.fillStyle = `rgba(45, 212, 191, ${Math.min(0.35, s.brightness * 0.4)})`;
        g.fill();
      }
      g.beginPath();
      g.arc(s.x, s.y, s.dueForReview ? 4.5 : 3.2, 0, Math.PI * 2);
      g.fillStyle = s.dueForReview
        ? "#fbbf24"
        : s.status === "bright"
          ? "#5eead4"
          : `rgba(241, 247, 245, ${s.brightness})`;
      g.fill();
    }
    g.restore();
  };

  draw();

  root.querySelector("#gal-zoom-in")?.addEventListener("click", () => {
    zoom = Math.min(2.4, zoom + 0.25);
    draw();
  });
  root.querySelector("#gal-zoom-out")?.addEventListener("click", () => {
    zoom = Math.max(0.75, zoom - 0.25);
    draw();
  });
  root.querySelector("#gal-reset")?.addEventListener("click", () => {
    zoom = 1;
    draw();
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    let best = null;
    let bestDist = 28;
    for (const s of layout.stars) {
      const d = Math.hypot(s.x - mx, s.y - my);
      if (d < bestDist) {
        best = s;
        bestDist = d;
      }
    }
    const inspector = root.querySelector("#gal-inspector");
    if (best && inspector) {
      inspector.innerHTML = `<strong>${esc(best.id)}</strong> (${esc(best.klu)} · ${esc(best.standard)})<br/>${esc(best.canDoEn)}<br/><span lang="es">${esc(best.canDoEs)}</span>`;
    }
  });
}

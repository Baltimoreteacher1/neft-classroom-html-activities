// Shared Language Studio Coach & Mastery Orb stage for student activities on The Language Page.
// Mounts the Rive `lp-coach` asset (rive/lp-coach/) over a matching inline SVG Coach Orb so every student
// gets live expressive feedback, progress ring visualization, and speaking waves whether Rive is active or not.
import { mountRiveAsset } from "/assets/rive/rive-stage.js";

const DOMAIN_ACCENT = {
  listening: "#0b6e6a",
  reading: "#17324d",
  speaking: "#c85a38",
  writing: "#b8821c",
};

const MOUTH = {
  ready: "M59 81 Q70 90 81 81",
  listening: "M62 83 Q70 86 78 83",
  thinking: "M66 84 A4 4 0 1 0 74 84 A4 4 0 1 0 66 84",
  hint: "M59 81 Q70 90 81 81",
  right: "M57 79 Q70 93 83 79 Z",
  retry: "M62 84 Q70 81 78 84",
  celebrate: "M56 78 Q70 95 84 78 Z",
};

function coachSvg(accent, title) {
  const r = 48;
  const c = 2 * Math.PI * r;
  return `<svg class="lp-coach-svg" viewBox="0 0 140 140" width="76" height="76" role="img" aria-label="${title}" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <circle cx="70" cy="70" r="60" fill="${accent}" opacity="0.12" data-part="halo"/>
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="#dce7ec" stroke-width="6"/>
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * 0.85).toFixed(1)}"
      transform="rotate(-90 70 70)" data-part="ring"/>
    <circle cx="70" cy="70" r="40" fill="#fff9eb" stroke="#17324d" stroke-width="3.5"/>
    <g data-part="waves" opacity="0" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round">
      <path d="M16 56 Q9 70 16 84"/>
      <path d="M124 56 Q131 70 124 84"/>
    </g>
    <g data-part="bulb" opacity="0" transform="translate(108 28)">
      <circle r="13" fill="#fff3d1" stroke="#f2c15b" stroke-width="2.5"/>
      <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#e08a2b"/>
    </g>
    <g data-part="sparks" opacity="0">
      <path d="M114 20 L116 25 L121 27 L116 29 L114 34 L112 29 L107 27 L112 25 Z" fill="#f2c15b"/>
      <path d="M24 26 L26 30 L30 32 L26 34 L24 38 L22 34 L18 32 L22 30 Z" fill="#1fa6a2"/>
      <path d="M114 106 L116 110 L120 112 L116 114 L114 118 L112 114 L108 112 L112 110 Z" fill="#f2765a"/>
    </g>
    <g data-part="face">
      <ellipse cx="48" cy="76" rx="5.5" ry="3" fill="#f2765a" opacity="0.35"/>
      <ellipse cx="92" cy="76" rx="5.5" ry="3" fill="#f2765a" opacity="0.35"/>
      <line x1="49" y1="54" x2="61" y2="52" stroke="#17324d" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="79" y1="52" x2="91" y2="54" stroke="#17324d" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="55" cy="66" rx="5" ry="6" fill="#17324d"/>
      <circle cx="57" cy="63.5" r="1.7" fill="#ffffff"/>
      <ellipse cx="85" cy="66" rx="5" ry="6" fill="#17324d"/>
      <circle cx="87" cy="63.5" r="1.7" fill="#ffffff"/>
      <path data-part="mouth" d="${MOUTH.ready}" fill="none" stroke="#17324d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;
}

/**
 * Mounts the Language Studio Coach inside `host`.
 * Returns { setMood(m), setProgress(pct), setTalking(bool), setMessage(text), dispose() }.
 */
export function mountCoach(host, { domain = "reading", progress = 15, mood = "ready", title = "Language Coach" } = {}) {
  const key = String(domain || "reading").toLowerCase();
  const accent = DOMAIN_ACCENT[key] || DOMAIN_ACCENT.reading;
  const stage = document.createElement("div");
  stage.className = "lp-coach-orb";
  stage.dataset.mood = mood;
  stage.innerHTML = coachSvg(accent, title);
  const msg = document.createElement("p");
  msg.className = "lp-coach-msg";
  msg.setAttribute("aria-live", "polite");
  host.innerHTML = "";
  host.classList.add("lp-coach-bar");
  host.dataset.domain = key;
  host.append(stage, msg);

  const svg = stage.querySelector("svg");
  const ring = svg.querySelector('[data-part="ring"]');
  const mouth = svg.querySelector('[data-part="mouth"]');
  const sparks = svg.querySelector('[data-part="sparks"]');
  const bulb = svg.querySelector('[data-part="bulb"]');
  const waves = svg.querySelector('[data-part="waves"]');
  const circ = 2 * Math.PI * 48;

  const rive = mountRiveAsset(stage, "lp-coach", {
    fallback: svg,
    values: { mood, progress, accent, talking: false },
  });

  function setMood(next) {
    if (!MOUTH[next]) return;
    stage.dataset.mood = next;
    mouth.setAttribute("d", MOUTH[next]);
    mouth.setAttribute("fill", next === "right" || next === "celebrate" ? "#d9534f" : next === "thinking" ? "#17324d" : "none");
    sparks.setAttribute("opacity", next === "right" || next === "celebrate" ? "1" : "0");
    bulb.setAttribute("opacity", next === "hint" ? "1" : "0");
    if (next === "listening") waves.setAttribute("opacity", "0.9");
    else if (stage.dataset.talking !== "true") waves.setAttribute("opacity", "0");
    rive?.set("mood", next);
  }

  function setProgress(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const offset = circ * (1 - Math.max(0.08, clamped / 100));
    ring.setAttribute("stroke-dashoffset", offset.toFixed(1));
    rive?.set("progress", clamped);
  }

  function setTalking(on) {
    const active = Boolean(on);
    stage.dataset.talking = String(active);
    waves.setAttribute("opacity", active ? "1" : stage.dataset.mood === "listening" ? "0.9" : "0");
    rive?.set("talking", active);
  }

  function setMessage(text) {
    msg.textContent = text || "";
  }

  setMood(mood);
  setProgress(progress);

  return {
    setMood,
    setProgress,
    setTalking,
    setMessage,
    dispose() {
      rive?.dispose();
    },
  };
}

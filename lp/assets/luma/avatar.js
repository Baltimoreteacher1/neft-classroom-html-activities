// Luma's body: an original SVG character (a small lantern of light with a teal "word ribbon"), rigged in parts so a
// state machine can move the eyes, brows, mouth, arms and glow. Motion is CSS keyframes in luma.css keyed off
// data-state; this file only switches states, blinks, looks toward things and moves the mouth while speaking.
//
// Rive layer: when allowed (motion on, Rive available, asset licensed for production; see docs/rive/README.md)
// the same character, built in rive/luma/, draws over this SVG and receives the same calls (mood, look, word).
// The SVG stays underneath as the fallback and keeps the accessible name.
//
// Honest speech animation: browsers give word boundaries from speechSynthesis, not phonemes, so the mouth opens on
// each word boundary and relaxes between them (word-timed, not lip-sync). Reduced motion: no movement at all,
// only the expression changes, so every state is still readable.
import { AVATAR_STATES, isAvatarState } from "./contract.js";
import { mountRiveAsset } from "/assets/rive/rive-stage.js";

const NS = "http://www.w3.org/2000/svg";

/** Mouth shapes (paths in the 0..120 face space): rest, open (word), smile, small "o", flat (uncertain). */
const MOUTH = {
  rest: "M50 78 Q60 84 70 78",
  smile: "M47 76 Q60 90 73 76",
  open: "M50 77 Q60 92 70 77 Q60 82 50 77 Z",
  o: "M55 79 Q60 72 65 79 Q60 86 55 79 Z",
  flat: "M51 80 Q60 80 69 80",
};
const BROWS = {
  rest: ["M40 47 Q46 44 52 46", "M68 46 Q74 44 80 47"],
  up: ["M40 44 Q46 40 52 43", "M68 43 Q74 40 80 44"],
  think: ["M40 46 Q46 45 52 47", "M68 43 Q74 40 80 44"],
  soft: ["M40 48 Q46 46 52 47", "M68 47 Q74 46 80 48"],
};
/** Expression per state: mouth, brows. Movement lives in CSS. */
const FACE = {
  idle: ["smile", "rest"],
  greeting: ["smile", "up"],
  listening: ["rest", "up"],
  thinking: ["o", "think"],
  speaking: ["rest", "rest"],
  explaining: ["rest", "up"],
  pointing: ["smile", "up"],
  asking: ["smile", "up"],
  encouraging: ["smile", "soft"],
  celebrating: ["smile", "up"],
  uncertain: ["flat", "soft"],
  offline: ["rest", "soft"],
};

/** The character markup. Every moving part has a data-part hook; nothing carries an inline style (CSP). */
let seq = 0;
export function lumaSvg({ title = "Luma", size = 120 } = {}) {
  const u = ++seq;
  return `<svg class="luma-figure" viewBox="0 0 120 140" width="${size}" height="${Math.round((size * 140) / 120)}" role="img" aria-label="${title}" focusable="false" xmlns="${NS}">
  <defs>
    <radialGradient id="luma-glow-g-${u}" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff6dc"/><stop offset=".55" stop-color="#f2c15b" stop-opacity=".55"/><stop offset="1" stop-color="#f2c15b" stop-opacity="0"/></radialGradient>
    <linearGradient id="luma-body-g-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d1"/><stop offset=".6" stop-color="#f7d27e"/><stop offset="1" stop-color="#eaa94a"/></linearGradient>
    <linearGradient id="luma-ribbon-g-${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b6e6a"/><stop offset="1" stop-color="#1fa6a2"/></linearGradient>
  </defs>
  <g data-part="halo"><circle cx="60" cy="66" r="58" fill="url(#luma-glow-g-${u})"/></g>
  <g data-part="float">
    <g data-part="spark" transform="translate(60 14)">
      <path d="M0 -10 C5 -3 8 2 0 12 C-8 2 -5 -3 0 -10 Z" fill="#f2765a" stroke="#17324d" stroke-width="2" stroke-linejoin="round"/>
      <path d="M0 -2 C2 1 3 4 0 8 C-3 4 -2 1 0 -2 Z" fill="#fff3d1"/>
    </g>
    <g data-part="arm-l" transform="translate(26 82)"><path d="M0 0 Q-14 8 -16 22" fill="none" stroke="#17324d" stroke-width="5" stroke-linecap="round"/><circle cx="-16" cy="24" r="6" fill="#fff3d1" stroke="#17324d" stroke-width="2.5"/></g>
    <g data-part="arm-r" transform="translate(94 82)"><path d="M0 0 Q14 8 16 22" fill="none" stroke="#17324d" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="24" r="6" fill="#fff3d1" stroke="#17324d" stroke-width="2.5"/></g>
    <path data-part="body" d="M60 24 C88 24 100 48 100 74 C100 104 84 122 60 122 C36 122 20 104 20 74 C20 48 32 24 60 24 Z" fill="url(#luma-body-g-${u})" stroke="#17324d" stroke-width="3" stroke-linejoin="round"/>
    <path data-part="ribbon" d="M24 96 C44 104 76 104 96 96 L98 106 C76 114 44 114 22 106 Z" fill="url(#luma-ribbon-g-${u})" stroke="#17324d" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M86 103 C94 108 100 118 96 126 C92 120 88 114 82 110 Z" fill="#1fa6a2" stroke="#17324d" stroke-width="2.5" stroke-linejoin="round"/>
    <g data-part="face">
      <ellipse cx="43" cy="70" rx="7" ry="4" fill="#f2765a" opacity=".35"/>
      <ellipse cx="77" cy="70" rx="7" ry="4" fill="#f2765a" opacity=".35"/>
      <path data-part="brow-l" d="${BROWS.rest[0]}" fill="none" stroke="#17324d" stroke-width="3" stroke-linecap="round"/>
      <path data-part="brow-r" d="${BROWS.rest[1]}" fill="none" stroke="#17324d" stroke-width="3" stroke-linecap="round"/>
      <g data-part="eyes">
        <g data-part="eye-l"><ellipse cx="46" cy="60" rx="7.5" ry="9" fill="#ffffff" stroke="#17324d" stroke-width="2.5"/><circle data-part="pupil" cx="46" cy="61" r="4.4" fill="#17324d"/><circle cx="47.6" cy="58.6" r="1.5" fill="#ffffff"/></g>
        <g data-part="eye-r"><ellipse cx="74" cy="60" rx="7.5" ry="9" fill="#ffffff" stroke="#17324d" stroke-width="2.5"/><circle data-part="pupil" cx="74" cy="61" r="4.4" fill="#17324d"/><circle cx="75.6" cy="58.6" r="1.5" fill="#ffffff"/></g>
        <g data-part="lids"><path d="M37 60 Q46 46 55 60 Z" fill="#f7d27e"/><path d="M65 60 Q74 46 83 60 Z" fill="#f7d27e"/></g>
      </g>
      <path data-part="mouth" d="${MOUTH.smile}" fill="#b42318" fill-opacity=".85" stroke="#17324d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g data-part="mic" transform="translate(60 44)"><circle r="5" fill="#0b6e6a"/><circle r="9" fill="none" stroke="#0b6e6a" stroke-width="2"/></g>
    <g data-part="voice-waves" opacity="0">
      <path d="M13 52 Q6 64 13 76" fill="none" stroke="#1fa6a2" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M107 52 Q114 64 107 76" fill="none" stroke="#1fa6a2" stroke-width="2.6" stroke-linecap="round"/>
    </g>
    <g data-part="celebrate-stars" opacity="0">
      <path d="M104 20 L106 25 L111 27 L106 29 L104 34 L102 29 L97 27 L102 25 Z" fill="#f2c15b"/>
      <path d="M16 26 L18 30 L22 32 L18 34 L16 38 L14 34 L10 32 L14 30 Z" fill="#1fa6a2"/>
      <path d="M18 90 L20 93 L23 95 L20 97 L18 100 L16 97 L13 95 L16 93 Z" fill="#f2765a"/>
    </g>
  </g>
</svg>`;
}

/**
 * Mounts a live avatar in `host`. Returns a controller:
 *   set(state)        switch to one of AVATAR_STATES (unknown states are ignored)
 *   look(x, y)        glance toward a viewport point (pupils move; arm points when state is "pointing")
 *   word()            one spoken word boundary: the mouth opens, then relaxes
 *   motion(mode)      "auto" | "reduced" | "still"
 *   destroy()
 */
export function mountAvatar(host, { size = 120, title = "Luma", motion = "auto" } = {}) {
  host.innerHTML = lumaSvg({ size, title });
  const svg = host.querySelector("svg");
  const part = (n) => svg.querySelector(`[data-part="${n}"]`);
  const mouth = part("mouth");
  const browL = part("brow-l");
  const browR = part("brow-r");
  const pupils = [...svg.querySelectorAll('[data-part="pupil"]')];
  const armR = part("arm-r");
  let state = "idle";
  let mouthTimer = 0;
  let blinkTimer = 0;
  const media = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  let mode = motion;
  const still = () => mode === "still" || (mode !== "auto" ? false : Boolean(media?.matches));
  const applyMotion = () => {
    host.dataset.motion = mode === "auto" ? (media?.matches ? "reduced" : "full") : mode;
    if (host.dataset.motion === "full") startRive?.();
    else stopRive?.();
  };

  function face(s) {
    const [m, b] = FACE[s] || FACE.idle;
    mouth.setAttribute("d", MOUTH[m]);
    browL.setAttribute("d", BROWS[b][0]);
    browR.setAttribute("d", BROWS[b][1]);
  }
  let rive = null;
  function startRive() {
    if (rive || still() || host.dataset.motion === "reduced") return;
    rive = mountRiveAsset(host, "luma", { fallback: svg, values: { mood: state } });
  }
  function stopRive() {
    rive?.dispose();
    rive = null;
  }
  function set(next) {
    if (!isAvatarState(next) || next === state) return;
    state = next;
    rive?.set("mood", next);
    if (next !== "pointing") rive?.set("armAngle", 0);
    host.dataset.state = next;
    face(next);
    if (next !== "pointing") armR.removeAttribute("transform-origin");
    if (next !== "pointing") armR.setAttribute("transform", "translate(94 82)");
    if (next !== "pointing" && next !== "listening") look(null);
  }
  function look(x, y) {
    const r = svg.getBoundingClientRect();
    let dx = 0;
    let dy = 0;
    if (x != null && r.width) {
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.43;
      const len = Math.hypot(x - cx, y - cy) || 1;
      dx = ((x - cx) / len) * 2.6;
      dy = ((y - cy) / len) * 2.6;
    }
    rive?.set("lookX", dx / 2.6);
    rive?.set("lookY", dy / 2.6);
    pupils.forEach((p, i) => {
      p.setAttribute("cx", String((i ? 74 : 46) + dx));
      p.setAttribute("cy", String(61 + dy));
    });
    if (state === "pointing" && x != null && r.width) {
      // Raise the right arm toward the target: angle from the shoulder, clamped to a natural range.
      const sx = r.left + (94 / 120) * r.width;
      const sy = r.top + (82 / 140) * r.height;
      const deg = (Math.atan2(y - sy, x - sx) * 180) / Math.PI;
      const a = Math.max(-150, Math.min(60, deg - 55));
      armR.setAttribute("transform", `translate(94 82) rotate(${still() ? 0 : a.toFixed(1)})`);
      rive?.set("armAngle", still() ? 0 : (a * Math.PI) / 180);
    }
  }
  function word() {
    if (state !== "speaking" && state !== "explaining") return;
    mouth.setAttribute("d", MOUTH.open);
    rive?.set("mouthOpen", true);
    clearTimeout(mouthTimer);
    mouthTimer = setTimeout(() => {
      mouth.setAttribute("d", MOUTH.rest);
      rive?.set("mouthOpen", false);
    }, 140);
  }
  function blink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(
      () => {
        if (!still() && state !== "offline") {
          host.classList.add("is-blink");
          setTimeout(() => host.classList.remove("is-blink"), 140);
        }
        blink();
      },
      2600 + Math.random() * 3200,
    );
  }
  media?.addEventListener?.("change", applyMotion);
  host.classList.add("luma-avatar");
  host.dataset.state = state;
  applyMotion();
  face(state);
  blink();
  return {
    get state() {
      return state;
    },
    states: AVATAR_STATES,
    set,
    look,
    word,
    motion(m) {
      mode = ["auto", "reduced", "still"].includes(m) ? m : "auto";
      applyMotion();
    },
    destroy() {
      stopRive();
      clearTimeout(blinkTimer);
      clearTimeout(mouthTimer);
      media?.removeEventListener?.("change", applyMotion);
      host.innerHTML = "";
    },
  };
}

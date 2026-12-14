// Future Language Lab — the living scene.
//
// Every mission sits inside a slow atmosphere that matches its world: stars over the lunar south pole,
// light through water at the wetland station, warm windows in the city, pollen in the garden, scan lines
// in the lab. The layers are decoration only (aria-hidden) and use no images: one markup block and CSS
// gradients/dots, so the whole effect costs a few KB and stays smooth on a Chromebook.
//
// Three rules:
//   1. Nothing here carries meaning. The stage, the words and the captions do that.
//   2. Motion stops for prefers-reduced-motion and pauses when the scene is off screen.
//   3. A pointer moves the layers a few pixels (parallax), never more; touch does nothing.

const SCENE_BIOME = {
  lunar: "space",
  "space-station": "space",
  "comms-center": "space",
  ocean: "water",
  "eco-station": "water",
  city: "city",
  "green-city": "city",
  "transit-hub": "city",
  market: "city",
  garden: "garden",
  "robot-lab": "lab",
  "emergency-center": "lab",
  "digital-museum": "lab",
};

const SYSTEM_BIOME = {
  worlds: "frontier",
  simulations: "lab",
  encounters: "studio",
  voice: "studio",
  director: "stage",
  council: "civic",
};

/** Biome id for a mission: its scene first, then its lab, then a calm default. */
export function sceneBiome(mission) {
  return (
    SCENE_BIOME[mission?.sceneId] || SYSTEM_BIOME[mission?.system] || "studio"
  );
}

/**
 * The decorative layers for a mission scene. Raw markup (call with html`` or insert with raw()).
 * `variant="cover"` is the wide hub hero; `variant="shell"` fills a mission page.
 */
export function immersionLayers(mission, variant = "shell") {
  const biome = sceneBiome(mission);
  return `<div class="fl-immersion fl-immersion--${variant}" data-fl-immersion data-fl-biome="${biome}" aria-hidden="true">
  <span class="fl-imm fl-imm--wash"></span>
  <span class="fl-imm fl-imm--sun"></span>
  <span class="fl-imm fl-imm--band fl-imm--band-a"></span>
  <span class="fl-imm fl-imm--band fl-imm--band-b"></span>
  <span class="fl-imm fl-imm--dots"></span>
  <span class="fl-imm fl-imm--motes"></span>
  <span class="fl-imm fl-imm--haze"></span>
  <span class="fl-imm fl-imm--vignette"></span>
</div>`;
}

function calm() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

let bound = false;
let frame = 0;

/**
 * Bind parallax and visibility pausing for every scene on the page (idempotent).
 * Safe to call on each render: it only adds listeners once and re-scans the DOM.
 */
export function bindImmersion(root = document) {
  const scenes = [...root.querySelectorAll("[data-fl-immersion]")];
  if (!scenes.length) return;

  // Pause the CSS animations while a scene is off screen (saves battery on long mission pages).
  if (typeof IntersectionObserver === "function" && !calm()) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle("is-visible", e.isIntersecting);
      },
      { rootMargin: "120px" },
    );
    for (const s of scenes) if (!s.dataset.flObserved) {
      s.dataset.flObserved = "1";
      io.observe(s);
    }
  }

  if (bound || calm()) return;
  bound = true;
  const move = (e) => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const x = (e.clientX / w - 0.5) * 2;
      const y = (e.clientY / h - 0.5) * 2;
      for (const s of document.querySelectorAll("[data-fl-immersion]")) {
        s.style.setProperty("--fl-px", x.toFixed(3));
        s.style.setProperty("--fl-py", y.toFixed(3));
      }
    });
  };
  window.addEventListener("pointermove", move, { passive: true });
}

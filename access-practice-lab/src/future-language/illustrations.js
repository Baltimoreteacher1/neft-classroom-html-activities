// Future Language Lab — Editorial-Grade Reactive SVG Illustrations
// Designed for clarity, warmth, spatial hierarchy, and zero overlapping labels.
// Palette: Deep Harbor #15324a, Sea Teal #0d7a74, Warm Sun #f0b443, Terracotta #c85a38,
// Botanical Green #2a7f56, Warm Cream #faf6ee, Soft Sky #e3f2ee. Zero purple, zero neon.

import { raw } from "../util.js";

/**
 * Hero illustration for the Explore Hub: a stylized diorama showing speech waves transforming
 * a living landscape (garden, sun, river, community).
 */
export function renderHeroArtSVG() {
  return raw(`<svg viewBox="0 0 460 280" width="460" height="280" class="fl-hero-svg" role="img" aria-hidden="true">
    <defs>
      <linearGradient id="flHeroSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1d4d68"/>
        <stop offset="100%" stop-color="#2c6f82"/>
      </linearGradient>
      <linearGradient id="flHeroHill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#48a87f"/>
        <stop offset="100%" stop-color="#2a7f56"/>
      </linearGradient>
      <linearGradient id="flHeroSun" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fde18c"/>
        <stop offset="100%" stop-color="#f0b443"/>
      </linearGradient>
    </defs>
    <rect width="460" height="280" rx="22" fill="url(#flHeroSky)"/>
    <!-- Soft atmosphere rings -->
    <circle cx="366" cy="72" r="56" fill="#fde18c" opacity="0.14"/>
    <circle cx="366" cy="72" r="38" fill="#fde18c" opacity="0.22"/>
    <circle cx="366" cy="72" r="26" fill="url(#flHeroSun)"/>
    <!-- Distant clouds -->
    <path d="M58 66 h56 a14 14 0 0 0 0-28 a18 18 0 0 0-34-6 a14 14 0 0 0-22 10 a12 12 0 0 0 0 24 z" fill="#ffffff" opacity="0.2"/>
    <path d="M210 50 h44 a11 11 0 0 0 0-22 a14 14 0 0 0-26-4 a11 11 0 0 0-18 8 a10 10 0 0 0 0 18 z" fill="#ffffff" opacity="0.18"/>
    <!-- Rolling hills -->
    <path d="M0 198 Q125 148 250 184 T460 166 L460 280 L0 280 Z" fill="#1d655c"/>
    <path d="M0 218 Q155 178 305 212 T460 196 L460 280 L0 280 Z" fill="url(#flHeroHill)"/>
    <!-- Winding warm path -->
    <path d="M168 280 Q210 232 252 214 Q288 198 310 182 L326 184 Q306 206 274 226 Q244 246 218 280 Z" fill="#f7e9cf"/>
    <!-- Cozy neighborhood greenhouse / studio -->
    <g transform="translate(274,116)">
      <rect x="0" y="28" width="96" height="58" rx="6" fill="#faf6ee" stroke="#15324a" stroke-width="2.5"/>
      <polygon points="-8,30 48,-2 104,30" fill="#c85a38" stroke="#15324a" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="14" y="42" width="24" height="24" rx="4" fill="#b7e4dc" stroke="#15324a" stroke-width="2"/>
      <line x1="26" y1="42" x2="26" y2="66" stroke="#15324a" stroke-width="1.5"/>
      <rect x="52" y="46" width="28" height="40" rx="4" fill="#f0b443" stroke="#15324a" stroke-width="2"/>
      <circle cx="74" cy="66" r="2.5" fill="#15324a"/>
    </g>
    <!-- Botanical trees -->
    <g transform="translate(388,136)">
      <rect x="16" y="42" width="8" height="28" rx="3" fill="#6b4730"/>
      <circle cx="20" cy="30" r="20" fill="#1f7a55"/>
      <circle cx="11" cy="24" r="13" fill="#329c6e"/>
    </g>
    <g transform="translate(46,162)">
      <rect x="14" y="34" width="7" height="24" rx="3" fill="#6b4730"/>
      <circle cx="18" cy="24" r="17" fill="#1f7a55"/>
      <circle cx="26" cy="20" r="12" fill="#329c6e"/>
    </g>
    <!-- Speech bubble emitting sound waves that bloom into the world -->
    <g transform="translate(32,76)">
      <rect x="0" y="0" width="166" height="72" rx="18" fill="#faf6ee" stroke="#15324a" stroke-width="2.5"/>
      <polygon points="26,72 44,72 22,90" fill="#faf6ee" stroke="#15324a" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="24" y="66" width="22" height="8" fill="#faf6ee"/>
      <!-- Sound wave bars inside speech bubble -->
      <rect x="20" y="28" width="6" height="16" rx="3" fill="#0d7a74"/>
      <rect x="32" y="18" width="6" height="36" rx="3" fill="#0d7a74"/>
      <rect x="44" y="24" width="6" height="24" rx="3" fill="#c85a38"/>
      <rect x="56" y="14" width="6" height="44" rx="3" fill="#f0b443"/>
      <rect x="68" y="22" width="6" height="28" rx="3" fill="#0d7a74"/>
      <line x1="88" y1="26" x2="146" y2="26" stroke="#15324a" stroke-width="4" stroke-linecap="round"/>
      <line x1="88" y1="42" x2="132" y2="42" stroke="#5b7285" stroke-width="4" stroke-linecap="round"/>
    </g>
    <!-- Connecting action arc from speech bubble to world -->
    <path d="M198 112 Q238 100 264 132" fill="none" stroke="#fde18c" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round"/>
    <circle cx="264" cy="132" r="5" fill="#fde18c"/>
  </svg>`);
}

/**
 * Renders an illustrated Living Language World scene that visibly transforms based on triggered Language-to-Action IDs.
 */
export function renderWorldSVG(sceneId, triggeredIds = [], discoveredIds = []) {
  const has = (id) => triggeredIds.includes(id);
  const saw = (id) => discoveredIds.includes(id);

  if (sceneId === "garden") {
    const sunReady = has("sunlight");
    const rampReady = has("accessibility");
    return raw(`<svg viewBox="0 0 680 360" width="680" height="360" class="fl-stage-svg" role="img" aria-label="Future Neighborhood Community Garden scene">
      <defs>
        <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${sunReady ? "#ccece7" : "#d8e6ee"}"/>
          <stop offset="100%" stop-color="#f6f9f7"/>
        </linearGradient>
        <linearGradient id="gLawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c9e4c5"/>
          <stop offset="100%" stop-color="#a7d2a8"/>
        </linearGradient>
      </defs>
      <!-- Sky & Atmosphere -->
      <rect width="680" height="360" rx="18" fill="url(#gSky)"/>
      <path d="M235 56 h54 a12 12 0 0 0 0-24 a16 16 0 0 0-30-6 a12 12 0 0 0-24 8 a11 11 0 0 0 0 22 z" fill="#ffffff" opacity="0.82"/>
      <!-- Sun -->
      <circle cx="595" cy="64" r="${sunReady ? 46 : 34}" fill="#fde18c" opacity="0.38"/>
      <circle cx="595" cy="64" r="${sunReady ? 30 : 24}" fill="#f0b443" stroke="#15324a" stroke-width="2.5"/>
      ${sunReady ? `<g stroke="#e09a24" stroke-width="2.8" stroke-linecap="round" opacity="0.85"><line x1="595" y1="16" x2="595" y2="26"/><line x1="642" y1="64" x2="652" y2="64"/><line x1="540" y1="64" x2="550" y2="64"/><line x1="560" y1="98" x2="495" y2="152" stroke-dasharray="6 6"/></g>` : ""}
      <!-- Ground & Sidewalk -->
      <path d="M0 165 Q220 152 440 164 T680 158 L680 360 L0 360 Z" fill="url(#gLawn)"/>
      <rect y="308" width="680" height="52" fill="#e6dfd1"/>
      <line x1="0" y1="308" x2="680" y2="308" stroke="#bfb5a3" stroke-width="3"/>

      <!-- Left: Brick Building & Cast Shadow -->
      <polygon points="32,202 192,202 248,266 32,266" fill="#15324a" opacity="0.16"/>
      <rect x="32" y="84" width="160" height="120" rx="8" fill="#6b7f90" stroke="#15324a" stroke-width="2.8"/>
      <rect x="26" y="76" width="172" height="14" rx="4" fill="#4e6273" stroke="#15324a" stroke-width="2.5"/>
      <g fill="#d9ece7" stroke="#15324a" stroke-width="2">
        <rect x="48" y="106" width="30" height="34" rx="4"/>
        <rect x="96" y="106" width="30" height="34" rx="4"/>
        <rect x="144" y="106" width="30" height="34" rx="4"/>
      </g>
      <!-- Clean label pill for Shaded Wall -->
      <rect x="38" y="218" width="154" height="28" rx="14" fill="#ffffff" stroke="#15324a" stroke-width="1.5"/>
      <text x="115" y="236" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#15324a">North Wall · 2 hrs sun</text>

      <!-- Right: Sunny South Clearing -->
      <ellipse cx="478" cy="236" rx="156" ry="64" fill="${sunReady ? "#b8e2bd" : "#d8ecd6"}" stroke="${sunReady ? "#0d7a74" : "#6c9186"}" stroke-width="2.8" stroke-dasharray="${sunReady ? "0" : "8 6"}"/>
      <!-- Clean label pill ABOVE clearing (no overlap!) -->
      <rect x="358" y="146" width="240" height="28" rx="14" fill="${sunReady ? "#0d7a74" : "#ffffff"}" stroke="#0d7a74" stroke-width="1.8"/>
      <text x="478" y="164" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="${sunReady ? "#ffffff" : "#0b5e59"}">${sunReady ? "✓ Sunny South Garden Active" : "South Clearing · 7 hrs sun"}</text>

      <!-- Raised Garden Beds (bloom when student mentions sun/south) -->
      ${
        sunReady
          ? `<g>
              <!-- Bed 1 -->
              <rect x="378" y="208" width="90" height="48" rx="7" fill="#8b5a3c" stroke="#15324a" stroke-width="2.5"/>
              <rect x="384" y="214" width="78" height="34" rx="4" fill="#5e3d28"/>
              <circle cx="402" cy="212" r="13" fill="#238859"/><circle cx="424" cy="206" r="15" fill="#2fa36c"/><circle cx="448" cy="213" r="12" fill="#238859"/>
              <circle cx="406" cy="206" r="4.5" fill="#fde18c"/><circle cx="444" cy="208" r="4.5" fill="#e86f51"/>
              <!-- Bed 2 -->
              <rect x="488" y="208" width="90" height="48" rx="7" fill="#8b5a3c" stroke="#15324a" stroke-width="2.5"/>
              <rect x="494" y="214" width="78" height="34" rx="4" fill="#5e3d28"/>
              <circle cx="512" cy="212" r="13" fill="#238859"/><circle cx="534" cy="206" r="15" fill="#2fa36c"/><circle cx="556" cy="213" r="12" fill="#238859"/>
              <circle cx="534" cy="202" r="5" fill="#f0b443"/><circle cx="514" cy="207" r="4" fill="#ffffff"/>
            </g>`
          : `<text x="478" y="240" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600" fill="#3a5263">Explain where to place the garden below</text>`
      }

      <!-- Accessible Ramp & Path (builds when student mentions ramp/path/wheelchair/accessible) -->
      ${
        rampReady
          ? `<g>
              <path d="M 192 312 L 368 248 L 392 272 L 222 332 Z" fill="#faf6ee" stroke="#15324a" stroke-width="2.8" stroke-linejoin="round"/>
              <line x1="212" y1="319" x2="378" y2="260" stroke="#0d7a74" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round"/>
              <rect x="218" y="274" width="166" height="28" rx="14" fill="#0d7a74"/>
              <text x="301" y="292" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#ffffff">✓ Accessible Wide Ramp</text>
            </g>`
          : `<g>
              <rect x="196" y="282" width="186" height="28" rx="14" fill="#fff8f4" stroke="#c85a38" stroke-width="2" stroke-dasharray="5 4"/>
              <text x="289" y="300" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#9c391c">${saw("curb") ? "Steep curb blocks wheelchairs" : "Tap Sidewalk Curb clue"}</text>
            </g>`
      }

      <!-- Top-left World Status Pill -->
      <rect x="18" y="16" width="268" height="34" rx="17" fill="#15324a"/>
      <text x="152" y="37" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#ffffff">${sunReady && rampReady ? "✓ World Updated: Sunny & Accessible" : sunReady ? "Garden Placed — Add Access Path!" : "1. Explore Clues · 2. Explain Plan"}</text>
    </svg>`);
  }

  if (sceneId === "ocean") {
    const sensorOn = has("sensor") || has("temperature");
    const coralSafe = has("shade") || has("protect") || has("current");
    return raw(`<svg viewBox="0 0 680 360" width="680" height="360" class="fl-stage-svg" role="img" aria-label="Ocean Discovery Station coral reef scene">
      <defs>
        <linearGradient id="ocWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#197282"/>
          <stop offset="55%" stop-color="#104c63"/>
          <stop offset="100%" stop-color="#0b3145"/>
        </linearGradient>
      </defs>
      <rect width="680" height="360" rx="18" fill="url(#ocWater)"/>
      <rect width="680" height="78" rx="18" fill="#d8efe9"/>
      <path d="M0 76 Q85 62 170 76 T340 76 T510 76 T680 76 L680 96 L0 96 Z" fill="#1e8494"/>
      <!-- Sunbeams underwater -->
      <polygon points="480,78 560,78 460,290 360,290" fill="#ffffff" opacity="0.06"/>
      <polygon points="220,78 280,78 210,290 130,290" fill="#ffffff" opacity="0.05"/>
      <!-- Research Vessel -->
      <g transform="translate(76,34)">
        <rect x="26" y="10" width="52" height="26" rx="5" fill="#faf6ee" stroke="#15324a" stroke-width="2.5"/>
        <rect x="36" y="16" width="14" height="12" rx="2" fill="#89d2dc"/>
        <rect x="56" y="16" width="14" height="12" rx="2" fill="#89d2dc"/>
        <path d="M0 36 L116 36 L100 56 L16 56 Z" fill="#f0b443" stroke="#15324a" stroke-width="2.5" stroke-linejoin="round"/>
      </g>
      <!-- Sandy Reef Floor -->
      <path d="M0 296 Q170 274 340 298 T680 286 L680 360 L0 360 Z" fill="#e7d1a5"/>
      <!-- Coral Formations -->
      <g stroke="#15324a" stroke-width="2">
        <path d="M210 294 C200 248 228 228 240 256 C252 218 284 232 272 294 Z" fill="${coralSafe ? "#e57a5a" : "#cfd9de"}"/>
        <path d="M298 298 C292 252 322 232 332 264 C346 226 374 244 358 298 Z" fill="${coralSafe ? "#f0b443" : "#dce3e7"}"/>
        <path d="M388 295 C384 256 412 242 422 268 C434 236 462 252 450 295 Z" fill="${coralSafe ? "#2fa36c" : "#cfd9de"}"/>
      </g>
      <!-- Swimming Fish when healthy -->
      ${coralSafe ? `<g fill="#fde18c"><ellipse cx="496" cy="212" rx="14" ry="7"/><polygon points="510,212 520,206 520,218"/><ellipse cx="534" cy="236" rx="11" ry="6"/><polygon points="545,236 554,231 554,241"/></g>` : ""}
      <!-- Sensor Buoy -->
      ${
        sensorOn
          ? `<g>
              <line x1="168" y1="90" x2="312" y2="214" stroke="#fde18c" stroke-width="3" stroke-dasharray="6 4"/>
              <circle cx="312" cy="214" r="15" fill="#0d7a74" stroke="#ffffff" stroke-width="3"/>
              <rect x="336" y="196" width="166" height="34" rx="17" fill="#faf6ee" stroke="#15324a" stroke-width="2"/>
              <text x="419" y="217" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#15324a">✓ Sensor: 27.2°C</text>
            </g>`
          : `<rect x="190" y="162" width="300" height="34" rx="17" fill="#15324a" opacity="0.78"/><text x="340" y="183" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="700" fill="#e3f2ee">Explain how to monitor &amp; protect the reef</text>`
      }
      ${
        coralSafe
          ? `<rect x="464" y="114" width="194" height="32" rx="16" fill="#0d7a74" stroke="#ffffff" stroke-width="1.5"/>
             <text x="561" y="134" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#ffffff">✓ Protected No-Anchor Zone</text>`
          : ""
      }
      <rect x="18" y="16" width="268" height="34" rx="17" fill="#15324a"/>
      <text x="152" y="37" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#ffffff">${sensorOn && coralSafe ? "✓ Ocean Station: Reef Recovering" : sensorOn ? "Sensor Live — Add Protection!" : "Ocean Discovery Station"}</text>
    </svg>`);
  }

  // Sustainable City (6-8) or Lunar Habitat (6-8)
  const isLunar = sceneId === "lunar";
  const activeCount = triggeredIds.length;
  if (isLunar) {
    return raw(`<svg viewBox="0 0 680 360" width="680" height="360" class="fl-stage-svg" role="img" aria-label="Lunar South Pole Research Habitat scene">
      <rect width="680" height="360" rx="18" fill="#0e2236"/>
      <!-- Stars & Earthrise -->
      <g fill="#ffffff" opacity="0.75"><circle cx="84" cy="52" r="1.8"/><circle cx="192" cy="36" r="1.5"/><circle cx="310" cy="64" r="2"/><circle cx="442" cy="44" r="1.5"/><circle cx="610" cy="72" r="2"/></g>
      <circle cx="566" cy="76" r="28" fill="#2a88a8" stroke="#8ad4e6" stroke-width="2"/>
      <path d="M554 64 Q568 58 578 70 Q570 84 554 80 Z" fill="#3da374"/>
      <!-- Lunar Surface & Crater -->
      <path d="M0 236 Q180 202 340 234 T680 218 L680 360 L0 360 Z" fill="#cfd6dc"/>
      <ellipse cx="145" cy="276" rx="92" ry="26" fill="#9aa8b6" stroke="#6c7d8d" stroke-width="2"/>
      <text x="145" y="281" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#15324a">Shadowed Ice Basin</text>
      <!-- Geodesic Habitat Dome -->
      <path d="M298 256 A82 74 0 0 1 462 256 Z" fill="${activeCount >= 2 ? "#e3f2ee" : "#e9eef2"}" stroke="${activeCount >= 2 ? "#0d7a74" : "#15324a"}" stroke-width="3"/>
      <path d="M312 256 A68 60 0 0 1 448 256" fill="none" stroke="#89a3b2" stroke-width="1.5" stroke-dasharray="6 4"/>
      ${activeCount >= 2 ? `<rect x="288" y="264" width="184" height="28" rx="14" fill="#0d7a74"/><text x="380" y="282" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#ffffff">✓ Regolith Shield Active</text>` : ""}
      <!-- Solar Array on Rim -->
      <g transform="translate(510,168)">
        <rect x="0" y="0" width="94" height="44" rx="6" fill="${activeCount >= 1 ? "#1fa6a2" : "#566b7c"}" stroke="#ffffff" stroke-width="2"/>
        <line x1="31" y1="0" x2="31" y2="44" stroke="#ffffff" stroke-width="1.5"/><line x1="62" y1="0" x2="62" y2="44" stroke="#ffffff" stroke-width="1.5"/>
        <line x1="0" y1="22" x2="94" y2="22" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="43" y="44" width="8" height="26" fill="#7c8f9e"/>
      </g>
      <rect x="18" y="16" width="286" height="34" rx="17" fill="#1b4364" stroke="#8ad4e6" stroke-width="1.5"/>
      <text x="161" y="37" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#ffffff">${activeCount >= 2 ? "✓ Lunar Habitat Fully Activated" : activeCount === 1 ? "Solar Active — Add Shielding!" : "Lunar South Pole Base"}</text>
    </svg>`);
  }

  // Sustainable City District
  return raw(`<svg viewBox="0 0 680 360" width="680" height="360" class="fl-stage-svg" role="img" aria-label="Sustainable City Heat-Island Lab scene">
    <defs>
      <linearGradient id="cSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${activeCount >= 2 ? "#cbece6" : "#f3dfc8"}"/>
        <stop offset="100%" stop-color="#faf6ee"/>
      </linearGradient>
    </defs>
    <rect width="680" height="360" rx="18" fill="url(#cSky)"/>
    <circle cx="590" cy="64" r="32" fill="${activeCount >= 2 ? "#f0b443" : "#d96b43"}" stroke="#15324a" stroke-width="2.5"/>
    <rect y="220" width="680" height="140" fill="${activeCount >= 2 ? "#c5e2cd" : "#d6d4ce"}"/>
    <!-- Street Corridor -->
    <rect y="268" width="680" height="58" fill="${activeCount >= 1 ? "#899aa6" : "#4b555e"}"/>
    <line x1="0" y1="297" x2="680" y2="297" stroke="#faf6ee" stroke-width="3" stroke-dasharray="16 14"/>
    <!-- Buildings -->
    <rect x="44" y="108" width="128" height="146" rx="8" fill="#ffffff" stroke="#15324a" stroke-width="2.5"/>
    <rect x="44" y="100" width="128" height="12" rx="4" fill="${activeCount >= 1 ? "#e3f2ee" : "#566573"}" stroke="#15324a" stroke-width="2"/>
    <rect x="220" y="84" width="164" height="170" rx="8" fill="#ffffff" stroke="#15324a" stroke-width="2.5"/>
    <rect x="220" y="76" width="164" height="12" rx="4" fill="${activeCount >= 1 ? "#2fa36c" : "#566573"}" stroke="#15324a" stroke-width="2"/>
    <rect x="444" y="124" width="136" height="130" rx="8" fill="#ffffff" stroke="#15324a" stroke-width="2.5"/>
    <!-- Tree Canopy & Bioswales activate when explained -->
    ${activeCount >= 1 ? `<g><circle cx="195" cy="216" r="22" fill="#238859"/><rect x="192" y="236" width="6" height="24" fill="#6b4730"/><circle cx="412" cy="216" r="24" fill="#2fa36c"/><rect x="409" y="238" width="6" height="22" fill="#6b4730"/></g>` : ""}
    ${activeCount >= 2 ? `<rect x="46" y="330" width="214" height="24" rx="12" fill="#0d7a74"/><text x="153" y="346" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="#ffffff">✓ Permeable Bioswale Active</text>` : ""}
    <rect x="18" y="16" width="280" height="34" rx="17" fill="#15324a"/>
    <text x="158" y="37" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#ffffff">${activeCount >= 2 ? "✓ City Cooled &amp; Flood-Safe" : activeCount === 1 ? "Canopy Added — Address Runoff!" : "Urban Heat-Island District"}</text>
  </svg>`);
}

/**
 * Renders a crisp, clean, illustrated Simulation SVG driven by verified scientific/mathematical outputs.
 */
export function renderSimulationSVG(modelId, vars, output, triggeredIds = []) {
  if (modelId === "plant-growth") {
    const stemH = Math.max(28, output.heightCm * 5.2);
    const topY = 252 - stemH;
    const leafColor = output.health === "thriving" ? "#238859" : output.health === "growing" ? "#6da34d" : "#b89643";
    return raw(`<svg viewBox="0 0 680 320" width="680" height="320" class="fl-stage-svg" role="img" aria-label="Plant growth simulation model">
      <rect width="680" height="320" rx="18" fill="#f7f4ec"/>
      <rect x="16" y="16" width="648" height="288" rx="14" fill="#ffffff" stroke="#d9e4e2" stroke-width="2"/>
      <!-- Sun -->
      <circle cx="576" cy="76" r="${20 + Math.round((vars.sun ?? 50) * 0.24)}" fill="#f0b443" opacity="${0.35 + ((vars.sun ?? 50) / 100) * 0.65}" stroke="#15324a" stroke-width="2.5"/>
      <rect x="518" y="128" width="116" height="26" rx="13" fill="#fdf4e3" stroke="#e5c782" stroke-width="1.5"/>
      <text x="576" y="145" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#7c4d00">Sunlight ${vars.sun ?? 50}%</text>
      <!-- Water gauge -->
      <rect x="44" y="54" width="128" height="26" rx="13" fill="#e3f2ee" stroke="#9fd3ca" stroke-width="1.5"/>
      <text x="108" y="71" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#0b5e59">Water ${vars.water ?? 50}%</text>
      <rect x="44" y="92" width="128" height="14" rx="7" fill="#e5eeed"/>
      <rect x="44" y="92" width="${Math.round(((vars.water ?? 50) / 100) * 128)}" height="14" rx="7" fill="#0d7a74"/>
      <!-- Terracotta Pot -->
      <polygon points="282,252 398,252 382,296 298,296" fill="#c85a38" stroke="#15324a" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="272" y="238" width="136" height="16" rx="6" fill="#a8492d" stroke="#15324a" stroke-width="2.5"/>
      <!-- Plant Stem & Botanical Leaves -->
      <line x1="340" y1="238" x2="340" y2="${topY}" stroke="${leafColor}" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="312" cy="${topY + 34}" rx="26" ry="13" transform="rotate(-24 312 ${topY + 34})" fill="${leafColor}" stroke="#15324a" stroke-width="2"/>
      <ellipse cx="368" cy="${topY + 20}" rx="26" ry="13" transform="rotate(24 368 ${topY + 20})" fill="${leafColor}" stroke="#15324a" stroke-width="2"/>
      ${output.health === "thriving" ? `<circle cx="340" cy="${topY - 8}" r="16" fill="#f0b443" stroke="#15324a" stroke-width="2.5"/><circle cx="340" cy="${topY - 8}" r="6" fill="#6b4730"/>` : ""}
      <!-- Height Readout Badge -->
      <line x1="432" y1="238" x2="432" y2="82" stroke="#9fb1bc" stroke-width="2" stroke-dasharray="4 4"/>
      <rect x="444" y="${Math.max(64, topY - 14)}" width="114" height="32" rx="16" fill="#15324a"/>
      <text x="501" y="${Math.max(85, topY + 7)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13.5" font-weight="800" fill="#ffffff">${output.heightCm} cm</text>
      ${triggeredIds.length ? `<rect x="34" y="256" width="212" height="28" rx="14" fill="#0d7a74"/><text x="140" y="274" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="800" fill="#ffffff">✓ Linked to your explanation</text>` : ""}
    </svg>`);
  }

  if (modelId === "playground-shade") {
    const shadeW = Math.round(((vars.shade ?? 20) / 100) * 360);
    const barColor = output.safe ? "#0d7a74" : "#c85a38";
    return raw(`<svg viewBox="0 0 680 320" width="680" height="320" class="fl-stage-svg" role="img" aria-label="Playground shade and surface heat simulation">
      <rect width="680" height="320" rx="18" fill="#f7f4ec"/>
      <rect x="16" y="16" width="648" height="288" rx="14" fill="#ffffff" stroke="#d9e4e2" stroke-width="2"/>
      <!-- Playground Surface -->
      <rect x="46" y="166" width="420" height="102" rx="14" fill="${(vars.reflect ?? 20) > 50 ? "#dfe6e2" : "#6c7680"}" stroke="#15324a" stroke-width="2.5"/>
      <!-- Shade Canopy -->
      <rect x="46" y="102" width="${Math.max(36, shadeW)}" height="24" rx="12" fill="#0d7a74" stroke="#15324a" stroke-width="2.5"/>
      <rect x="46" y="166" width="${Math.max(36, shadeW)}" height="102" rx="14" fill="#15324a" opacity="0.22"/>
      <rect x="78" y="202" width="356" height="32" rx="16" fill="#ffffff" opacity="0.94"/>
      <text x="256" y="222" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="800" fill="#15324a">Shade ${vars.shade ?? 20}% · Reflective Surface ${vars.reflect ?? 20}%</text>
      <!-- Thermometer -->
      <rect x="540" y="46" width="48" height="186" rx="24" fill="#f4f7f6" stroke="#15324a" stroke-width="2.5"/>
      <rect x="552" y="${Math.max(58, 222 - (output.tempF - 60) * 2.7)}" width="24" height="${Math.min(162, Math.max(24, (output.tempF - 60) * 2.7))}" rx="12" fill="${barColor}"/>
      <text x="564" y="264" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="20" font-weight="900" fill="${barColor}">${output.tempF}°F</text>
      <text x="564" y="286" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#15324a">${output.safe ? "Safe ≤ 88°F" : "Too Hot"}</text>
    </svg>`);
  }

  // 6-8 Ecosystem or Urban Energy Data Visualization (Light, Clean Editorial Dashboard Style!)
  const isEco = modelId === "ecosystem-balance";
  const m1Label = isEco ? "Dissolved Oxygen" : "Emissions Reduction";
  const m1Val = isEco ? output.oxygen : output.emissionsDrop;
  const m2Label = isEco ? "Fish Population Index" : "Grid Reliability";
  const m2Val = isEco ? Math.min(100, Math.round(output.fishPop / 2.2)) : output.reliability;
  const ok = isEco ? output.stable : output.balanced;
  return raw(`<svg viewBox="0 0 680 300" width="680" height="300" class="fl-stage-svg" role="img" aria-label="Systems simulation data chart">
    <rect width="680" height="300" rx="18" fill="#15324a"/>
    <text x="32" y="42" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="800" fill="#e3f2ee">${isEco ? "Chesapeake Wetland Live Data Model" : "Urban Clean-Energy Grid Live Model"}</text>
    <!-- Metric Bars Card -->
    <rect x="32" y="64" width="320" height="204" rx="14" fill="#1e4463"/>
    <text x="56" y="102" font-family="Inter, system-ui, sans-serif" font-size="13.5" font-weight="700" fill="#ffffff">${m1Label}: ${m1Val}%</text>
    <rect x="56" y="114" width="272" height="24" rx="12" fill="#10293e"/>
    <rect x="56" y="114" width="${Math.round((Math.min(100, m1Val) / 100) * 272)}" height="24" rx="12" fill="#1fa6a2"/>
    <text x="56" y="178" font-family="Inter, system-ui, sans-serif" font-size="13.5" font-weight="700" fill="#ffffff">${m2Label}: ${m2Val}%</text>
    <rect x="56" y="190" width="272" height="24" rx="12" fill="#10293e"/>
    <rect x="56" y="190" width="${Math.round((Math.min(100, m2Val) / 100) * 272)}" height="24" rx="12" fill="#f0b443"/>
    <text x="56" y="246" font-family="Inter, system-ui, sans-serif" font-size="12" fill="#c5e2ec">${isEco ? "Target: Oxygen ≥ 65% and Fish ≥ 110" : "Target: Cut ≥ 45% · Grid ≥ 85% · Cost ≤ $95M"}</text>
    <!-- Status Card -->
    <rect x="376" y="64" width="272" height="204" rx="14" fill="#faf6ee"/>
    <circle cx="512" cy="136" r="42" fill="${ok ? "#0d7a74" : "#c85a38"}"/>
    <text x="512" y="142" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="900" fill="#ffffff">${ok ? "STABLE" : "AT RISK"}</text>
    <text x="512" y="206" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="#15324a">${isEco ? `Fish: ${output.fishPop} · O₂: ${output.oxygen}%` : `Cost: $${output.costM}M · Grid: ${output.reliability}%`}</text>
    <text x="512" y="232" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" fill="#4b5d6c">${triggeredIds.length ? "✓ Mapped to your explanation" : "Move sliders to test variables"}</text>
  </svg>`);
}

/**
 * Warm, expressive character portrait SVG with shoulders, hair, and clear emotion cues.
 */
export function renderCharacterSVG(name, mood = "curious", accent = "#0d7a74") {
  const mouth =
    mood === "celebrating"
      ? `<path d="M40 62 Q56 76 72 62" fill="none" stroke="#15324a" stroke-width="3.2" stroke-linecap="round"/>`
      : mood === "clarifying"
        ? `<path d="M45 66 Q56 61 67 66" fill="none" stroke="#15324a" stroke-width="3.2" stroke-linecap="round"/>`
        : mood === "encouraging"
          ? `<path d="M43 62 Q56 71 69 62" fill="none" stroke="#15324a" stroke-width="3.2" stroke-linecap="round"/>`
          : `<path d="M46 64 Q56 67 66 64" fill="none" stroke="#15324a" stroke-width="3" stroke-linecap="round"/>`;
  // The wrapper is the Rive host (partner-rive.js): the animated partner draws over this SVG with the same mood.
  return raw(`<span class="fl-char" data-fl-char data-mood="${mood}" data-accent="${accent}"><svg viewBox="0 0 112 112" width="76" height="76" class="fl-char-svg" role="img" aria-label="${name}">
    <rect width="112" height="112" rx="22" fill="${accent}" opacity="0.14"/>
    <!-- Shoulders -->
    <path d="M20 112 C22 86 38 80 56 80 C74 80 90 86 92 112 Z" fill="${accent}"/>
    <!-- Head & Hair -->
    <circle cx="56" cy="50" r="28" fill="#f5d8b8" stroke="#15324a" stroke-width="2.5"/>
    <path d="M28 46 C28 24 44 18 56 18 C72 18 84 26 84 46 C76 36 66 32 54 32 C42 32 34 38 28 46 Z" fill="#233647"/>
    <!-- Eyes & Expression -->
    <circle cx="45" cy="50" r="3.4" fill="#15324a"/><circle cx="67" cy="50" r="3.4" fill="#15324a"/>
    <circle cx="40" cy="57" r="3.5" fill="#e89a7e" opacity="0.45"/><circle cx="72" cy="57" r="3.5" fill="#e89a7e" opacity="0.45"/>
    ${mouth}
  </svg></span>`);
}

/**
 * Clean, spacious Storyboard Stage SVG for Language Director Studio.
 */
export function renderStoryboardSVG(setting, beats = [], mood = "bright") {
  const bg = mood === "stormy" ? "#264661" : mood === "sunset" ? "#f4d3a1" : "#d8efe9";
  const fg = mood === "stormy" ? "#ffffff" : "#15324a";
  const count = beats.filter((b) => String(b || "").trim().length > 3).length;
  return raw(`<svg viewBox="0 0 680 236" width="680" height="236" class="fl-stage-svg" role="img" aria-label="Story director live stage">
    <rect width="680" height="236" rx="18" fill="${bg}" stroke="#15324a" stroke-width="2.5"/>
    <rect y="176" width="680" height="60" fill="#e8decb"/>
    <text x="26" y="34" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="${fg}">${setting} · ${count}/3 Beats Directed</text>
    ${[0, 1, 2]
      .map((i) => {
        const x = 26 + i * 214;
        const active = String(beats[i] || "").trim().length > 3;
        return `<g>
          <rect x="${x}" y="54" width="200" height="106" rx="14" fill="${active ? "#ffffff" : "#ffffffcc"}" stroke="${active ? "#0d7a74" : "#96a8ad"}" stroke-width="${active ? 2.8 : 2}"/>
          <circle cx="${x + 24}" cy="80" r="14" fill="${active ? "#0d7a74" : "#7c9199"}"/>
          <text x="${x + 24}" y="85" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="#ffffff">${i + 1}</text>
          <text x="${x + 48}" y="85" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="800" fill="#15324a">${i === 0 ? "Opening" : i === 1 ? "Turning Point" : "Resolution"}</text>
          <text x="${x + 16}" y="122" font-family="Inter, system-ui, sans-serif" font-size="12" fill="#2c3e4f">${active ? String(beats[i]).slice(0, 26) + (String(beats[i]).length > 26 ? "…" : "") : "Write this scene beat..."}</text>
        </g>`;
      })
      .join("")}
  </svg>`);
}

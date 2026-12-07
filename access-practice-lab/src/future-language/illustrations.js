// Future Language Lab — Purposeful Reactive SVG World, Simulation, Character, Storyboard & Council Engine
// Palette: Navy #17324d, Teal #0d7a74, Amber #e8a838, Terracotta #c95d3c, Warm Paper #f7f4ec, Sage #d4eee7.
// Zero purple, zero neon, explicit width/height/viewBox, accessible titles, reactive to Language-to-Action state.

import { raw } from "../util.js";

/**
 * Renders a Living Language World scene that visibly transforms based on triggered Language-to-Action IDs.
 */
export function renderWorldSVG(sceneId, triggeredIds = [], discoveredIds = []) {
  const has = (id) => triggeredIds.includes(id);
  const saw = (id) => discoveredIds.includes(id);

  if (sceneId === "garden") {
    const sunReady = has("sunlight");
    const rampReady = has("accessibility");
    return raw(`<svg viewBox="0 0 640 320" width="640" height="320" class="fl-stage-svg" role="img" aria-label="Future Neighborhood Community Garden scene">
      <rect width="640" height="320" rx="18" fill="#eef6f2"/>
      <!-- Sky & Sun -->
      <rect width="640" height="125" rx="18" fill="${sunReady ? "#dff2ee" : "#e8eff3"}"/>
      <circle cx="545" cy="58" r="${sunReady ? 34 : 26}" fill="#f2c15b" stroke="#17324d" stroke-width="3"/>
      ${sunReady ? `<g stroke="#e8a838" stroke-width="3" stroke-linecap="round"><line x1="545" y1="12" x2="545" y2="20"/><line x1="590" y1="58" x2="600" y2="58"/><line x1="490" y1="58" x2="500" y2="58"/><line x1="512" y1="92" x2="465" y2="145" stroke-dasharray="6 6"/></g>` : ""}
      <!-- Ground -->
      <rect y="125" width="640" height="195" fill="#d9eadc"/>
      <!-- Shaded North Wall (left) -->
      <rect x="28" y="88" width="150" height="110" rx="8" fill="#6b7f8e" stroke="#17324d" stroke-width="3"/>
      <rect x="44" y="106" width="28" height="32" rx="4" fill="#d4eee7"/><rect x="86" y="106" width="28" height="32" rx="4" fill="#d4eee7"/><rect x="128" y="106" width="28" height="32" rx="4" fill="#d4eee7"/>
      <polygon points="28,198 178,198 228,248 28,248" fill="#17324d" opacity="0.16"/>
      <text x="103" y="232" text-anchor="middle" font-size="13" font-weight="700" fill="#17324d">Shaded Wall (2 hrs sun)</text>
      <!-- Sunny South Clearing (right) -->
      <ellipse cx="445" cy="212" rx="145" ry="62" fill="${sunReady ? "#c4e7cf" : "#e7efe2"}" stroke="${sunReady ? "#0d7a74" : "#89a39b"}" stroke-width="3" stroke-dasharray="${sunReady ? "0" : "8 6"}"/>
      <text x="445" y="170" text-anchor="middle" font-size="13" font-weight="800" fill="#17324d">${sunReady ? "Sunny South Garden (ACTIVE)" : "Sunny South Clearing (7 hrs sun)"}</text>
      <!-- Garden Beds appear when student mentions sunlight/south -->
      ${
        sunReady
          ? `<g>
              <rect x="360" y="185" width="76" height="44" rx="6" fill="#8b5a3c" stroke="#17324d" stroke-width="2.5"/>
              <rect x="454" y="185" width="76" height="44" rx="6" fill="#8b5a3c" stroke="#17324d" stroke-width="2.5"/>
              <circle cx="382" cy="182" r="11" fill="#1f8a5b"/><circle cx="408" cy="180" r="13" fill="#2aa36b"/><circle cx="426" cy="184" r="9" fill="#f2c15b"/>
              <circle cx="476" cy="182" r="11" fill="#1f8a5b"/><circle cx="502" cy="180" r="13" fill="#2aa36b"/><circle cx="518" cy="184" r="9" fill="#c95d3c"/>
            </g>`
          : `<text x="445" y="218" text-anchor="middle" font-size="12" fill="#526575">Describe where to place the garden...</text>`
      }
      <!-- Accessible Ramp & Wide Path appear when student mentions ramp/path/wheelchair/access -->
      ${
        rampReady
          ? `<g>
              <path d="M 185 288 L 355 232 L 372 252 L 204 304 Z" fill="#f7f4ec" stroke="#17324d" stroke-width="3"/>
              <line x1="196" y1="296" x2="362" y2="242" stroke="#0d7a74" stroke-width="3" stroke-dasharray="7 5"/>
              <rect x="215" y="254" width="136" height="24" rx="12" fill="#0d7a74"/>
              <text x="283" y="270" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffffff">Wide Accessible Path</text>
            </g>`
          : `<g>
              <rect x="198" y="266" width="142" height="26" rx="8" fill="#fffdf8" stroke="#c95d3c" stroke-width="2" stroke-dasharray="5 4"/>
              <text x="269" y="283" text-anchor="middle" font-size="11.5" font-weight="700" fill="#9a3a1e">${saw("curb") ? "Steep curb blocks wheelchairs" : "Inspect path clue"}</text>
            </g>`
      }
      <!-- Status pill -->
      <rect x="18" y="16" width="232" height="32" rx="16" fill="#17324d"/>
      <text x="134" y="36" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">${sunReady && rampReady ? "World Updated: Sunny + Accessible" : sunReady ? "Garden Placed — Check Access!" : "Explore clues, then explain your plan"}</text>
    </svg>`);
  }

  if (sceneId === "ocean") {
    const sensorOn = has("sensor") || has("temperature");
    const coralSafe = has("shade") || has("protect") || has("current");
    return raw(`<svg viewBox="0 0 640 320" width="640" height="320" class="fl-stage-svg" role="img" aria-label="Ocean Discovery Station coral reef scene">
      <rect width="640" height="320" rx="18" fill="#0f3d56"/>
      <rect y="0" width="640" height="72" fill="#d4eee7"/>
      <path d="M0 72 Q80 58 160 72 T320 72 T480 72 T640 72 L640 90 L0 90 Z" fill="#1b7f8c"/>
      <!-- Research Boat -->
      <path d="M72 68 L178 68 L162 86 L86 86 Z" fill="#f2c15b" stroke="#17324d" stroke-width="2.5"/>
      <rect x="102" y="46" width="44" height="22" rx="4" fill="#fffdf8" stroke="#17324d" stroke-width="2.5"/>
      <!-- Reef Floor -->
      <path d="M0 265 Q160 245 320 268 T640 258 L640 320 L0 320 Z" fill="#e6cfa3"/>
      <!-- Coral Reef -->
      <g>
        <path d="M220 264 C210 225 235 205 245 230 C255 198 282 210 272 264 Z" fill="${coralSafe ? "#e57a5a" : "#cfd9de"}" stroke="#17324d" stroke-width="2"/>
        <path d="M295 268 C290 228 318 212 325 240 C338 205 362 222 348 268 Z" fill="${coralSafe ? "#f2c15b" : "#d8e0e4"}" stroke="#17324d" stroke-width="2"/>
        <path d="M378 266 C375 232 400 220 408 242 C418 215 442 228 432 266 Z" fill="${coralSafe ? "#2aa36b" : "#cfd9de"}" stroke="#17324d" stroke-width="2"/>
      </g>
      <!-- Temperature Sensor Buoy -->
      ${
        sensorOn
          ? `<g>
              <line x1="150" y1="86" x2="290" y2="210" stroke="#f2c15b" stroke-width="3" stroke-dasharray="6 4"/>
              <circle cx="290" cy="210" r="14" fill="#1fa6a2" stroke="#ffffff" stroke-width="3"/>
              <rect x="312" y="184" width="150" height="34" rx="8" fill="#fffdf8" stroke="#17324d" stroke-width="2"/>
              <text x="387" y="205" text-anchor="middle" font-size="12" font-weight="800" fill="#17324d">Sensor Active: 27.2°C</text>
            </g>`
          : `<text x="320" y="155" text-anchor="middle" font-size="13" font-weight="700" fill="#d4eee7">Explain how to monitor &amp; protect the reef...</text>`
      }
      <!-- Cool Current / Reef Shield -->
      ${
        coralSafe
          ? `<g stroke="#8be0d8" stroke-width="3" fill="none" stroke-linecap="round">
              <path d="M470 155 Q520 140 570 155"/><path d="M460 185 Q515 170 575 185"/>
              <rect x="445" y="110" width="170" height="28" rx="14" fill="#0d7a74"/>
              <text x="530" y="128" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffffff">Reef Protection Active</text>
            </g>`
          : ""
      }
      <rect x="18" y="14" width="248" height="30" rx="15" fill="#17324d"/>
      <text x="142" y="33" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">${sensorOn && coralSafe ? "Ocean Station: Reef Recovering" : sensorOn ? "Sensor Live — Add Protection Plan" : "Ocean Discovery Station"}</text>
    </svg>`);
  }

  // Default Sustainable City / Lunar / Classroom / Neighborhood world
  const activeCount = triggeredIds.length;
  const phaseColor = activeCount >= 2 ? "#0d7a74" : activeCount === 1 ? "#e8a838" : "#526575";
  return raw(`<svg viewBox="0 0 640 320" width="640" height="320" class="fl-stage-svg" role="img" aria-label="Interactive Living Language World scene">
    <rect width="640" height="320" rx="18" fill="#f7f4ec"/>
    <rect width="640" height="145" rx="18" fill="${activeCount >= 2 ? "#d4eee7" : "#e3eef2"}"/>
    <circle cx="555" cy="54" r="28" fill="#f2c15b" stroke="#17324d" stroke-width="3"/>
    <rect y="145" width="640" height="175" fill="#d9e7dc"/>
    <!-- Modular structures that activate as ideas are communicated -->
    <rect x="65" y="115" width="120" height="115" rx="10" fill="${activeCount >= 1 ? "#fffdf8" : "#e6ecee"}" stroke="#17324d" stroke-width="3"/>
    <rect x="240" y="95" width="150" height="135" rx="10" fill="${activeCount >= 2 ? "#fffdf8" : "#e6ecee"}" stroke="${phaseColor}" stroke-width="3.5"/>
    <rect x="440" y="125" width="130" height="105" rx="10" fill="${activeCount >= 2 ? "#e5f4ef" : "#e6ecee"}" stroke="#17324d" stroke-width="3"/>
    ${activeCount >= 1 ? `<circle cx="125" cy="165" r="22" fill="#0d7a74"/><path d="M115 165 l7 7 14 -15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` : `<text x="125" y="175" text-anchor="middle" font-size="12" font-weight="700" fill="#526575">Zone 1</text>`}
    ${activeCount >= 2 ? `<circle cx="315" cy="160" r="24" fill="#e8a838"/><path d="M304 160 l8 8 16 -16" fill="none" stroke="#17324d" stroke-width="4" stroke-linecap="round"/>` : `<text x="315" y="166" text-anchor="middle" font-size="12" font-weight="700" fill="#526575">Zone 2</text>`}
    <rect x="18" y="16" width="275" height="32" rx="16" fill="#17324d"/>
    <text x="155" y="36" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">${activeCount >= 2 ? "World Updated: All Systems Active" : activeCount === 1 ? "World Responded (1/2 Active)" : "Investigate clues &amp; explain to activate"}</text>
  </svg>`);
}

/**
 * Renders a live Simulation SVG directly driven by the mathematical/scientific model output.
 */
export function renderSimulationSVG(modelId, vars, output, triggeredIds = []) {
  if (modelId === "plant-growth") {
    const stemH = Math.max(24, output.heightCm * 5.2);
    const topY = 250 - stemH;
    const leafColor = output.health === "thriving" ? "#1f8a5b" : output.health === "growing" ? "#6da34d" : "#b89643";
    return raw(`<svg viewBox="0 0 640 300" width="640" height="300" class="fl-stage-svg" role="img" aria-label="Plant growth simulation model">
      <rect width="640" height="300" rx="18" fill="#f7f4ec"/>
      <!-- Sun intensity -->
      <circle cx="545" cy="64" r="${18 + Math.round((vars.sun ?? 50) * 0.25)}" fill="#f2c15b" opacity="${0.35 + ((vars.sun ?? 50) / 100) * 0.65}" stroke="#17324d" stroke-width="2.5"/>
      <text x="545" y="122" text-anchor="middle" font-size="12" font-weight="800" fill="#17324d">Sunlight: ${vars.sun ?? 50}%</text>
      <!-- Water droplets -->
      <text x="108" y="62" text-anchor="middle" font-size="12" font-weight="800" fill="#0d7a74">Water: ${vars.water ?? 50}%</text>
      <rect x="64" y="76" width="88" height="12" rx="6" fill="#dce9ea"/><rect x="64" y="76" width="${Math.round(((vars.water ?? 50) / 100) * 88)}" height="12" rx="6" fill="#1fa6a2"/>
      <!-- Pot & Soil -->
      <polygon points="265,250 375,250 360,290 280,290" fill="#c95d3c" stroke="#17324d" stroke-width="3"/>
      <rect x="255" y="238" width="130" height="14" rx="5" fill="#a8492d" stroke="#17324d" stroke-width="2.5"/>
      <!-- Stem & Leaves -->
      <line x1="320" y1="238" x2="320" y2="${topY}" stroke="${leafColor}" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="295" cy="${topY + 32}" rx="24" ry="12" transform="rotate(-22 295 ${topY + 32})" fill="${leafColor}" stroke="#17324d" stroke-width="2"/>
      <ellipse cx="345" cy="${topY + 20}" rx="24" ry="12" transform="rotate(22 345 ${topY + 20})" fill="${leafColor}" stroke="#17324d" stroke-width="2"/>
      ${output.health === "thriving" ? `<circle cx="320" cy="${topY - 8}" r="14" fill="#f2c15b" stroke="#17324d" stroke-width="2.5"/>` : ""}
      <!-- Height Ruler -->
      <line x1="418" y1="238" x2="418" y2="85" stroke="#17324d" stroke-width="2" stroke-dasharray="4 4"/>
      <rect x="430" y="${Math.max(70, topY - 14)}" width="110" height="28" rx="8" fill="#17324d"/>
      <text x="485" y="${Math.max(88, topY + 4)}" text-anchor="middle" font-size="13" font-weight="800" fill="#ffffff">${output.heightCm} cm</text>
      ${triggeredIds.length ? `<rect x="18" y="16" width="230" height="28" rx="14" fill="#0d7a74"/><text x="133" y="34" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">Explanation linked to model</text>` : ""}
    </svg>`);
  }

  if (modelId === "playground-shade") {
    const shadeW = Math.round(((vars.shade ?? 20) / 100) * 320);
    const barColor = output.safe ? "#0d7a74" : "#c95d3c";
    return raw(`<svg viewBox="0 0 640 300" width="640" height="300" class="fl-stage-svg" role="img" aria-label="Playground temperature and shade simulation">
      <rect width="640" height="300" rx="18" fill="#f7f4ec"/>
      <rect x="40" y="165" width="400" height="90" rx="12" fill="${(vars.reflect ?? 20) > 50 ? "#e2e6e1" : "#6c757d"}" stroke="#17324d" stroke-width="3"/>
      <!-- Shade Canopy -->
      <rect x="40" y="110" width="${Math.max(30, shadeW)}" height="22" rx="10" fill="#0d7a74" stroke="#17324d" stroke-width="2.5"/>
      <rect x="40" y="165" width="${Math.max(30, shadeW)}" height="90" rx="12" fill="#17324d" opacity="0.22"/>
      <text x="240" y="216" text-anchor="middle" font-size="14" font-weight="800" fill="#17324d">Shade: ${vars.shade ?? 20}% · Light Surface: ${vars.reflect ?? 20}%</text>
      <!-- Thermometer -->
      <rect x="515" y="45" width="44" height="190" rx="22" fill="#fff" stroke="#17324d" stroke-width="3"/>
      <rect x="525" y="${Math.max(58, 225 - (output.tempF - 60) * 2.8)}" width="24" height="${Math.min(165, Math.max(24, (output.tempF - 60) * 2.8))}" rx="12" fill="${barColor}"/>
      <text x="537" y="268" text-anchor="middle" font-size="18" font-weight="900" fill="${barColor}">${output.tempF}°F</text>
      <text x="537" y="286" text-anchor="middle" font-size="11.5" font-weight="700" fill="#17324d">${output.safe ? "Safe (≤ 88°F)" : "Too Hot"}</text>
    </svg>`);
  }

  // 6-8 Ecosystem or Urban Energy Data Visualization SVG
  const isEco = modelId === "ecosystem-balance";
  const m1Label = isEco ? "Oxygen" : "Emissions Cut";
  const m1Val = isEco ? output.oxygen : output.emissionsDrop;
  const m2Label = isEco ? "Fish Index" : "Reliability";
  const m2Val = isEco ? Math.min(100, Math.round(output.fishPop / 2.2)) : output.reliability;
  const ok = isEco ? output.stable : output.balanced;
  return raw(`<svg viewBox="0 0 640 300" width="640" height="300" class="fl-stage-svg" role="img" aria-label="Systems simulation data chart">
    <rect width="640" height="300" rx="18" fill="#17324d"/>
    <text x="32" y="40" font-size="15" font-weight="800" fill="#d4eee7">${isEco ? "Wetland Ecosystem Live Model" : "Urban Clean-Energy Grid Live Model"}</text>
    <rect x="32" y="72" width="260" height="175" rx="12" fill="#214466"/>
    <text x="54" y="102" font-size="13" font-weight="700" fill="#edf5f5">${m1Label}: ${m1Val}%</text>
    <rect x="54" y="114" width="216" height="22" rx="11" fill="#11283d"/><rect x="54" y="114" width="${Math.round((Math.min(100, m1Val) / 100) * 216)}" height="22" rx="11" fill="#1fa6a2"/>
    <text x="54" y="170" font-size="13" font-weight="700" fill="#edf5f5">${m2Label}: ${m2Val}%</text>
    <rect x="54" y="182" width="216" height="22" rx="11" fill="#11283d"/><rect x="54" y="182" width="${Math.round((Math.min(100, m2Val) / 100) * 216)}" height="22" rx="11" fill="#f2c15b"/>
    <rect x="324" y="72" width="284" height="175" rx="12" fill="#fffdf8"/>
    <circle cx="466" cy="140" r="38" fill="${ok ? "#0d7a74" : "#c95d3c"}"/>
    <text x="466" y="146" text-anchor="middle" font-size="16" font-weight="900" fill="#ffffff">${ok ? "STABLE" : "AT RISK"}</text>
    <text x="466" y="205" text-anchor="middle" font-size="13" font-weight="800" fill="#17324d">${isEco ? `Fish: ${output.fishPop} · O₂: ${output.oxygen}%` : `Cost: $${output.costM}M · Grid: ${output.reliability}%`}</text>
    <text x="466" y="226" text-anchor="middle" font-size="11.5" fill="#526575">${triggeredIds.length ? "Your explanation maps to live model data" : "Adjust sliders, then explain cause &amp; trade-offs"}</text>
  </svg>`);
}

/**
 * Character Portrait SVG with responsive facial expressions driven by dialogue & feedback state.
 */
export function renderCharacterSVG(name, mood = "curious", accent = "#0d7a74") {
  const mouth =
    mood === "celebrating"
      ? `<path d="M40 66 Q56 80 72 66" fill="none" stroke="#17324d" stroke-width="3.5" stroke-linecap="round"/>`
      : mood === "clarifying"
        ? `<path d="M44 70 Q56 64 68 70" fill="none" stroke="#17324d" stroke-width="3.5" stroke-linecap="round"/>`
        : mood === "encouraging"
          ? `<path d="M43 66 Q56 75 69 66" fill="none" stroke="#17324d" stroke-width="3.5" stroke-linecap="round"/>`
          : `<line x1="45" y1="68" x2="67" y2="68" stroke="#17324d" stroke-width="3.5" stroke-linecap="round"/>`;
  return raw(`<svg viewBox="0 0 112 112" width="84" height="84" class="fl-char-svg" role="img" aria-label="${name} (${mood})">
    <rect width="112" height="112" rx="22" fill="${accent}" opacity="0.16"/>
    <circle cx="56" cy="54" r="34" fill="#f7e2c6" stroke="#17324d" stroke-width="3"/>
    <path d="M26 44 Q56 14 86 44" fill="#17324d"/>
    <circle cx="44" cy="52" r="4" fill="#17324d"/><circle cx="68" cy="52" r="4" fill="#17324d"/>
    ${mouth}
    <rect x="20" y="92" width="72" height="16" rx="8" fill="${accent}"/>
    <text x="56" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="#ffffff">${mood.toUpperCase()}</text>
  </svg>`);
}

/**
 * Live Storyboard Stage SVG for Language Director Studio — reacts to setting, mood, and story beats.
 */
export function renderStoryboardSVG(setting, beats = [], mood = "bright") {
  const bg = mood === "stormy" ? "#2c4964" : mood === "sunset" ? "#f4d3a1" : "#d4eee7";
  const count = beats.filter((b) => String(b || "").trim().length > 3).length;
  return raw(`<svg viewBox="0 0 640 240" width="640" height="240" class="fl-stage-svg" role="img" aria-label="Story director live stage">
    <rect width="640" height="240" rx="16" fill="${bg}" stroke="#17324d" stroke-width="3"/>
    <rect y="168" width="640" height="72" fill="#e6dcc6"/>
    <text x="24" y="34" font-size="13" font-weight="800" fill="${mood === "stormy" ? "#fff" : "#17324d"}">STAGE: ${setting} · ${count}/3 Beats Directed</text>
    ${[0, 1, 2]
      .map((i) => {
        const x = 36 + i * 198;
        const active = String(beats[i] || "").trim().length > 3;
        return `<g>
          <rect x="${x}" y="58" width="174" height="94" rx="12" fill="${active ? "#fffdf8" : "#ffffff88"}" stroke="${active ? "#0d7a74" : "#899a9e"}" stroke-width="${active ? 3 : 2}"/>
          <circle cx="${x + 24}" cy="82" r="13" fill="${active ? "#0d7a74" : "#899a9e"}"/>
          <text x="${x + 24}" y="86" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${i + 1}</text>
          <text x="${x + 48}" y="86" font-size="12" font-weight="800" fill="#17324d">${i === 0 ? "Opening" : i === 1 ? "Turning Point" : "Resolution"}</text>
          <text x="${x + 14}" y="118" font-size="11" fill="#24323f">${active ? String(beats[i]).slice(0, 22) + (String(beats[i]).length > 22 ? "…" : "") : "Write this beat..."}</text>
        </g>`;
      })
      .join("")}
  </svg>`);
}

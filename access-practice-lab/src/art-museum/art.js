// Original artworks for the Art Museum Tour, drawn in code (viewBox 0 0 400 300). Each is new art made for this
// tour in the manner of an art movement; none copies an existing artwork, museum image or museum text.
// Pseudo-random marks use a fixed seed so a piece looks the same on every visit and every device.

const rng = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const dots = (seed, n, box, colors, r = [2, 4]) => {
  const rand = rng(seed);
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = box[0] + rand() * box[2];
    const y = box[1] + rand() * box[3];
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r[0] + rand() * (r[1] - r[0])).toFixed(1)}" fill="${colors[Math.floor(rand() * colors.length)]}"/>`;
  }
  return out;
};
const dabs = (seed, n, box, colors) => {
  const rand = rng(seed);
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = box[0] + rand() * box[2];
    const y = box[1] + rand() * box[3];
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(4 + rand() * 6).toFixed(1)}" ry="${(2 + rand() * 2).toFixed(1)}" transform="rotate(${Math.round(rand() * 60 - 30)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${colors[Math.floor(rand() * colors.length)]}"/>`;
  }
  return out;
};
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

export const ART = {
  // ── K ──
  "k-collage":
    () => `<rect width="400" height="300" fill="#f6e7c8"/><rect x="20" y="20" width="170" height="260" fill="#1d5fa8"/><rect x="210" y="20" width="170" height="125" fill="#f2b632"/><rect x="210" y="155" width="170" height="125" fill="#d8452f"/>
    <path d="M70 250 C40 190 60 120 105 70 C120 130 150 180 120 250 Z" fill="#3c9a4e"/><path d="M95 250 C95 180 100 120 105 75" stroke="#f6e7c8" stroke-width="4" fill="none"/>
    <circle cx="295" cy="82" r="38" fill="#fff6e0"/><path d="M295 44 L303 70 L330 70 L308 86 L316 112 L295 96 L274 112 L282 86 L260 70 L287 70 Z" fill="#d8452f"/>
    <path d="M235 260 Q260 170 290 220 Q320 170 355 260 Z" fill="#1d5fa8"/><circle cx="160" cy="58" r="14" fill="#f2b632"/><circle cx="45" cy="45" r="10" fill="#d8452f"/>`,
  "k-farm":
    () => `<rect width="400" height="300" fill="#bfe3f2"/><circle cx="330" cy="60" r="30" fill="#f7c948"/>${range(8, (i) => `<line x1="330" y1="60" x2="${330 + 50 * Math.cos(i * 0.785)}" y2="${60 + 50 * Math.sin(i * 0.785)}" stroke="#f7c948" stroke-width="4"/>`)}
    <path d="M0 170 Q100 120 200 165 T400 150 V300 H0Z" fill="#7cbf5a"/><path d="M0 220 Q120 190 260 220 T400 215 V300 H0Z" fill="#4f9a3f"/>
    <rect x="70" y="130" width="90" height="70" fill="#c2382c"/><path d="M62 132 L115 92 L168 132 Z" fill="#7a2018"/><rect x="100" y="160" width="30" height="40" fill="#fff"/><path d="M100 160 L130 200 M130 160 L100 200" stroke="#c2382c" stroke-width="4"/>
    <ellipse cx="270" cy="200" rx="36" ry="20" fill="#fff"/><circle cx="252" cy="196" r="6" fill="#222"/><circle cx="282" cy="205" r="7" fill="#222"/><circle cx="305" cy="190" r="12" fill="#fff"/><rect x="245" y="215" width="6" height="18" fill="#fff"/><rect x="285" y="215" width="6" height="18" fill="#fff"/>
    ${range(10, (i) => `<circle cx="${25 + i * 38}" cy="262" r="7" fill="${["#e85d75", "#f7c948", "#fff"][i % 3]}"/><line x1="${25 + i * 38}" y1="269" x2="${25 + i * 38}" y2="290" stroke="#2d6a2d" stroke-width="3"/>`)}`,
  "k-cave":
    () => `<rect width="400" height="300" fill="#d9b98a"/>${dots(11, 60, [0, 0, 400, 300], ["#c9a777", "#e3c69b"], [6, 18])}
    <g fill="#8a3b1e"><path d="M60 150 Q80 110 140 115 Q175 100 190 120 L182 128 Q170 125 160 140 L165 185 L156 185 L148 150 L100 152 L92 188 L83 188 L85 150 Q65 160 60 150Z"/><path d="M185 118 L198 102 L194 124Z"/>
    <path d="M240 200 Q255 170 300 172 L320 160 L326 150 L330 165 L322 178 L320 215 L313 215 L308 190 L262 192 L256 220 L249 220 Z"/><path d="M322 152 L312 128 M326 150 L336 124" stroke="#8a3b1e" stroke-width="3"/></g>
    <g fill="#5a2a14" opacity=".8"><path d="M300 40 l6 30 l8 -30 l4 32 l8 -28 l0 34 q-2 26 -20 26 q-16 0 -18 -24 z"/><path d="M40 230 l6 26 l7 -26 l4 28 l7 -24 l0 30 q-2 22 -18 22 q-14 0 -15 -20 z"/></g>`,
  "k-mosaic": () => {
    const rand = rng(23);
    let tiles = "";
    for (let y = 0; y < 300; y += 20)
      for (let x = 0; x < 400; x += 20) {
        const dx = (x + 10 - 200) / 90,
          dy = (y + 10 - 150) / 60;
        const shell = dx * dx + dy * dy < 1;
        const head = (x + 10 - 305) ** 2 + (y + 10 - 140) ** 2 < 26 ** 2;
        const leg = [
          [130, 210],
          [270, 210],
          [130, 90],
          [270, 90],
        ].some(([lx, ly]) => Math.abs(x + 10 - lx) < 22 && Math.abs(y + 10 - ly) < 14);
        const c = shell
          ? (x / 20 + y / 20) % 3 === 0
            ? "#2e6b34"
            : "#4f9a3f"
          : head || leg
            ? "#8cc46b"
            : ["#1d5fa8", "#2c74c0", "#3f88d1"][Math.floor(rand() * 3)];
        tiles += `<rect x="${x + 1}" y="${y + 1}" width="18" height="18" rx="2" fill="${c}"/>`;
      }
    return `<rect width="400" height="300" fill="#e9e2d3"/>${tiles}<circle cx="314" cy="134" r="4" fill="#111"/>`;
  },
  // ── Grade 1 ──
  "g1-garden":
    () => `<rect width="400" height="300" fill="#cfe6f3"/>${dabs(5, 140, [0, 0, 400, 120], ["#e6f2fa", "#b5d6ec", "#f4ead2"])}${dabs(7, 220, [0, 110, 400, 110], ["#5e9e4f", "#7db863", "#3f7f3a", "#a9cf7a"])}
    <ellipse cx="200" cy="245" rx="170" ry="38" fill="#7fb4d6"/>${dabs(9, 80, [40, 215, 320, 60], ["#a8cfe8", "#5d97c4", "#cfe6f3"])}
    ${dots(13, 90, [0, 130, 400, 90], ["#e8506b", "#f2a541", "#f7e36b", "#f28cb1", "#fff"], [3, 6])}${dots(17, 18, [70, 228, 260, 30], ["#f5b8c8", "#fff"], [4, 7])}`,
  "g1-winter":
    () => `<rect width="400" height="300" fill="#2a4a7a"/>${dots(31, 70, [0, 0, 400, 180], ["#ffffff", "#dfe9f7"], [1.5, 3])}<circle cx="70" cy="55" r="22" fill="#f4f1de"/>
    <path d="M0 170 Q200 140 400 175 V300 H0Z" fill="#f4f7fb"/>
    ${[
      [60, 120, "#c2382c"],
      [150, 130, "#e2a03f"],
      [250, 118, "#3c7a5a"],
      [330, 132, "#d9822b"],
    ]
      .map(
        ([x, y, c]) =>
          `<rect x="${x}" y="${y}" width="50" height="40" fill="${c}"/><path d="M${x - 6} ${y} L${x + 25} ${y - 26} L${x + 56} ${y} Z" fill="#fff"/><rect x="${x + 18}" y="${y + 18}" width="14" height="22" fill="#4a2b14"/><rect x="${x + 36}" y="${y - 22}" width="8" height="16" fill="#555"/><circle cx="${x + 42}" cy="${y - 32}" r="6" fill="#ccd"/><circle cx="${x + 48}" cy="${y - 44}" r="8" fill="#dde"/>`,
      )
      .join("")}
    <ellipse cx="200" cy="240" rx="120" ry="28" fill="#a9d4ef"/>${[
      [150, "#c2382c"],
      [205, "#1d5fa8"],
      [255, "#e2a03f"],
    ]
      .map(
        ([x, c]) =>
          `<circle cx="${x}" cy="210" r="7" fill="#f2c9a0"/><rect x="${x - 7}" y="217" width="14" height="20" rx="4" fill="${c}"/><line x1="${x - 4}" y1="237" x2="${x - 10}" y2="248" stroke="#222" stroke-width="3"/><line x1="${x + 4}" y1="237" x2="${x + 10}" y2="248" stroke="#222" stroke-width="3"/>`,
      )
      .join("")}`,
  "g1-quilt": () => {
    const colors = [
      ["#c2382c", "#f4e3c1"],
      ["#1d5fa8", "#f7d774"],
      ["#3c7a5a", "#f4e3c1"],
      ["#d9822b", "#f7d774"],
    ];
    let blocks = "";
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++) {
        const [a, b] = colors[(r + c) % 4];
        const x = 20 + c * 92,
          y = 20 + r * 88;
        blocks += `<rect x="${x}" y="${y}" width="88" height="84" fill="${b}"/><path d="M${x} ${y} L${x + 44} ${y + 42} L${x} ${y + 84}Z M${x + 88} ${y} L${x + 44} ${y + 42} L${x + 88} ${y + 84}Z" fill="${a}"/><rect x="${x + 30}" y="${y + 28}" width="28" height="28" transform="rotate(45 ${x + 44} ${y + 42})" fill="${colors[(r + c + 1) % 4][0]}"/><rect x="${x + 3}" y="${y + 3}" width="82" height="78" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      }
    return `<rect width="400" height="300" fill="#6b3f22"/>${blocks}`;
  },
  "g1-dots":
    () => `<rect width="400" height="300" fill="#fdf6e3"/>${dots(41, 520, [0, 0, 400, 150], ["#8ec5e8", "#b9dcf0", "#f7e7a8"], [2, 3.5])}${dots(43, 520, [0, 150, 400, 150], ["#2c74c0", "#1d5fa8", "#5d97c4", "#8ec5e8"], [2, 3.5])}
    ${dots(47, 70, [295, 35, 50, 50], ["#f2a541", "#f7c948", "#e8506b"], [2, 4])}
    <g>${dots(53, 120, [150, 60, 80, 110], ["#ffffff", "#f4ead2"], [2, 3.5])}${dots(59, 70, [120, 175, 150, 25], ["#c2382c", "#8a2a1e"], [2, 4])}</g>`,
  // ── Grades 2–3 ──
  "g23-wave":
    () => `<rect width="400" height="300" fill="#f1e4c3"/><rect x="8" y="8" width="384" height="284" fill="none" stroke="#2b3a55" stroke-width="4"/>
    <path d="M250 210 L300 150 L350 210Z" fill="#7f9bb8"/><path d="M284 170 L300 150 L316 170 L308 166 L300 172 L292 166Z" fill="#fff"/>
    <path d="M20 280 C20 170 90 80 180 80 C240 80 260 130 230 160 C215 135 185 130 170 155 C150 190 200 230 260 250 L380 250 V285 H20Z" fill="#1f4e86"/>
    <path d="M40 270 C50 190 100 125 170 115 C130 150 120 210 160 250Z" fill="#3a74b4"/>
    ${range(9, (i) => `<path d="M${168 + i * 7} ${84 + Math.abs(4 - i) * 3} q6 -14 10 0" fill="none" stroke="#fff" stroke-width="3"/>`)}
    ${range(7, (i) => `<circle cx="${190 + i * 26}" cy="${235 - (i % 2) * 10}" r="3" fill="#fff"/>`)}<path d="M90 250 Q140 235 190 250 L180 262 Q140 252 100 262Z" fill="#c9a777"/>`,
  "g23-cubist": () => `<rect width="400" height="300" fill="#cbbf9f"/>
    <polygon points="20,300 20,110 90,70 120,300" fill="#7d6a52"/><polygon points="90,70 170,40 200,300 120,300" fill="#a8977a"/><polygon points="150,120 260,60 280,300 170,300" fill="#5c5446" opacity=".9"/>
    <polygon points="250,90 340,30 380,300 270,300" fill="#8f826b"/><polygon points="100,150 230,130 210,230 80,250" fill="#d9cfb4" opacity=".7"/><polygon points="230,170 360,140 350,260 240,280" fill="#b8a684" opacity=".75"/>
    ${range(10, (i) => `<rect x="${40 + (i % 5) * 70}" y="${120 + Math.floor(i / 5) * 70}" width="16" height="22" fill="#3b352d" transform="skewY(${i % 2 ? 8 : -6})"/>`)}
    <line x1="0" y1="200" x2="400" y2="150" stroke="#3b352d" stroke-width="2"/><line x1="160" y1="0" x2="230" y2="300" stroke="#3b352d" stroke-width="2"/><circle cx="320" cy="60" r="22" fill="#e2c46b" opacity=".8"/>`,
  "g23-harvest":
    () => `<rect width="400" height="300" fill="#f4d28c"/><circle cx="200" cy="70" r="46" fill="#f08a24" stroke="#5a2a14" stroke-width="4"/>
    <path d="M0 150 Q200 120 400 150 V300 H0Z" fill="#7a9a3a" stroke="#3b4a18" stroke-width="4"/>
    ${range(12, (i) => `<g stroke="#3b4a18" stroke-width="3"><line x1="${20 + i * 33}" y1="290" x2="${20 + i * 33}" y2="170" /><path d="M${20 + i * 33} 220 q-16 -10 -20 -26 M${20 + i * 33} 200 q16 -10 20 -26" fill="none"/></g><ellipse cx="${26 + i * 33}" cy="205" rx="5" ry="12" fill="#f2c230" stroke="#5a2a14" stroke-width="2"/>`)}
    ${[
      [110, "#c2382c"],
      [210, "#1d5fa8"],
      [300, "#3c7a5a"],
    ]
      .map(
        ([x, c]) =>
          `<g stroke="#2b1a0e" stroke-width="4"><circle cx="${x}" cy="170" r="16" fill="#9b6b43"/><path d="M${x - 24} 168 Q${x} 140 ${x + 24} 168Z" fill="#e8c36a"/><path d="M${x - 20} 190 L${x + 20} 190 L${x + 26} 260 L${x - 26} 260Z" fill="${c}"/><ellipse cx="${x + 34}" cy="245" rx="20" ry="12" fill="#a8743a"/></g>`,
      )
      .join("")}`,
  "g23-castle":
    () => `<rect width="400" height="300" fill="#f5ecd6"/><rect x="10" y="10" width="380" height="280" fill="none" stroke="#c99a2e" stroke-width="10"/><rect x="22" y="22" width="356" height="256" fill="none" stroke="#7a2018" stroke-width="2"/>
    <rect x="36" y="36" width="60" height="60" fill="#1d4f8a"/><text x="66" y="84" text-anchor="middle" font-family="Georgia,serif" font-size="52" fill="#c99a2e">A</text>
    <path d="M60 260 L340 260 L340 250 L60 250Z" fill="#6b8a3a"/>
    <rect x="150" y="120" width="110" height="130" fill="#b9b0a0" stroke="#5c5446" stroke-width="2"/>${range(5, (i) => `<rect x="${150 + i * 24}" y="108" width="14" height="14" fill="#b9b0a0" stroke="#5c5446" stroke-width="2"/>`)}
    <rect x="270" y="170" width="50" height="80" fill="#cfc6b4" stroke="#5c5446" stroke-width="2" stroke-dasharray="6 3"/><rect x="190" y="200" width="30" height="50" rx="15" fill="#4a2b14"/>
    <g stroke="#6b4a2a" stroke-width="3"><line x1="300" y1="250" x2="330" y2="150"/><line x1="316" y1="250" x2="346" y2="150"/>${range(6, (i) => `<line x1="${303 + i * 5}" y1="${240 - i * 16}" x2="${319 + i * 5}" y2="${240 - i * 16}"/>`)}</g>
    ${[
      [110, "#7a2018"],
      [335, "#1d4f8a"],
      [130, "#3c7a5a"],
    ]
      .map(
        ([x, c], i) =>
          `<circle cx="${x}" cy="${i === 1 ? 170 : 215}" r="7" fill="#f2c9a0"/><rect x="${x - 7}" y="${i === 1 ? 177 : 222}" width="14" height="24" fill="${c}"/>`,
      )
      .join("")}<rect x="96" y="240" width="22" height="12" fill="#b9b0a0" stroke="#5c5446"/>`,
  // ── Grades 3–5 ──
  "g35-harbor":
    () => `<rect width="400" height="300" fill="#f6b26b"/>${dabs(61, 160, [0, 0, 400, 150], ["#f6b26b", "#f9cb8f", "#e9855a", "#d9607a", "#ffd9a0"])}<circle cx="260" cy="120" r="24" fill="#ffe7a8"/>
    <rect y="150" width="400" height="150" fill="#3f5f8a"/>${dabs(67, 220, [0, 150, 400, 150], ["#3f5f8a", "#5878a3", "#2c4466", "#e9855a", "#f6b26b"])}${dabs(71, 40, [240, 152, 40, 140], ["#ffe7a8", "#f9cb8f"])}
    ${[
      [70, 175],
      [150, 190],
      [330, 180],
    ]
      .map(
        ([x, y]) =>
          `<path d="M${x - 26} ${y} L${x + 26} ${y} L${x + 18} ${y + 12} L${x - 18} ${y + 12}Z" fill="#1e2a3a"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 50}" stroke="#1e2a3a" stroke-width="3"/><path d="M${x + 2} ${y - 46} L${x + 24} ${y - 6} L${x + 2} ${y - 6}Z" fill="#1e2a3a" opacity=".85"/>`,
      )
      .join("")}`,
  "g35-train":
    () => `<rect width="400" height="300" fill="#2b2d42"/>${range(9, (i) => `<polygon points="${-40 + i * 50},300 ${40 + i * 50},300 ${180 + i * 40},0 ${140 + i * 40},0" fill="${["#3a3d5c", "#3f4a5c"][i % 2]}"/>`)}
    ${range(4, (i) => `<g opacity="${0.25 + i * 0.25}" transform="translate(${-90 + i * 30} 0)"><path d="M90 180 L250 140 L300 140 L300 200 L90 220Z" fill="#c2382c"/><rect x="250" y="110" width="30" height="34" fill="#c2382c"/><circle cx="130" cy="222" r="14" fill="#111"/><circle cx="200" cy="212" r="14" fill="#111"/><circle cx="270" cy="204" r="14" fill="#111"/></g>`)}
    ${range(12, (i) => `<line x1="0" y1="${150 + i * 9}" x2="${110 + i * 8}" y2="${180 + i * 3}" stroke="#f2c230" stroke-width="${i % 3 ? 2 : 4}"/>`)}<path d="M280 110 Q320 60 380 70 Q340 90 300 120Z" fill="#d9d9e6" opacity=".7"/><line x1="0" y1="260" x2="400" y2="225" stroke="#9aa0b8" stroke-width="5"/>`,
  "g35-egypt":
    () => `<rect width="400" height="300" fill="#e8d3a2"/><rect y="0" width="400" height="12" fill="#1d5fa8"/><rect y="146" width="400" height="8" fill="#1d5fa8"/><rect y="288" width="400" height="12" fill="#1d5fa8"/>${range(20, (i) => `<rect x="${i * 20 + 4}" y="2" width="10" height="8" fill="#c99a2e"/>`)}
    <path d="M30 130 Q200 145 370 130 L350 110 L50 110Z" fill="#b5651d" stroke="#5a2a14" stroke-width="2"/><line x1="200" y1="110" x2="200" y2="40" stroke="#5a2a14" stroke-width="3"/><rect x="170" y="44" width="60" height="50" fill="#f4ead2" stroke="#5a2a14" stroke-width="2"/>
    ${[90, 270, 320].map((x) => `<circle cx="${x}" cy="88" r="9" fill="#8a4b2a"/><rect x="${x - 8}" y="97" width="16" height="14" fill="#f4ead2"/><path d="M${x - 3} 82 l-8 -4 l0 10z" fill="#111"/>`).join("")}
    <path d="M0 240 Q100 230 200 240 T400 240 V288 H0Z" fill="#5aa0c8"/>${range(8, (i) => `<path d="M${10 + i * 50} 262 q12 -10 24 0 q12 10 24 0" fill="none" stroke="#1d5fa8" stroke-width="3"/>`)}
    ${[
      [70, "#3c7a5a"],
      [140, "#c2382c"],
      [210, "#3c7a5a"],
    ]
      .map(
        ([x, c]) =>
          `<circle cx="${x}" cy="180" r="11" fill="#8a4b2a"/><path d="M${x - 11} 174 L${x + 4} 168 L${x + 11} 178 L${x - 11} 190Z" fill="#111"/><path d="M${x - 10} 191 L${x + 10} 191 L${x + 8} 232 L${x - 8} 232Z" fill="#f4ead2" stroke="#5a2a14"/><rect x="${x - 14}" y="193" width="28" height="7" fill="${c}"/><line x1="${x + 10}" y1="196" x2="${x + 28}" y2="205" stroke="#8a4b2a" stroke-width="5"/>`,
      )
      .join("")}
    <g stroke="#3c7a5a" stroke-width="3">${range(6, (i) => `<line x1="${280 + i * 18}" y1="236" x2="${276 + i * 18}" y2="170"/><path d="M${276 + i * 18} 170 l-8 -10 M${276 + i * 18} 170 l8 -10" fill="none"/>`)}</g>
    ${range(5, (i) => `<g fill="#5a2a14" transform="translate(${290 + i * 0} ${20 + i * 22})"><circle cx="${i % 2 ? 0 : 60}" cy="8" r="5"/><rect x="${i % 2 ? 20 : 80}" y="2" width="12" height="12"/></g>`)}`,
  "g35-deco":
    () => `<rect width="400" height="300" fill="#111a2e"/>${range(13, (i) => `<polygon points="200,300 ${-80 + i * 46},0 ${-56 + i * 46},0" fill="${i % 2 ? "#1c2a48" : "#24365c"}"/>`)}<circle cx="200" cy="300" r="120" fill="#c99a2e" opacity=".25"/>
    <g fill="#e9d8a6" stroke="#c99a2e" stroke-width="2"><rect x="170" y="70" width="60" height="230"/><rect x="150" y="130" width="100" height="170"/><rect x="125" y="190" width="150" height="110"/><polygon points="185,70 200,20 215,70"/></g>
    ${range(6, (i) => `<line x1="${160 + i * 16}" y1="140" x2="${160 + i * 16}" y2="300" stroke="#111a2e" stroke-width="3"/>`)}${range(4, (i) => `<rect x="${182 + (i % 2) * 24}" y="${90 + Math.floor(i / 2) * 20}" width="12" height="10" fill="#f7c948"/>`)}
    <rect x="0" y="282" width="400" height="18" fill="#c99a2e"/>${range(10, (i) => `<polygon points="${i * 40},300 ${i * 40 + 20},284 ${i * 40 + 40},300" fill="#111a2e"/>`)}`,
  // ── Grades 6–8 ──
  "g68-grid":
    () => `<rect width="400" height="300" fill="#f3f7fb"/><rect x="0" y="0" width="150" height="120" fill="#d32f2f"/><rect x="310" y="210" width="90" height="90" fill="#1d4f9e"/><rect x="0" y="245" width="70" height="55" fill="#f2c230"/><rect x="230" y="0" width="80" height="60" fill="#f2c230"/>
    <g fill="#111"><rect x="150" y="0" width="10" height="300"/><rect x="300" y="0" width="10" height="300"/><rect x="0" y="120" width="400" height="10"/><rect x="0" y="235" width="160" height="10"/><rect x="300" y="200" width="100" height="10"/><rect x="60" y="235" width="10" height="65"/><rect x="230" y="0" width="8" height="120"/><rect x="230" y="60" width="70" height="8"/></g>`,
  "g68-swirl":
    () => `<rect width="400" height="300" fill="#e2552a"/>${range(9, (i) => `<path d="M-20 ${20 + i * 18} C 80 ${-10 + i * 18}, 160 ${60 + i * 18}, 260 ${20 + i * 18} S 420 ${-10 + i * 18}, 440 ${30 + i * 18}" fill="none" stroke="${["#f2a541", "#c2382c", "#f7d774", "#8a2a1e"][i % 4]}" stroke-width="9" stroke-linecap="round"/>`)}
    <path d="M0 190 Q90 150 170 185 T400 170 V300 H0Z" fill="#2c5a3a"/>${range(6, (i) => `<path d="M0 ${205 + i * 16} Q100 ${175 + i * 16} 200 ${205 + i * 16} T400 ${195 + i * 16}" fill="none" stroke="${i % 2 ? "#1f3f2a" : "#4f7f3a"}" stroke-width="6"/>`)}
    <path d="M250 175 L285 150 L320 175 L320 215 L250 215Z" fill="#1f3b5c"/><rect x="278" y="190" width="14" height="25" fill="#f7d774"/><rect x="258" y="182" width="12" height="12" fill="#f7d774"/><path d="M80 300 C120 250 180 240 250 215" fill="none" stroke="#e9c46a" stroke-width="10"/>`,
  "g68-mural":
    () => `<rect width="400" height="300" fill="#e7c9a0"/><path d="M0 0 H400 V90 Q200 120 0 90Z" fill="#c4622d"/><circle cx="60" cy="45" r="28" fill="#f2c230"/>
    <rect x="200" y="70" width="170" height="130" fill="#d9b07a" stroke="#4a2b14" stroke-width="4"/><path d="M190 72 L285 22 L380 72Z" fill="#8a3b1e" stroke="#4a2b14" stroke-width="4"/>${range(4, (i) => `<rect x="${215 + i * 40}" y="100" width="24" height="30" fill="#5a8aa8" stroke="#4a2b14" stroke-width="3"/>`)}<rect x="270" y="150" width="30" height="50" fill="#4a2b14"/>
    <path d="M0 220 H400 V300 H0Z" fill="#8a5a2a"/>
    ${[
      [60, 200, "#3c7a5a"],
      [130, 195, "#1d4f8a"],
      [210, 215, "#c2382c"],
      [330, 220, "#f2a541"],
    ]
      .map(
        ([x, y, c], i) =>
          `<g stroke="#2b1a0e" stroke-width="4"><circle cx="${x}" cy="${y - 50}" r="20" fill="#7a4b2a"/><path d="M${x - 30} ${y + 40} Q${x - 34} ${y - 26} ${x} ${y - 28} Q${x + 34} ${y - 26} ${x + 30} ${y + 40}Z" fill="${c}"/>${i === 1 ? `<rect x="${x + 20}" y="${y - 30}" width="50" height="22" fill="#b07a46"/>` : i === 2 ? `<path d="M${x - 40} ${y - 10} L${x + 40} ${y - 30}" />` : ""}</g>`,
      )
      .join(
        "",
      )}${range(5, (i) => `<rect x="${20 + i * 30}" y="262" width="26" height="14" fill="#b5651d" stroke="#4a2b14" stroke-width="2"/>`)}`,
  "g68-surreal":
    () => `<rect width="400" height="300" fill="#a9c7e0"/><rect y="0" width="400" height="190" fill="url(#am-sky)"/><defs><linearGradient id="am-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f86b8"/><stop offset="1" stop-color="#f1d9b0"/></linearGradient></defs>
    <path d="M0 190 H400 V300 H0Z" fill="#d9b77e"/><path d="M0 190 H400" stroke="#b8925a" stroke-width="2"/>
    <g fill="#f4ead2" stroke="#8a6a3a" stroke-width="2">${range(7, (i) => `<rect x="${70 + i * 22}" y="${170 - i * 18}" width="30" height="12"/>`)}</g><path d="M70 230 L230 230" stroke="#b8925a" stroke-width="2" opacity=".5"/><polygon points="70,182 230,82 260,95 100,195" fill="#000" opacity=".08"/>
    <rect x="300" y="120" width="44" height="80" fill="#2a4a7a" stroke="#1a2a4a" stroke-width="3"/><rect x="306" y="126" width="32" height="68" fill="#f1d9b0"/><circle cx="332" cy="162" r="3" fill="#c99a2e"/><polygon points="300,200 344,200 400,240 356,240" fill="#000" opacity=".15"/>
    <g transform="translate(250 40)"><ellipse cx="0" cy="0" rx="34" ry="14" fill="#f2a541"/><polygon points="30,0 50,-14 50,14" fill="#f2a541"/><circle cx="-20" cy="-3" r="3" fill="#111"/>${range(4, (i) => `<path d="M${-8 + i * 8} -10 q4 10 0 20" fill="none" stroke="#c2382c" stroke-width="2"/>`)}</g>
    <ellipse cx="250" cy="250" rx="30" ry="6" fill="#000" opacity=".12"/>`,
};

/** Full SVG for one artwork id. `label` is the spoken description (role="img"); without it the art is decorative. */
export function artSVG(id, { label = "" } = {}) {
  const draw = ART[id];
  if (!draw) return "";
  const a11y = label ? ` role="img" aria-label="${label.replace(/[<&"]/g, "")}"` : ` aria-hidden="true"`;
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" class="am-art-svg"${a11y} focusable="false">${draw()}</svg>`;
}

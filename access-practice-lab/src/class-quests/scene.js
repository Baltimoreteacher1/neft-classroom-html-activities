// The class harbor, drawn once as SVG. Parts not earned yet are there as a chalk sketch, so a class can see what it is
// building; a milestone gives a part its color. The boat's place on the dotted route is the quest's progress.
// The picture is decoration: the numbers and the sentence beside it say the same thing in words.
const at = (x, y, s = 1) => `transform="translate(${x} ${y}) scale(${s})"`;

const house = (x, w, h, wall, roof, shade) =>
  `<g ${at(x, 232 - h)}><path d="M0 0h${w}v${h}H0z" fill="${wall}"/><path d="M${w * 0.62} 0H${w}v${h}H${w * 0.62}z" fill="${shade}"/><path d="M-6 2 ${w / 2} -24 ${w + 6} 2z" fill="${roof}"/><path d="M${w * 0.18} 12h12v14H${w * 0.18}zM${w * 0.62} 12h12v14H${w * 0.62}z" class="cq-win"/><path d="M${w * 0.4} ${h - 22}h14v22H${w * 0.4}z" fill="#5a2d0c"/></g>`;
const sail = (x, y, s, a, b, hull) =>
  `<g ${at(x, y, s)}><g class="cq-bob"><path d="M-4-62v60" stroke="#5a2d0c" stroke-width="4"/><path d="M0-62c22 14 32 34 34 52H0z" fill="${a}"/><path d="M-8-54c-16 14-22 30-24 44h24z" fill="${b}"/><path d="M-36 0h74c-4 14-12 20-22 20h-30C-26 20-32 14-36 0z" fill="${hull}"/><path d="M-36 0h74l-1 5h-72z" fill="#fff" fill-opacity=".5"/></g></g>`;
const stall = (x, a, b) =>
  `<g ${at(x, 222)}><path d="M4-34v44M62-34v44" stroke="#5a2d0c" stroke-width="5"/><path d="M0-10h66v20H0z" fill="#b4632a"/><path d="M0-10h66v5H0z" fill="#e39a5f"/><path d="M-4-56h74l6 22h-86z" fill="${a}"/>${[0, 2, 4].map((i) => `<path d="M${-4 + i * 12.3 + 6}-56h12.3l2 22h-14z" fill="${b}"/>`).join("")}<circle cx="14" cy="-15" r="6" fill="#d9661f"/><circle cx="26" cy="-15" r="6" fill="#f2b632"/><circle cx="38" cy="-15" r="6" fill="#7fb34a"/><circle cx="51" cy="-15" r="6" fill="#c0452a"/></g>`;
const tree = (x, y, s = 1) => `<g ${at(x, y, s)}><path d="M-3 0h7v-26h-7z" fill="#5a2d0c"/><circle cx="0" cy="-38" r="20" fill="#2f7d5b"/><circle cx="-7" cy="-44" r="11" fill="#4f9d6f"/></g>`;
const flags = `<path d="M232 150q75 34 150 4" stroke="#17324d" stroke-width="2.5" fill="none"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => { const x = 244 + i * 20; const y = 156 + Math.sin(((i + 0.6) / 7) * Math.PI) * 12; return `<path d="M${x} ${y}h13l-6.500 16z" fill="${["#c0452a", "#f2b632", "#1fa6a2", "#3f7fd1"][i % 4]}"/>`; }).join("")}`;

/** The boat's route: a point for 0 to 100. Buoys stand at the milestones. */
const ROUTE = [[70, 352], [270, 384], [470, 346], [650, 388], [800, 318]];
export function routeAt(percent) {
  const p = (Math.max(0, Math.min(100, percent)) / 100) * (ROUTE.length - 1);
  const i = Math.min(ROUTE.length - 2, Math.floor(p));
  const t = p - i;
  const [p0, p1, p2, p3] = [ROUTE[Math.max(0, i - 1)], ROUTE[i], ROUTE[i + 1], ROUTE[Math.min(ROUTE.length - 1, i + 2)]];
  return [0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3));
}
const route = `M${Array.from({ length: 41 }, (_, i) => routeAt(i * 2.5).map((n) => n.toFixed(1)).join(" ")).join("L")}`;
const buoy = (step) => {
  const [x, y] = routeAt(step);
  return `<g ${at(x, y + 26)} class="cq-buoy" data-cq-buoy="${step}"><path d="M-13 0h26l-5 12H-8z" fill="#8f3d0d"/><path d="M-9 0l4-22h10l4 22z" class="cq-buoy-top"/><path d="M0-22v-16" stroke="#17324d" stroke-width="3"/><path d="M1-38h18l-5 6 5 6H1z" class="cq-buoy-flag"/></g>`;
};

const part = (step, inner) => `<g class="cq-part" data-cq-part="${step}">${inner}</g>`;
const firework = (x, y, r, color, delay) =>
  `<g ${at(x, y)} class="cq-fire" style="animation-delay:${delay}ms">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${Math.cos(a) * r * 0.35} ${Math.sin(a) * r * 0.35}L${Math.cos(a) * r} ${Math.sin(a) * r}" stroke="${color}" stroke-width="5" stroke-linecap="round"/><circle cx="${Math.cos(a) * (r + 9)}" cy="${Math.sin(a) * (r + 9)}" r="4" fill="#fff6d8"/>`; }).join("")}</g>`;
const lantern = (x, y, color, delay) => `<g ${at(x, y)}><g class="cq-lantern" style="animation-delay:${delay}ms"><path d="M-9-12h18l4 22h-26z" fill="${color}"/><path d="M-5-12h10l1 22h-12z" fill="#fff6d8" opacity=".75"/><path d="M-9-15h18v4H-9zM-13 10h26v4h-26z" fill="#7a3b12"/></g></g>`;

export function sceneSVG(id = "cq") {
  return `<svg class="cq-scene" viewBox="0 0 960 440" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax slice">
  <defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ea"/><stop offset="1" stop-color="#dff3fa"/></linearGradient>
    <linearGradient id="${id}dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1f45"/><stop offset=".65" stop-color="#2d5f8f"/><stop offset="1" stop-color="#f2a65a"/></linearGradient>
    <linearGradient id="${id}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f9db0"/><stop offset="1" stop-color="#0c4a66"/></linearGradient>
    <linearGradient id="${id}beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff2b8" stop-opacity=".9"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="M0 0h960v440H0z" fill="url(#${id}sky)"/>
  <g class="cq-day"><circle cx="640" cy="80" r="62" fill="#fff" opacity=".3"/><circle cx="640" cy="80" r="40" fill="#ffd75e"/><g fill="#fff"><g class="cq-cloud"><path d="M120 92a22 22 0 0 1 4-43 32 32 0 0 1 60-4 24 24 0 0 1 26 47z"/></g><g class="cq-cloud is-far"><path d="M700 138a16 16 0 0 1 3-31 24 24 0 0 1 45-3 18 18 0 0 1 20 34z" opacity=".85"/></g></g></g>
  <path class="cq-dusk" d="M0 0h960v440H0z" fill="url(#${id}dusk)"/>
  <g class="cq-stars" fill="#fff6d8">${[[60, 40], [150, 70], [250, 30], [350, 64], [430, 26], [520, 58], [700, 34], [780, 72], [900, 46], [300, 110], [610, 104]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${2 + (i % 3)}"/>`).join("")}</g>
  <path d="M0 226c90-66 170-70 260-30s150-40 250-34 160 60 260 40 130-30 190-22v80H0z" fill="#5f9f86"/><path d="M0 240c120-40 220-26 330-8s260-30 380-12 190-8 250-6v60H0z" fill="#3f8069"/>
  <path d="M0 232h420c30 0 44 10 52 22H0z" fill="#e0b777"/><path d="M0 250h478l-8 16H0z" fill="#a8743d"/>
  ${tree(26, 234, 1.1)}${house(48, 56, 52, "#fdf6e6", "#b4462a", "#e6d7b6")}${house(116, 46, 64, "#f6d58f", "#1d4f91", "#dfb766")}${house(172, 52, 46, "#cfe7ea", "#8f3d0d", "#a9cdd2")}
  ${part(50, `${stall(238, "#c0452a", "#fff")}${stall(322, "#1d7f7a", "#fff")}${tree(410, 232, 0.8)}${flags}`)}
  <path d="M760 262c20-34 60-44 100-44s80 10 100 30v30H752z" fill="#7a6a58"/><path d="M780 256c24-24 54-30 84-30s60 8 96 24v10z" fill="#9c8a74"/>
  ${part(100, `<path d="M846 70 560 24v76z" fill="url(#${id}beam)" class="cq-beam"/><g><path d="M828 226 840 92h40l12 134z" fill="#fdfaf2"/><path d="M866 92h14l12 134h-18z" fill="#d9dfe6"/><path d="M836.400 132h47l3 30h-53zM831 192h58l3 30h-64z" fill="#c0452a"/><path d="M834 84h52v10h-52z" fill="#17324d"/><path d="M844 56h32v28h-32z" class="cq-lamp"/><path d="M838 56 860 36l22 20z" fill="#17324d"/><path d="M853 200h14v26h-14z" fill="#17324d"/></g>`)}
  <path d="M0 264h960v176H0z" fill="url(#${id}sea)"/>
  <g stroke="#fff" stroke-linecap="round" stroke-width="4" opacity=".38" class="cq-waves">${[[40, 292, 46], [180, 310, 30], [330, 286, 52], [520, 300, 40], [690, 284, 34], [880, 300, 44], [90, 420, 60], [300, 426, 36], [520, 418, 58], [760, 424, 46], [900, 390, 30]].map(([x, y, w]) => `<path d="M${x} ${y}h${w}"/>`).join("")}</g>
  <path d="M120 262h16v40h-16zM300 262h16v34h-16zM450 258h14v30h-14z" fill="#5a3a1c"/>
  ${part(25, `${sail(196, 300, 0.95, "#fff8ea", "#f2b632", "#c0452a")}${sail(392, 304, 0.8, "#bfe6e4", "#fff8ea", "#1d4f91")}${sail(584, 290, 0.62, "#ffd2b3", "#fff8ea", "#0f6b4f")}`)}
  ${part(75, `<g ${at(492, 150)}><g class="cq-float"><path d="M-40-34a40 40 0 1 1 80 0c0 26-24 44-32 58H-8C-16 10-40-8-40-34z" fill="#d9661f"/><path d="M-14-72c-10 30-6 66 6 96h16c12-30 16-66 6-96a40 40 0 0 0-28 0z" fill="#f2b632"/><path d="M-9 24-7 40M9 24 7 40" stroke="#5a2d0c" stroke-width="2.500"/><path d="M-11 40h22l-3 16h-16z" fill="#8a5a33"/></g></g>
    <g ${at(700, 318)}><g class="cq-bob"><path d="M-62 14c2-34 30-50 62-46 26 3 40 20 46 46z" fill="#1d4f91"/><path d="M-62 14c14 4 70 6 108 0-10-8-30-10-52-9s-40 2-56 9z" fill="#cfe3f5"/><circle cx="22" cy="-10" r="4" fill="#fff"/><path d="M-60 12c-10-8-14-22-12-34 10 2 14 10 14 16 6-6 14-8 20-6-2 12-10 20-22 24z" fill="#163c70"/><path class="cq-spout" d="M2-36c0-14-10-22-18-20M2-36c0-14 10-22 18-20" stroke="#dff3fa" stroke-width="5" fill="none" stroke-linecap="round"/></g></g>`)}
  <path d="${route}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 13" opacity=".9"/><path class="cq-wake" pathLength="100" d="${route}" fill="none" stroke="#ffe08a" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 200"/>
  ${[25, 50, 75, 100].map(buoy).join("")}
  <g class="cq-boat" data-cq-boat><g class="cq-bob"><path d="M-2-66V-6" stroke="#5a2d0c" stroke-width="5"/><path d="M4-66c34 16 42 38 42 56H4z" fill="#fff"/><path d="M4-40c20 2 32 6 39 14 2 6 3 11 3 16H4z" fill="#f2b632"/><path d="M-2-66l-18 8 18 7z" fill="#c0452a"/><path d="M-52-4H54C50 18 38 28 22 28h-44c-16 0-26-10-30-32z" fill="#c0452a"/><path d="M-52-4H54l-2 8H-50z" fill="#fff"/>${[-34, -14, 26].map((x, i) => `<circle cx="${x}" cy="-14" r="8" fill="${["#8d5a3b", "#f0c9a4", "#5d3a26"][i]}"/><path d="M${x - 9}-4c0-8 18-8 18 0z" fill="${["#1fa6a2", "#3f7fd1", "#7fb34a"][i]}"/>`).join("")}</g></g>
  <g class="cq-party">${firework(250, 92, 44, "#f2b632", 0)}${firework(440, 70, 52, "#7fd6cf", 350)}${firework(640, 96, 40, "#ff9d6b", 700)}${lantern(120, 170, "#f2b632", 0)}${lantern(330, 130, "#d9661f", 400)}${lantern(560, 176, "#f2b632", 800)}${lantern(730, 150, "#d9661f", 200)}</g>
  </svg>`;
}

/** Shows `percent` on a drawn scene. `steps` are the earned milestones. */
export function setScene(svg, percent, steps) {
  const [x, y] = routeAt(percent);
  svg.querySelector("[data-cq-boat]").setAttribute("transform", `translate(${x.toFixed(1)} ${(y - 8).toFixed(1)})`);
  svg.querySelector(".cq-wake").setAttribute("stroke-dasharray", `${percent} 200`);
  for (const p of svg.querySelectorAll("[data-cq-part]")) p.classList.toggle("is-in", steps.includes(Number(p.dataset.cqPart)));
  for (const b of svg.querySelectorAll("[data-cq-buoy]")) b.classList.toggle("is-in", steps.includes(Number(b.dataset.cqBuoy)));
  svg.classList.toggle("is-done", steps.includes(100));
}

// Decorative companion to the accessible controls in tasks.js.
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const ink = "#132d43",
  ivory = "#fff6d6",
  gold = "#ffc15c";
const grad = (id) => "url(#inv-" + id + ")";
const path = (d, f = "none", s = "none", w = 1) =>
  `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const rect = (x, y, w, h, f, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const label = (x, y, t, size = 26, c = ivory) =>
  `<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${size}" font-weight="750">${t}</text>`;
const group = (x, y, scale, body) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
function defs(night) {
  const colors = {
    sky: night ? ["#131d42", "#495192", "#f39091"] : ["#57bacb", "#b8ebdc", "#fff2ba"],
    sea: night ? ["#466ba0", "#153f68", "#0e2444"] : ["#48ccd2", "#0c96af", "#075471"],
    brass: ["#fff3bd", "#edab42", "#994728"],
    wood: ["#bc6944", "#813d35", "#472533"],
    light: ["#fffce1", "#ffe578", "#fc7638"],
    jade: ["#78ffef", "#2ecaba", "#12748c"],
  };
  return (
    "<defs>" +
    Object.entries(colors)
      .map(
        ([name, c]) =>
          `<linearGradient id="inv-${name}" x2="0" y2="1">${many(3, (i) => `<stop offset="${i / 2}" stop-color="${c[i]}"/>`)}</linearGradient>`,
      )
      .join("") +
    '<radialGradient id="inv-glow"><stop stop-color="#fff59b"/><stop offset="1" stop-color="#ffad43" stop-opacity="0"/></radialGradient></defs>'
  );
}
const stars = many(65, (i) =>
  dot((i * 179) % 811, (i * i * 37 + 9) % 257, 0.7 + (i % 4) * 0.38, "#ffedbdaa"),
);
function harbor(night) {
  return (
    rect(0, 0, 800, 228, grad("sky")) +
    (night ? stars : "") +
    dot(650, 87, 96, grad("glow")) +
    dot(650, 87, 43, ivory) +
    path(
      "M0 144L65 111 96 131 159 69 237 166 290 147 390 196 456 164 512 187 620 136 676 168 760 95 800 112V250H0Z",
      night ? "#305278" : "#79babb",
    ) +
    path(
      "M0 185L80 149 168 194 237 160 325 207 470 185 532 212 584 176 683 204 778 139 800 157V250H0Z",
      night ? "#2c435d" : "#318498",
    ) +
    many(6, (i) =>
      group(
        482 + i * 32,
        43 + ((i * 31) % 72),
        0.45 + (i % 3) * 0.15,
        path("M-18 -8Q-5 -8 0 0Q6 -11 20 -10", "none", ink, 4),
      ),
    ) +
    rect(0, 222, 800, 180, grad("sea")) +
    many(75, (i) =>
      rect(
        (i * 127) % 806,
        224 + ((i * 71) % 174),
        10 + ((i * 29) % 62),
        2 + (i % 3),
        "#a7ffef48",
        3,
      ),
    ) +
    many(17, (i) => rect(612 + ((i * 91) % 59), 225 + 9 * i, 35 + ((i * 9) % 32), 4, "#ffec907a", 3))
  );
}
function lantern(x, y, s, color) {
  return group(
    x,
    y,
    s,
    path("M0 -240V-84", "none", "#e18e50", 4) +
      dot(0, 0, 137, grad("glow")) +
      dot(0, -76, 11, grad("brass")) +
      path("M-54 -36L-36 52H36L54 -36Z", grad(color), ink, 6) +
      path("M-50 -36L-17 -31L-12 51L-36 50Z", "#fffce24d") +
      path("M17 -31L49 -36L35 51H12Z", "#6c213533") +
      path("M-17 -31L-12 51M17 -31L12 51M0 -31V53", "none", "#763c37", 3) +
      path("M-57 -38L-33 -53L-12 -73H12L33 -53L57 -38V-31H-57Z", grad("brass"), ink, 5) +
      path("M-31 -52H31M-14 -52L-21 -40M14 -52L21 -40", "none", "#974633", 3) +
      rect(-42, 50, 84, 11, grad("brass"), 4) +
      dot(0, 66, 8, gold) +
      path("M0 73L-7 96H7Z", "#e85c42") +
      path("M0 -17L10 4L0 25L-10 4Z", ivory),
  );
}
function workshop(step, d) {
  const tiles = ["2", "(", "3", ")", "+", "n"];
  const display =
    step === 0
      ? d
          .split(",")
          .filter((i) => /^[0-5]$/.test(i))
          .slice(0, 6)
          .map((i) => tiles[i])
          .join(" ")
      : /^\d{1,2}$/.test(d)
        ? d + (d === "1" ? " pane" : " panes")
        : "";
  return (
    rect(0, 0, 800, 400, ink) +
    many(11, (i) => rect(i * 78, 0, 74, 335, i % 2 ? "#204051" : "#1e394a")) +
    many(
      3,
      (i) =>
        rect(i * 285 - 20, 15, 255, 260, "#102337", 117) +
        rect(i * 285 - 10, 27, 235, 239, grad("sky"), 109) +
        rect(i * 285 + 100, 26, 12, 254, ink) +
        rect(i * 285 - 12, 129, 248, 13, ink),
    ) +
    stars +
    rect(0, 261, 800, 139, grad("wood")) +
    many(12, (i) => path(`M${i * 80 - 40} 261l${i * 22 - 110} 150`, "none", "#50253477", 3)) +
    path("M-8 0Q155 120 370 1Q615 112 808 0", "none", ink, 6) +
    many(16, (i) => dot(i * 52, 54 * Math.abs(Math.sin((i * 52 * Math.PI) / 400)), 7, gold)) +
    (step >= 2 ? lantern(260, 111, 0.69, "light") + lantern(531, 111, 0.69, "light") : "") +
    lantern(137, 146, 0.91, "jade") +
    lantern(650, 139, 0.94, "jade") +
    lantern(398, 126, 1.32, "light") +
    many(2, (i) =>
      group(
        55 + i * 620,
        366,
        1,
        many(6, (j) => rect(4 * (j % 3), -j * 12, 98, 11, j % 2 ? grad("jade") : grad("brass"), 4)),
      ),
    ) +
    rect(206, 284, 388, 92, grad("brass"), 13) +
    rect(212, 290, 376, 79, ink, 10) +
    label(400, 341, display || "Lantern works", 35)
  );
}
function navigation(night, d) {
  const lo = night ? 0 : -3,
    hi = lo + 6;
  const [x, y] = /^-?\d -?\d$/.test(d) ? d.split(" ").map(Number) : [];
  const valid = [x, y].every((v) => v >= lo && v <= hi);
  const px = 84 + (x - lo) * 46,
    py = 336 - (y - lo) * 46;
  const tower = group(
    677,
    214,
    1,
    path("M-80 0L-42 -21H28L88 10H-90Z", ink) +
      path("M-31 -9L-18 -117H18L31 -9Z", ivory, ink, 3) +
      path("M-26 -48L-22 -81H22L26 -48Z", "#ed5d44") +
      rect(-10, -37, 20, 26, ink, 6) +
      rect(-34, -128, 68, 12, ink, 3) +
      rect(-18, -159, 36, 31, grad("light")) +
      path("M-26 -159L0 -183L26 -159Z", "#f46551", ink, 3) +
      dot(0, -144, 71, grad("glow")) +
      dot(0, -144, 10, ivory),
  );
  const boat = group(
    535,
    271,
    1,
    path("M-105 -28H106L74 3H-65Z", ink) +
      rect(-59, -68, 119, 40, ivory, 7) +
      rect(-67, -75, 133, 9, "#fd7049", 4) +
      many(5, (i) => rect(-48 + i * 20, -60, 15, 18, ink, 3)) +
      rect(-22, -116, 11, 41, ink) +
      path("M-13 -115L29 -105L-13 -93Z", gold) +
      rect(-95, -19, 192, 6, "#ff8562", 3) +
      rect(-80, 7, 174, 6, ivory, 3),
  );
  const buoy = group(
    588,
    248,
    1,
    dot(0, 0, 72, grad("glow")) +
      path("M-65 -10H65L40 21H-40Z", "#f45a3c", ink, 5) +
      path("M-35 -9L-12 -109H12L35 -9Z", ivory, ink, 5) +
      path("M-26 -42L-18 -77H18L26 -42Z", "#f95242") +
      rect(-25, -119, 50, 12, ink, 5) +
      rect(-15, -144, 30, 25, grad("light"), 9) +
      dot(0, -130, 42, grad("glow")) +
      rect(-81, 20, 163, 8, ivory, 4),
  );
  return (
    harbor(night) +
    (night ? path("M677 70L349 51V124Z", "#fff8ac73") + tower + boat : buoy) +
    rect(28, 15, 378, 370, grad("brass"), 24) +
    rect(34, 21, 366, 358, "#102f48", 20) +
    many(7, (i) => {
      const a = 84 + i * 46,
        b = 336 - i * 46,
        v = i + lo;
      return (
        path(`M${a} 60V336M84 ${b}H360`, "none", v === 0 ? "#fff9d6" : "#54829a", v === 0 ? 3 : 1.5) +
        label(a, 364, v, 20) +
        label(59, b + 7, v, 20)
      );
    }) +
    label(383, 343 + lo * 46, "x", 20, gold) +
    label(84 - lo * 46, 46, "y", 20, gold) +
    (valid
      ? `<path d="M${px} ${336 + lo * 46}V${py}H${84 - lo * 46}" fill="none" stroke="#ffcf56" stroke-width="4" stroke-dasharray="7 5"/>` +
        dot(px, py, 15, ink) +
        dot(px, py, 11, gold) +
        dot(px, py, 5, ink)
      : "") +
    rect(452, 310, 318, 65, ink, 20) +
    label(611, 352, valid ? `x = ${x}    y = ${y}` : night ? "Minutes • Flashes" : "Buoy tracker", 28)
  );
}
function cargo(step, d) {
  const added = step === 2 ? 7 : 5,
    total = step === 2 ? 19 : 13;
  const m = step > 0 && /^\d{1,2}$/.test(d) ? +d : null;
  const rise = m === null ? 0 : Math.max(-48, Math.min(48, (total - added - m) * 7));
  const arm = Math.sqrt(215 ** 2 - rise ** 2);
  function pan(side) {
    return group(
      400 + side * arm,
      107 + side * rise,
      1,
      path("M-104 165L0 0L104 165", "none", ink, 4) +
        dot(0, 0, 15, grad("brass")) +
        dot(0, 0, 7, ink) +
        path("M-112 164H112L86 188H-86Z", grad("brass"), ink, 4) +
        rect(-112, 161, 224, 8, ivory, 3) +
        (side < 0
          ? rect(-85, 85, 89, 76, grad("wood"), 6) +
            rect(-78, 93, 75, 59, ink, 4) +
            label(-40, 132, m ?? "x", 31) +
            rect(11, 111, 62, 50, ink, 8) +
            label(42, 146, added, 29)
          : rect(-61, 86, 122, 75, ink, 9) +
            rect(-27, 62, 54, 33, ink, 8) +
            rect(-16, 70, 32, 15, ivory, 5) +
            label(0, 134, total, 34)),
    );
  }
  return (
    harbor(false) +
    rect(0, 340, 800, 60, grad("wood")) +
    many(15, (i) => path(`M${i * 60} 340l${i * 9 - 60} 60`, "none", "#502534", 3)) +
    path("M340 357L386 99H414L460 357Z", grad("brass"), ink, 6) +
    rect(386, 140, 28, 179, ink, 9) +
    rect(307, 341, 186, 33, ink, 11) +
    rect(320, 337, 160, 9, gold, 3) +
    path(`M${400 - arm} ${107 - rise}L${400 + arm} ${107 + rise}`, "none", ink, 24) +
    path(`M${400 - arm} ${107 - rise}L${400 + arm} ${107 + rise}`, "none", gold, 9) +
    dot(400, 107, 31, ink) +
    dot(400, 107, 24, grad("brass")) +
    dot(400, 107, 11, ink) +
    pan(-1) +
    pan(1) +
    rect(237, 10, 326, 58, ink, 18) +
    label(
      400,
      49,
      `${m ?? "x"} + ${added} ${m === null || rise === 0 ? "=" : rise > 0 ? "&lt;" : "&gt;"} ${total}  (kg)`,
      31,
    )
  );
}
export function inventions(unit, step, draft, phase) {
  if (phase === "end") step = 2;
  const u = String(unit),
    d = phase === "work" ? String(draft ?? "") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" aria-hidden="true" stroke-linejoin="round">${defs(u === "6" || u === "9")}${u === "6" ? workshop(step, d) : u === "8" ? cargo(step, d) : navigation(u === "9", d)}</svg>`;
}

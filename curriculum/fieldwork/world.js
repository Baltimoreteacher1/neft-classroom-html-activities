// The same route coordinates drive map pins, navigation and quest discovery.
export const locations = [
  [6, 2],
  [2, 2],
  [4, 6],
  [8, 2],
  [4, 3],
  [7, 7],
  [9, 4],
  [2, 5],
];
const shores = [
  [3, 7],
  [2, 8],
  [1, 8],
  [1, 9],
  [1, 9],
  [1, 8],
  [3, 7],
];
export function walkable(x, y) {
  const row = shores[y - 1];
  return Number.isInteger(x) && Number.isInteger(y) && !!row && x >= row[0] && x <= row[1];
}
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const group = (x, y, body, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const path = (d, fill, stroke = "none", w = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const dot = (x, y, r, c, h = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}"/>`;
const use = (id, x, y, s = 1) => group(x, y, `<use href="#fw-${id}"/>`, s);
const ink = "#194948",
  cream = "#fff8d3",
  bark = "#905736";
const shadow = dot(4, 0, 30, "#28544940", 9);
function hut(parts, color) {
  const has = (part) => parts.includes(part);
  return (
    shadow +
    path("M-36 -1L-12 -17H37L13 3Z", "#bc8158", cream, 2) +
    (has("Walls")
      ? path("M-28 -4V-37H28V-4Z", "#ffe1a0", bark, 3) + path("M11 -36H28V-5H11Z", "#da965e")
      : "") +
    (has("Door") ? path("M-21 -4V-23Q-12 -32 -4 -23V-4Z", ink) + dot(-9, -14, 2, cream) : "") +
    (has("Window")
      ? path("M5 -27H21V-12H5Z", "#287e88", cream, 3) + path("M13 -27V-12M5 -20H21", "none", cream, 2)
      : "") +
    (has("Roof")
      ? path("M13 -50V-65H23V-46", bark) +
        path("M-36 -34L-14 -58H16L36 -34Z", color, bark, 3) +
        path("M-35 -34L-13 -57L6 -34Z", cream, bark, 2) +
        dot(-14, -42, 4, ink) +
        path("M-5 -53H12M2 -44H19", "none", "#ffffff70", 3)
      : "")
  );
}
const full = ["Walls", "Door", "Window", "Roof"];
const coast =
  "M248 81C328 23 389 88 472 60S628 56 675 95Q710 119 731 211C747 252 826 261 824 356S803 474 752 499C722 517 750 558 691 575Q665 579 649 609C626 671 508 653 446 637S289 682 223 621C193 591 78 574 68 491S29 342 85 261C127 206 166 234 186 167Q201 110 248 81Z";
const trail =
  "M200 440Q218 377 151 338T200 200C282 147 289 268 360 280S424 232 520 200Q590 180 680 200C673 304 786 262 760 360S675 448 600 600C504 622 410 568 360 520S291 438 200 440M360 280Q390 360 440 360T566 310Q631 289 680 200M440 360Q400 425 360 520";
const trees = [
  [124, 379],
  [115, 313],
  [160, 287],
  [234, 317],
  [271, 299],
  [279, 352],
  [323, 410],
  [116, 469],
  [173, 522],
  [225, 550],
  [283, 180],
  [316, 201],
  [396, 141],
  [367, 171],
  [328, 128],
  [445, 188],
  [464, 293],
  [501, 325],
  [589, 266],
  [642, 308],
  [698, 330],
  [749, 428],
  [699, 471],
  [681, 509],
  [547, 423],
  [510, 406],
  [412, 592],
  [336, 598],
  [282, 562],
];
function landscape() {
  return `<defs>
  <linearGradient id="fw-sea" x2="0" y2="1"><stop stop-color="#60cbc9"/><stop offset="1" stop-color="#248da5"/></linearGradient>
  <pattern id="fw-waves" width="126" height="82" patternUnits="userSpaceOnUse">
    <path d="M9 19q8 7 16 0q8 7 16 0M71 56h17m8 0h4" stroke="#e2fffa" opacity=".52" stroke-width="4" fill="none"/>
  </pattern>
  <pattern id="fw-grass" width="73" height="63" patternUnits="userSpaceOnUse">
    <path d="M19 19l5 5 3-8" fill="none" stroke="#579861" stroke-width="3"/><circle cx="53" cy="47" r="3" fill="#fff1a3"/>
  </pattern>
  <g id="fw-tree">${shadow}${path("M0 0V-36", "none", bark, 8)}${dot(0, -36, 24, "#24785c")}${dot(-5, -44, 21, "#51aa54")}${dot(-11, -51, 11, "#8fce51")}${dot(9, -42, 5, "#ff744c")}${dot(-11, -32, 5, "#ffd150")}</g>
  <g id="fw-pine">${shadow}${path("M0 0V-25", "none", bark, 7)}${path("M-26 -11L0 -61L26 -11Z", "#16685c")}${path("M-20 -30L0 -76L20 -30Z", "#30936c")}${path("M-12 -48L0 -76L12 -48Z", "#8fc854")}</g>
  <g id="fw-peak">${path("M-79 0L-9 -122Q0 -142 11 -115L84 0Z", "#849999")}${path("M0 -126L84 0H-4L14 -52Z", "#587784")}${path("M-40 -68L-9 -122Q0 -142 11 -115L41 -66L14 -82L5 -69L-14 -90Z", cream)}</g>
  </defs>
  <rect width="880" height="720" fill="url(#fw-sea)"/><rect width="880" height="720" fill="url(#fw-waves)"/>
  ${group(0, 13, path(coast, "#48b7af", "#aae9da", 55) + path(coast, "#ac7951", "#f8ffdf", 24))}
  ${path(coast, "#b7d96c", "#ffdc85", 24)}
  ${path("M462 92C591 36 677 86 701 207S809 249 801 363Q796 418 736 426T547 353Q416 311 462 92", "#92c695")}
  ${path(coast, "url(#fw-grass)")}
  ${path("M453 633Q561 615 545 546C529 496 497 445 576 426S660 476 643 523Q629 554 651 591L642 610Q603 659 453 633Z", "#62cfc2", "#ffe39c", 16)}
  ${use("peak", 549, 167, 0.83)}${use("peak", 651, 179, 0.76)}${use("peak", 599, 172, 1.15)}
  ${path(trail, "none", "#d2a55b", 34)}${path(trail, "none", "#ffe6a2", 27)}
  <path d="${trail}" fill="none" stroke="#cd9856" stroke-width="4" stroke-dasharray="2 18"/>
  ${group(572, 586, '<g transform="rotate(15)">' + path("M-65 -23H65V22H-65Z", "#dfa361", bark, 5) + Array.from({ length: 10 }, (_, i) => path("M" + (i * 13 - 61) + " -21v42", "none", bark, 2)).join("") + "</g>")}
  ${trees.map(([x, y], i) => use(x > 400 ? "pine" : "tree", x, y, 0.62 + (i % 4) * 0.12)).join("")}
  ${group(321, 370, hut(full, "#ea6947"), 0.88)}${group(380, 395, hut(full, "#26a8ac"), 0.78)}
  ${group(596, 361, hut(full, "#eb8347"), 1.1)}
  ${group(597, 322, path("M0 -56V56M-56 0H56", "none", ink, 4) + [0, 90, 180, 270].map((a) => '<g transform="rotate(' + (a + 30) + ')">' + path("M0 -6V-57H14L8 -14Z", cream, bark, 2) + "</g>").join("") + dot(0, 0, 7, bark))}
  ${path("M61 104q11 -6 18 7q5 -13 18 -12M107 73q9 -5 14 5q5 -10 16 -9M773 165q10 -5 15 5q6 -10 15 -9", "none", cream, 4)}`;
}
const scenery = landscape();
function label(x, y, title) {
  return group(
    x,
    y,
    `<text fill="${ink}" stroke="${cream}" stroke-width="7" paint-order="stroke" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-style="italic" font-size="32">${title}</text>`,
  );
}
export function stop(games, i) {
  return games.length === 1
    ? locations[{ Ridge: 0, Orchard: 1, Lagoon: 2 }[games[i].scene]]
    : locations[i];
}
export function blueprint(count) {
  return (
    '<svg aria-hidden="true" viewBox="-54 -80 108 96" width="130" height="115">' +
    hut(count === 2 ? full : count ? ["Walls", "Door"] : [], "#37968b") +
    "</svg>"
  );
}
export function world(d, games, current) {
  const player =
    shadow +
    path("M-17 -3V-23Q0 -41 17 -23V-3Z", ink) +
    dot(0, -36, 22, ink) +
    dot(0, -33, 17, "#ffce95") +
    dot(-6, -34, 3, ink) +
    dot(6, -34, 3, ink) +
    path("M-4 -26q4 4 8 0", "none", ink, 2) +
    path(
      "M-24 -45H28L19 -49Q0 -80 -20 -49Z",
      d.bought.includes("Red cap") ? "#ef4030" : "#ffbc32",
      ink,
      3,
    ) +
    path("M-13 -15L0 -7L13 -15", "#ffaf25");
  const ship =
    path("M-39 0H39L23 18H-20Z", bark, ink, 3) +
    path("M0 0V-68", "none", ink, 4) +
    path("M-6 -65L-36 -7H-6ZM6 -49L33 -7H6Z", d.bought.includes("Gold sail") ? "#ffc324" : cream) +
    path("M0 -68L25 -61L0 -56Z", "#ff6245");
  const plots = [
    [276, 495],
    [468, 523],
    [749, 289],
  ]
    .map(([x, y], i) => {
      const lot = d.lots[i];
      return group(
        x,
        y,
        lot
          ? (lot.lit ? dot(0, -30, 54, "#ffef8199") : "") +
              hut(lot.parts, ["#f07847", "#309697", "#2876a4"][lot.id % 3])
          : '<ellipse rx="32" ry="14" fill="#e2c584" stroke="#865e40" stroke-width="3" stroke-dasharray="6 6"/>',
      );
    })
    .join("");
  return (
    `<svg viewBox="0 0 880 720" preserveAspectRatio="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
 ${scenery}${plots}${group(783, 611, ship)}
 ${label(242, 111, "Orchard")}${label(593, 108, "Ridge")}${label(465, 688, "Lagoon")}
 ${group(
   d.x * 80 +
     40 +
     (games.some((_, i) => {
       const [x, y] = stop(games, i);
       return d.x === x && d.y === y;
     })
       ? -58
       : 0),
   d.y * 80 + 40,
   player,
 )}
 </svg>` +
    games
      .map((game, i) => {
        const [x, y] = stop(games, i);
        return `<button type="button" class="pin${i === current ? " hot" : ""}" data-act="go" data-i="${i}" aria-label="${i + 1}. ${esc(game.title)}" style="left:${(x * 80 + 40) / 8.8}%;top:${(y * 80 + 40) / 7.2}%">${i + 1}</button>`;
      })
      .join("")
  );
}

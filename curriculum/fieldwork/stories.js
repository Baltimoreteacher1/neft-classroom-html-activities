// Layered paper landscapes. Only indices and bounded counts from a draft enter the SVG.
import { games } from "./quests.js";
const navy = "#183953",
  cream = "#fff5ce",
  red = "#de5142",
  gold = "#ffbd38",
  pine = "#13594e",
  wood = "#874735",
  white = "#fff";
const path = (d, c = "none", s = "none", w = 3) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const line = (d, c = navy, w = 4) => path(d, "none", c, w);
const oval = (x, y, a, b, c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
const rect = (x, y, w, h, c, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const group = (x, y, body, s = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) scale(${s}) rotate(${angle})">${body}</g>`;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const grad = (id, a, b) =>
  `<linearGradient id="fwstory${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const paint = (id) => "url(#fwstory" + id + ")";
const sea =
  rect(0, 221, 800, 179, paint(1)) +
  repeat(42, (i) =>
    rect((i * 139) % 807, 229 + ((i * 43) % 165), 10 + ((i * 7) % 65), 3, "#e2fff880", 2),
  );
const leaf = (x, y, s, c) => group(x, y, path("M0 0Q-33 -12 -21 -48Q10 -34 0 0", c), s);
function tree(x, y, s = 1) {
  return group(
    x,
    y,
    oval(0, 0, 64, 10, "#17374235") +
      path("M-17 0L-5 -66L-34 -92L-4 -78L6 -127L10 -69L41 -93L12 -51L20 0", wood) +
      oval(-28, -113, 50, 47, pine) +
      oval(27, -103, 54, 43, pine) +
      oval(-5, -149, 58, 53, "#2a9461") +
      oval(-34, -130, 46, 40, "#4eae54") +
      oval(30, -137, 38, 32, "#2a9461") +
      line("M-43 -162Q-32 -190 3 -187", "#9fdb62", 9) +
      repeat(9, (i) => oval(((i * 37) % 102) - 51, -110 - ((i * 27) % 50), 6, 4, "#cfee7d80")),
    s,
  );
}
const house = (x, y, s, color, lit = false) =>
  group(
    x,
    y,
    rect(-47, -78, 94, 78, cream) +
      rect(15, -100, 17, 40, wood) +
      path("M-59 -72L-12 -121L23 -120L62 -72Z", color) +
      path("M-59 -72L-12 -121L29 -72Z", wood) +
      rect(-32, -51, 32, 51, wood, 12) +
      rect(14, -49, 24, 29, lit ? gold : navy, 4) +
      line("M26 -49v29M14 -35h24", cream, 3) +
      oval(-8, -23, 3, 3, gold),
    s,
  );
function bridge(x, y, s, n = 3) {
  return group(
    x,
    y,
    repeat(4, (i) => rect(i * 89 - 138, -72 + Math.abs(i - 1.5) * 15, 10, 93, wood, 4)) +
      line("M-132 -48Q0 -104 134 -48", wood, 8) +
      repeat(3, (i) =>
        group(
          (i - 1) * 89,
          0,
          rect(-43, -24, 86, 22, i < n ? "#ed944a" : "#735e60", 5) +
            line("M-37 -21H37", i < n ? cream : "#988f95", 5) +
            oval(0, -12, 4, 4, navy),
        ),
      ),
    s,
  );
}
function bird(x, y, s) {
  return group(
    x,
    y,
    path("M0 0Q-44 -54 -98 -24Q-46 -29 -7 16L4 29L12 12Q43 -18 98 -33Q39 -43 0 0", cream) +
      path("M0 0L4 29L12 12L26 8L12 5L6 -3", wood) +
      oval(6, 4, 3, 3, navy),
    s,
  );
}
const lamp =
  rect(-17, -40, 34, 40, gold, 5) +
  rect(-23, -48, 46, 9, navy, 3) +
  rect(-23, -4, 46, 9, navy, 3) +
  oval(0, -18, 6, 13, white) +
  line("M-11 -47q10 -30 22 0", navy, 5);
const fox =
  path("M-25 0Q-103 -7 -85 -80Q-67 -69 -39 -59Q-13 -44 -25 0", "#e87133") +
  path("M-85 -80L-49 -63L-64 -51L-52 -48L-71 -36Q-92 -46 -85 -80", cream) +
  oval(0, -33, 40, 48, "#ed7728") +
  oval(5, -32, 24, 34, cream) +
  rect(-32, -13, 30, 15, wood, 7) +
  rect(11, -13, 30, 15, wood, 7) +
  path("M-33 -69L-84 -37L-74 -61L-96 -67L-41 -86", red) +
  rect(-42, -85, 86, 24, red, 11) +
  line("M-30 -70L10 -70", gold, 5) +
  path("M-60 -98L-61 -167L-27 -142Q-3 -150 23 -143L60 -170L56 -98Q4 -33 -60 -98", paint(2), wood, 3) +
  path("M-52 -129L-54 -153L-34 -138M32 -138L52 -155L49 -128", wood) +
  path("M-66 -101Q-22 -117 0 -93Q31 -118 65 -101Q3 -46 -66 -101", cream) +
  oval(-26, -114, 7, 10, navy) +
  oval(28, -114, 7, 10, navy) +
  oval(-24, -117, 2, 3, white) +
  oval(30, -117, 2, 3, white) +
  oval(1, -94, 10, 7, navy) +
  line("M1 -90v6q10 5 14 -2M1 -84q-8 5 -14 -2", navy, 3) +
  path("M-64 -150Q-37 -188 26 -161L62 -153Q-3 -136 -64 -150", "#128790", navy, 3) +
  oval(-22, -174, 10, 7, gold);
const palettes = {
  Listening: ["#539dc9", "#ffe8a5", "#6baba3", "#397d78"],
  Speaking: ["#cf815e", "#ffce85", "#c68488", "#885d70"],
  Reading: ["#476899", "#ffd3a7", "#6a8694", "#5f6884"],
  Grammar: ["#588299", "#ceded5", "#699499", "#3f7277"],
  Vocabulary: ["#339cbd", "#fff0ae", "#ebac61", "#d97b48"],
  Writing: ["#589ed4", "#ffe4b4", "#70acc4", "#557da0"],
};
export function stories(unit, step, draft, phase) {
  const g = games.find((v) => v.site === "Language" && v.unit === unit);
  if (!g) return "";
  const t = g.steps[step],
    last = step >= 2,
    done = phase === "end",
    input = phase === "work" ? String(draft ?? "") : "";
  const [sky, haze, far, near] = palettes[unit];
  const choice = t?.kind === "choice" ? t.parts.split("|").indexOf(input) : -1;
  const sequence = input
    .split(",")
    .filter((x) => /^[012]$/.test(x))
    .slice(0, 3);
  const order = t?.kind === "order" || t?.kind === "listen";
  const n = order ? sequence.length : choice >= 0 ? 3 : 0;
  const words = Math.min(12, input.trim().split(/\s+/).filter(Boolean).length);
  const selection = (i, x, y) => {
    const j = order ? sequence.indexOf(String(i)) : choice === i ? 0 : -1;
    return j < 0
      ? ""
      : group(
          x,
          y,
          oval(0, 0, 23, 23, cream) +
            oval(0, 0, 19, 19, navy) +
            (order
              ? `<text x="0" y="8" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="white">${j + 1}</text>`
              : oval(0, 0, 10, 10, gold)),
        );
  };
  const skybox =
    rect(0, 0, 800, 400, paint(0)) +
    oval(622, 93, 72, 72, "#ffffff30") +
    oval(622, 93, 52, 52, cream) +
    repeat(6, (i) =>
      group(
        77 + i * 137,
        46 + ((i * 57) % 98),
        rect(-55, -8, 136, 20, "#ffffff88", 12) + oval(-4, -13, 32, 16, "#ffffff88"),
        0.65 + (i % 3) * 0.22,
      ),
    ) +
    path("M0 159L122 90L226 163L304 132L402 194L538 109L592 148L690 76L800 153V300H0Z", far) +
    path("M0 139Q212 185 326 224Q571 178 610 200Q720 136 800 142V312H0Z", near) +
    repeat(3, (i) => bird(292 + i * 46, 60 + ((i * 35) % 47), 0.14 + i * 0.045));
  let scene = "";
  if (unit === "Listening") {
    const bell =
      rect(-8, -96, 16, 96, wood) +
      line("M-40 -96H40", wood, 12) +
      oval(0, -34, 10, 10, wood) +
      path("M-34 -41Q-19 -55 -21 -68Q0 -108 21 -68Q19 -55 34 -41Z", gold, wood, 4);
    const gate =
      rect(-48, -93, 17, 93, wood) +
      rect(31, -93, 17, 93, wood) +
      path("M-64 -86L0 -128L64 -86Z", red) +
      line("M-45 -86h90", cream, 5) +
      rect(-31, -57, 61, 56, "#bc7043") +
      line("M-29 -55L28 -5M28 -55L-29 -5", wood, 7);
    const mill =
      house(0, 0, 1, red) +
      repeat(4, (i) => group(0, -95, path("M0 -4L5 -81H28L6 -4Z", cream, wood, 3), 1, i * 90 + 23)) +
      oval(0, -95, 9, 9, wood);
    scene =
      path("M0 207Q285 260 529 217Q690 186 800 232V400H0Z", "#94c65d") +
      line("M-30 370Q426 268 851 313", "#ffdb94", 52) +
      (last
        ? oval(245, 249, 104, 50, "#399dac") +
          oval(245, 246, 85, 33, "#8bdadd") +
          group(459, 264, mill) +
          bridge(665, 270, 0.69)
        : tree(277, 251, 0.86) + group(462, 265, bell) + group(658, 260, gate)) +
      selection(0, 260, 306) +
      selection(last || step === 1 ? 1 : 2, last ? 459 : 659, 309) +
      selection(last || step === 1 ? 2 : 1, last ? 662 : 462, 309);
  } else if (unit === "Speaking") {
    scene =
      sea +
      repeat(6, (i) =>
        house(400 + i * 78, 228, 0.68 + (i % 3) * 0.18, [red, pine, wood][i % 3], true),
      ) +
      path("M0 250Q350 250 466 420H0Z", "#659453") +
      tree(45, 267, 1.15) +
      path("M510 400Q640 267 800 298V400Z", "#659453") +
      (last
        ? rect(302, 225, 130, 114, "#ffe5ae", 8) +
          path("M302 225L356 194H483L432 225Z", cream) +
          path("M432 225L483 194V304L432 339Z", "#df9458") +
          rect(355, 225, 20, 114, gold)
        : bridge(393, 301, 1.35)) +
      group(676, 358, fox, 0.86) +
      group(
        choice === 1 ? 519 : 218,
        122,
        rect(-72, -44, 144, 76, cream, 30) +
          path("M-28 24L-58 58L-49 20", cream) +
          repeat(3, (i) =>
            oval(
              i * 32 - 32,
              -6,
              i === choice ? 13 : 8,
              i === choice ? 14 : 8,
              i === choice ? red : navy,
            ),
          ),
      );
  } else if (unit === "Reading") {
    scene = sea + path("M0 234Q250 229 463 284Q600 320 800 270V400H0Z", "#efbf87", cream, 9);
    if (last)
      scene +=
        house(526, 307, 1.88, wood) +
        oval(405, 249, 71, 71, "#ffe47977") +
        group(405, 291, lamp, 1.5);
    else
      scene +=
        repeat(7, (i) =>
          group(
            248 + i * 54,
            312 + (i % 2) * 30 - i * 8,
            oval(0, 0, 13, 11, wood) + repeat(3, (j) => oval(16, j * 11 - 11, 5, 4, wood)),
            0.95,
            -11,
          ),
        ) +
        path("M550 268L589 180H719L766 261Q680 303 550 268", "#3c515d") +
        path("M550 268L589 180L704 179L637 214", "#85849a") +
        oval(651, 176, 51, 26, cream) +
        oval(670, 151, 25, 25, cream) +
        path("M693 152L708 160L687 161", gold) +
        line("M669 153q5 5 10 0") +
        oval(632, 174, 31, 14, "#bacdd1");
    scene +=
      selection(0, last ? 403 : 658, last ? 179 : 89) +
      selection(1, 433, 347) +
      selection(2, 663, 266);
  } else if (unit === "Grammar") {
    scene =
      sea +
      path("M0 190L244 238L314 400H0ZM800 185L552 231L498 400H800Z", "#428569") +
      tree(136, 251, 0.88) +
      tree(695, 236, 0.91) +
      bridge(399, 284, 1.6, n) +
      (last
        ? ""
        : repeat(45, (i) =>
            line("M" + ((i * 37) % 800) + " " + ((i * 53) % 330) + "l-9 22", "#e0fbff77", 3),
          )) +
      repeat(3, (i) => selection(i, 254 + i * 143, 306));
  } else if (unit === "Vocabulary") {
    scene =
      path("M0 182Q342 302 800 159V400H0Z", "#f4b45e") +
      path("M0 214Q464 181 800 367V400H0Z", "#ffd685") +
      repeat(4, (i) =>
        group(
          [66, 554, 754, 200][i],
          200 + (i % 3) * 21,
          line("M0 0V-83M-21 -66V-34H20V-58", pine, 18) + oval(0, -91, 9, 6, red),
          0.6 + i * 0.22,
        ),
      ) +
      (last
        ? line("M475 218Q323 246 544 291T239 402", "#339fc0", [89, 48, 16][choice] || 46)
        : repeat(3, (i) =>
            group(
              302 + i * 166,
              302,
              oval(0, 38, 69, 12, "#9e542655") +
                path("M-57 -45H57L42 38H-42Z", "#c15936") +
                rect(-66, -51, 132, 21, "#ed8151", 6) +
                oval(0, -51, 63, 13, [wood, "#543f39", pine][i]) +
                repeat(5, (j) =>
                  group(
                    0,
                    -49,
                    leaf(0, 0, 0.96, ["#efb448", "#4b9850", "#6abc58"][i]),
                    0.62 + i * 0.38,
                    j * 32 - 40,
                  ),
                ),
            ),
          )) +
      repeat(3, (i) => selection(i, 302 + i * 166, 310));
  } else {
    scene =
      sea +
      repeat(4, (i) => rect(568 + i * 71, 218, 30, 113, wood, 6)) +
      rect(522, 209, 290, 35, "#a86846", 7) +
      line("M525 212H800", cream, 6);
    if (last)
      scene +=
        bird(373 + words * 14, 117, 0.98) +
        repeat(8, (i) =>
          group(670, 180 + i * 2, oval(0, 0, 75, 12, i % 2 ? wood : "#be7834"), 1, i * 5 - 18),
        ) +
        oval(670, 156, 49, 18, wood);
    else
      scene += group(
        310 + (step === 0 ? (choice + 1) * 52 : words * 13),
        292,
        oval(-27, -4, 93, 28, "#496987") +
          oval(38, -43, 47, 59, "#6f94b0") +
          oval(52, -19, 38, 30, "#c1d5db") +
          oval(22, -64, 8, 10, navy) +
          oval(63, -65, 8, 10, navy) +
          oval(49, -39, 12, 8, navy) +
          line("M34 -32L-4 -41M34 -27L-8 -20M64 -32L103 -43M64 -27L107 -18", cream, 3) +
          line("M-136 0Q-48 27 94 6", white, 6),
      );
  }
  const front =
    path("M0 321Q72 299 223 357L356 400H0Z", pine) +
    group(137, 361, fox, 1.07) +
    repeat(8, (i) => leaf(775 + i * 6, 417 - i * 8, 0.7 + i * 0.24, i % 2 ? pine : "#258665")) +
    (done
      ? repeat(36, (i) =>
          group(
            (i * 167) % 800,
            (i * 73) % 300,
            rect(0, 0, 8, 15, [cream, gold, red][i % 3], 3),
            1,
            i * 41,
          ),
        )
      : "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" aria-hidden="true" focusable="false"><defs>${grad(0, sky, haze) + grad(1, "#378cb0", "#1bbcaf") + grad(2, "#ffb436", "#ed6024")}</defs>${skybox + scene + front}</svg>`;
}

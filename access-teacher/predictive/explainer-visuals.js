// The pictures inside the "What does this mean?" popups. Each one is a tiny, fixed illustration of the IDEA with
// made-up numbers (not the teacher's data), drawn with big dots and plain labels so it reads in five seconds.
// Every picture is an SVG with a title and a description; nothing depends on colour alone (shapes and words
// carry the meaning too).
import { s } from "./dom.js";

const W = 340;
const H = 150;
const svg = (title, desc, ...kids) =>
  s(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, role: "img", class: "ex-svg", "aria-label": `${title}. ${desc}` },
    s("title", {}, title),
    s("desc", {}, desc),
    ...kids,
  );
const t = (x, y, text, cls = "ex-label", anchor = "middle") =>
  s("text", { x, y, class: cls, "text-anchor": anchor }, text);
const dot = (x, y, cls = "ex-ink", r = 7) => s("circle", { cx: x, cy: y, r, class: cls });
const ln = (x1, y1, x2, y2, cls = "ex-line") => s("line", { x1, y1, x2, y2, class: cls });
const rect = (x, y, w, h, cls) => s("rect", { x, y, width: w, height: h, rx: 6, class: cls });
const tri = (x, y, cls) =>
  s("path", { d: `M${x},${y - 8} L${x + 8},${y + 7} L${x - 8},${y + 7} Z`, class: cls });
const sq = (x, y, cls) => s("rect", { x: x - 6, y: y - 6, width: 12, height: 12, class: cls });
const arrow = (x1, y1, x2, y2, cls) =>
  s(
    "g",
    {},
    ln(x1, y1, x2, y2, cls),
    s("path", { d: `M${x2},${y2} l${x2 > x1 ? -7 : 7},-5 l0,10 Z`, class: `${cls} ex-fill` }),
  );

/** Axis from lo to hi mapped to x range. */
const scale =
  (lo, hi, x0 = 24, x1 = W - 24) =>
  (v) =>
    x0 + ((v - lo) / (hi - lo)) * (x1 - x0);

export const VISUALS = {
  "middle-half": () => {
    const x = scale(1, 6);
    const vals = [2.5, 3, 3, 3.5, 3.5, 4, 4, 4.5, 5.5];
    return svg(
      "Middle of the class",
      "Nine students on a line from 1 to 6. A box covers the middle half and a bar marks the middle student.",
      ln(x(1), 96, x(6), 96, "ex-axis"),
      ...[1, 2, 3, 4, 5, 6].map((v) => t(x(v), 118, String(v), "ex-tick")),
      rect(x(3), 52, x(4.5) - x(3), 40, "ex-box"),
      ln(x(3.5), 46, x(3.5), 98, "ex-bar"),
      ...vals.map((v, i) => dot(x(v), 72 + ((i * 7) % 3) * 6 - 6, "ex-ink", 6)),
      t(x(3.5), 36, "middle student", "ex-label"),
      t((x(3) + x(4.5)) / 2, 142, "middle half of the class", "ex-label ex-accent-text"),
    );
  },
  "paired-difference": () => {
    const rows = [
      [3, 3.8],
      [2.8, 3.5],
      [3.2, 4],
      [3.6, 4.1],
      [2.5, 3.2],
      [3.9, 3.7],
      [3.1, 3.9],
      [3.4, 3.3],
    ];
    const x = scale(2, 4.5, 60, 280);
    return svg(
      "Up or down for each student",
      "Eight students, each with a before dot and an after dot. Six went up and two went down.",
      t(60, 14, "before", "ex-label"),
      t(280, 14, "after", "ex-label"),
      ...rows.flatMap(([a, b], i) => {
        const y = 28 + i * 13;
        const up = b > a;
        return [
          ln(x(a), y, x(b), y, up ? "ex-up" : "ex-down"),
          dot(x(a), y, "ex-muted", 4),
          up ? dot(x(b), y, "ex-teal", 4.5) : sq(x(b), y, "ex-amber"),
        ];
      }),
      t(170, 146, "6 went up (circles) · 2 went down (squares)", "ex-label"),
    );
  },
  "growth-speed": () => {
    const x = scale(-2, 4);
    const ch = [-1.4, 0.2, 0.4, 0.6, 0.8, 1, 2.8];
    return svg(
      "Faster or slower than usual",
      "Seven students' yearly change as bars. A shaded band marks usual growth. One student is well above it and one is below.",
      rect(x(0), 24, x(1.2) - x(0), 92, "ex-band"),
      t((x(0) + x(1.2)) / 2, 16, "usual", "ex-label"),
      ...ch.map((c, i) => {
        const y = 30 + i * 12;
        return s("rect", {
          x: Math.min(x(0), x(c)),
          y,
          width: Math.abs(x(c) - x(0)),
          height: 8,
          rx: 3,
          class: c < -1 || c > 2 ? (c < 0 ? "ex-amber-fill" : "ex-teal-fill") : "ex-ink-fill",
        });
      }),
      t(x(-1.4) + 10, 142, "slower", "ex-label ex-accent-text"),
      t(x(2.8) - 14, 142, "faster", "ex-label ex-accent-text"),
    );
  },
  "group-gap": () => {
    const dots = (cx, ys, cls) => ys.map((y) => dot(cx + ((y * 13) % 5) * 6 - 12, y, cls, 6));
    return svg(
      "Did this group grow more?",
      "Two stacks of dots. The ticked group's dots sit higher than everyone else's, with a gap marked between the two averages.",
      ...dots(90, [44, 56, 68, 52, 76], "ex-teal"),
      ...dots(240, [74, 86, 98, 80, 104, 92], "ex-muted"),
      ln(60, 58, 120, 58, "ex-bar"),
      ln(210, 90, 270, 90, "ex-bar"),
      arrow(170, 90, 170, 60, "ex-line ex-accent"),
      t(90, 134, "your group", "ex-label"),
      t(240, 134, "everyone else", "ex-label"),
      t(196, 78, "gap", "ex-label ex-accent-text", "start"),
    );
  },
  "look-alike": () =>
    svg(
      "Groups that look alike",
      "Nine students placed by how alike their skills are. They fall into three clumps: circles, squares and triangles.",
      ...[
        [60, 50],
        [78, 62],
        [66, 74],
      ].map(([x, y]) => dot(x, y, "ex-teal", 7)),
      ...[
        [170, 96],
        [188, 108],
        [176, 120],
      ].map(([x, y]) => sq(x, y, "ex-amber")),
      ...[
        [270, 44],
        [286, 58],
        [262, 62],
      ].map(([x, y]) => tri(x, y, "ex-ink")),
      t(70, 98, "Group 1", "ex-label"),
      t(182, 142, "Group 2", "ex-label"),
      t(274, 90, "Group 3", "ex-label"),
    ),
  "move-together": () =>
    svg(
      "Skills that move together",
      "Left: dots rise together, so a strong reader is usually a strong writer. Right: dots scatter, so one skill says little about the other.",
      ln(20, 120, 150, 120, "ex-axis"),
      ln(20, 120, 20, 30, "ex-axis"),
      ln(190, 120, 320, 120, "ex-axis"),
      ln(190, 120, 190, 30, "ex-axis"),
      ...[
        [40, 104],
        [60, 92],
        [80, 80],
        [100, 70],
        [118, 56],
        [136, 46],
      ].map(([x, y]) => dot(x, y, "ex-teal", 6)),
      ...[
        [210, 60],
        [226, 104],
        [244, 48],
        [260, 92],
        [282, 70],
        [300, 108],
      ].map(([x, y]) => dot(x, y, "ex-muted", 6)),
      t(85, 144, "move together", "ex-label"),
      t(255, 144, "no clear link", "ex-label"),
    ),
  "unusual-skill": () =>
    svg(
      "One skill far from the others",
      "Four bars for one student's four skills. Three are close together and one is much lower.",
      ln(40, 64, 310, 64, "ex-dash"),
      t(318, 68, "middle", "ex-label", "start"),
      ...[
        ["Listening", 62],
        ["Speaking", 58],
        ["Reading", 64],
        ["Writing", 22],
      ].map(([n, v], i) => {
        const x = 52 + i * 66;
        return s(
          "g",
          {},
          s("rect", {
            x,
            y: 112 - v,
            width: 40,
            height: v,
            rx: 4,
            class: v < 40 ? "ex-amber-fill" : "ex-ink-fill",
          }),
          t(x + 20, 134, n, "ex-tick"),
        );
      }),
      t(184, 20, "worth a second look", "ex-label ex-accent-text"),
    ),
  "next-year-range": () => {
    const x = scale(2.5, 5, 40, 300);
    return svg(
      "Where might next year's score land?",
      "A dot for this year's score, an arrow to a likely next-year score, and a shaded band showing the range most students land in.",
      ln(x(2.5), 96, x(5), 96, "ex-axis"),
      ...[3, 3.5, 4, 4.5, 5].map((v) => t(x(v), 118, v.toFixed(1), "ex-tick")),
      rect(x(3.4), 54, x(4.6) - x(3.4), 34, "ex-band"),
      dot(x(3.2), 71, "ex-ink", 8),
      t(x(3.2), 44, "now", "ex-label"),
      arrow(x(3.3), 71, x(3.9) - 8, 71, "ex-line ex-accent"),
      s("circle", { cx: x(4), cy: 71, r: 8, class: "ex-open" }),
      t(x(4), 44, "estimate", "ex-label"),
      t(
        (x(3.4) + x(4.6)) / 2,
        142,
        "about 8 in 10 students land in this band",
        "ex-label ex-accent-text",
      ),
    );
  },
  "margin-of-error": () => {
    const x = scale(2.5, 5, 40, 300);
    const whisk = (a, y, cls) =>
      s(
        "g",
        {},
        ln(x(a - 0.35), y, x(a + 0.35), y, cls),
        ln(x(a - 0.35), y - 6, x(a - 0.35), y + 6, cls),
        ln(x(a + 0.35), y - 6, x(a + 0.35), y + 6, cls),
        dot(x(a), y, "ex-ink", 6),
      );
    return svg(
      "A score has a margin of error",
      "Two pairs of scores with their margin-of-error whiskers. In the top pair the whiskers overlap, so the change may be noise. In the bottom pair they do not overlap, so the change is real.",
      whisk(3.3, 32, "ex-bar"),
      whisk(3.7, 52, "ex-bar"),
      t(318, 46, "overlap", "ex-label ex-accent-text", "start"),
      t(30, 20, "may be noise", "ex-label", "start"),
      whisk(3, 98, "ex-bar"),
      whisk(4.4, 118, "ex-bar"),
      t(318, 112, "clear gap", "ex-label ex-accent-text", "start"),
      t(30, 86, "a real change", "ex-label", "start"),
    );
  },
  "forecast-checked": () =>
    svg(
      "Do the forecasts come true?",
      "Ten forecasts that each said 80 percent. Eight dots are filled because they came true and two are open because they did not.",
      ...Array.from({ length: 10 }, (_, i) =>
        i < 8
          ? dot(44 + i * 28, 62, "ex-teal", 10)
          : s("circle", { cx: 44 + i * 28, cy: 62, r: 10, class: "ex-open" }),
      ),
      t(170, 28, 'We said "80%" ten times', "ex-label"),
      t(170, 108, "8 of 10 came true: the 80% was honest", "ex-label ex-accent-text"),
      t(170, 134, "A model is only shown when this checks out", "ex-tick"),
    ),
  "beats-guess": () =>
    svg(
      "Does the model beat a simple guess?",
      "Two bars of average miss. The guess that nothing changes misses by more. The model misses by less. Shorter is better.",
      t(20, 44, "Guess: no change", "ex-label", "start"),
      rect(20, 52, 250, 22, "ex-muted-fill"),
      t(278, 68, "0.47", "ex-label", "start"),
      t(20, 102, "The model", "ex-label", "start"),
      rect(20, 110, 170, 22, "ex-teal-fill"),
      t(198, 126, "0.32", "ex-label", "start"),
      t(170, 18, "average miss (shorter is better)", "ex-tick"),
    ),
  "chance-of-target": () => {
    const pts = Array.from({ length: 41 }, (_, i) => {
      const v = -3 + i * 0.15;
      return [40 + ((v + 3) / 6) * 260, 108 - Math.exp(-(v * v) / 2) * 70];
    });
    const area = pts.filter(([x]) => x >= 190);
    return svg(
      "The chance of reaching a target",
      "A bell-shaped curve of where a score might land. The part to the right of the target line is shaded and labeled with the chance of reaching it.",
      s("path", {
        d: `M${area[0][0]},108 ${area.map(([x, y]) => `L${x},${y}`).join(" ")} L${area.at(-1)[0]},108 Z`,
        class: "ex-band",
      }),
      s("path", { d: `M${pts.map(([x, y]) => `${x},${y}`).join(" L")}`, class: "ex-curve" }),
      ln(40, 108, 300, 108, "ex-axis"),
      ln(190, 30, 190, 112, "ex-dash"),
      t(190, 24, "target", "ex-label"),
      t(245, 98, "chance of", "ex-label ex-accent-text"),
      t(245, 112, "reaching it", "ex-label ex-accent-text"),
      t(120, 134, "where the score might land", "ex-tick"),
    );
  },
  "real-change": () => {
    const x = scale(2.5, 5, 40, 300);
    const whisk = (a, y) =>
      s(
        "g",
        {},
        ln(x(a - 0.3), y, x(a + 0.3), y, "ex-bar"),
        ln(x(a - 0.3), y - 6, x(a - 0.3), y + 6, "ex-bar"),
        ln(x(a + 0.3), y - 6, x(a + 0.3), y + 6, "ex-bar"),
        dot(x(a), y, "ex-ink", 6),
      );
    return svg(
      "Is a change bigger than the margin of error?",
      "Last year's score and this year's score, each with a margin-of-error whisker. The whiskers do not overlap, so the change is larger than the margin of error.",
      whisk(3, 48),
      whisk(4.2, 90),
      arrow(x(3), 62, x(4.2) - 6, 80, "ex-line ex-accent"),
      t(x(3), 30, "last year", "ex-label"),
      t(x(4.2), 124, "this year", "ex-label"),
      t(300, 70, "bigger than", "ex-label ex-accent-text", "end"),
      t(300, 84, "the margin", "ex-label ex-accent-text", "end"),
    );
  },
};

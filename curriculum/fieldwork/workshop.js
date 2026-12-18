import { games } from "./quests.js";
const ink = "#213c43",
  milk = "#fff4cf",
  gold = "#ffbc37",
  wood = "#8a442b";
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const g = (x, y, s, content) => `<g transform="translate(${x} ${y}) scale(${s})">${content}</g>`;
const p = (d, c, l = "none", w = 3) =>
  `<path d="${d}" fill="${c}" stroke="${l}" stroke-width="${w}"/>`;
const o = (x, y, r, c, h = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}"/>`;
const r = (x, y, w, h, c, a = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${a}"/>`;
const t = (x, y, v, n = 27, c = ink) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${n}" font-weight="800" fill="${c}">${v}</text>`;
const grad = (id, a, b) =>
  `<linearGradient id="ws-${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const paint = (k) => "url(#ws-" + k + ")";
const sprout =
  p("M0 0Q-23 -1 -20 -19Q1 -18 0 0", "#83cc4a") +
  p("M0 0Q-4 -24 19 -23Q21 -5 0 0", "#359450") +
  p("M0 6V-4L11 -15", "none", "#22694d", 2);
function scout(color, done) {
  return g(
    120,
    265,
    1,
    p("M-53 80Q-112 55 -96 -21Q-61 -7 -54 43", ink) +
      p("M-92 -12Q-83 1 -74 11L-96 15Z", "#a1bbbf") +
      o(0, 48, 50, ink, 66) +
      o(4, 49, 34, "#a1bbbf", 49) +
      many(2, (i) => g(i ? 39 : -39, -66, 1, o(0, 0, 22, ink) + o(0, 0, 12, "#ffab92"))) +
      o(0, -27, 64, ink, 54) +
      o(0, -25, 60, "#b7c8bc", 50) +
      p("M-58 -25Q-35 -57 0 -30Q40 -56 58 -25Q45 21 0 -8Q-38 22 -58 -25", ink) +
      many(2, (i) =>
        g(
          i ? 27 : -19,
          -23,
          1,
          done
            ? p("M-8 3Q0 -10 8 3", "none", milk, 4)
            : o(0, 0, 9, milk, 12) + o(3, 2, 6, "#13252e", 8) + o(5, -1, 2, "white"),
        ),
      ) +
      o(5, 1, 24, milk, 17) +
      o(6, -6, 9, ink, 6) +
      p("M-1 4Q6 12 13 4", "none", ink) +
      p("M-51 7Q-12 36 48 9L31 35L-1 48Z", color, ink) +
      p("M-46 -67Q-15 -123 37 -77L61 -66L26 -56Z", color, ink) +
      o(-9, -91, 8, gold) +
      o(-34, 57, 15, ink) +
      g(54, done ? -21 : 48, 1, o(0, 0, 19, ink, 25) + o(0, -3, 10, "#e3b491", 12)),
  );
}
function wetland(step, draft, done) {
  const values =
    step === 0
      ? draft
          .split(",")
          .filter((x) => /^[0-4]$/.test(x))
          .map((i) => games[0].steps[0].parts.split("|")[+i])
      : step === 1
        ? [2, 3, 6, 8, 11]
        : [7, 3, 5, 9, 11, 15];
  const count = step === 2 ? 6 : 5;
  const bird =
    p("M-7 0V63L-24 65M15 0V61L2 64", "none", "#b2692f", 5) +
    o(0, -17, 51, "#bfdada", 29) +
    p("M-23 -23C-78 -92 6 -73 -51 -111", "none", milk, 20) +
    o(-53, -110, 21, milk, 14) +
    p("M-70 -114L-144 -102L-70 -106", gold) +
    p("M-57 -119L-9 -120L-38 -113", ink) +
    o(-59, -112, 4, ink) +
    p("M-18 -29Q22 -60 71 -4Q-8 5 -18 -29", "#588eaa");
  return (
    r(0, 169, 800, 231, paint("water")) +
    many(39, (i) =>
      r((i * 127) % 800, 181 + ((i * 19) % 162), 15 + (i % 4) * 14, 3, "#fff8cf77", 2),
    ) +
    many(15, (i) =>
      g(
        766 - ((i * 31) % 115),
        253 + (i % 5) * 10,
        0.7 + (i % 4) * 0.14,
        p("M0 0L-6 -123M0 0L20 -84M0 0L-28 -65", "none", "#325f49", 6) +
          r(-11, -144, 11, 40, wood, 5),
      ),
    ) +
    g(583, 165, 1, bird) +
    (done ? g(380, 198, 0.56, bird) : "") +
    o(466, 306, 321, wood, 78) +
    many(11, (i) =>
      p(
        "M" + (148 + i * 5) + " " + (275 + i * 6) + "q290 " + (79 + i) + " " + (636 - i * 10) + " -4",
        "none",
        i % 2 ? "#cd7d35" : "#e6ab55",
        6,
      ),
    ) +
    many(count, (i) =>
      g(
        470 + (i - (count - 1) / 2) * 92,
        276,
        1,
        r(-40, -45, 80, 86, ink, 14) +
          r(-37, -44, 74, 80, values[i] ? milk : "#997554", 12) +
          o(0, -32, 5, wood) +
          t(0, 19, values[i] || "·", 38),
      ),
    ) +
    (step > 0 && /^\d{1,3}$/.test(draft)
      ? r(396, 347, 148, 48, ink, 16) + t(470, 380, draft, 30, milk)
      : "")
  );
}
function kitchen(step, a, b, done) {
  return (
    many(6, (i) =>
      g(
        60 + i * 149,
        177,
        1,
        r(-14, -117, 28, 120, wood) +
          o(0, -121, 100, i % 2 ? "#27724a" : "#409453", 78) +
          many(8, (j) => o(((j * 51) % 125) - 65, -160 + ((j * 24) % 97), 17, "#ffffff18")),
      ),
    ) +
    many(3, (i) => r(0, 160 + i * 40, 800, 24, "#cc9054")) +
    [a, b]
      .map((n, i) =>
        g(
          343 + i * 293,
          215,
          1,
          r(-128, -125, 256, 223, ink, 28) +
            r(-122, -119, 244, 200, "#fff3d5", 25) +
            r(-116, -112, 232, 185, "#ffda91", 22) +
            many(done ? 0 : n, (j) =>
              g(
                -73 + (j % 3) * 73,
                37 - Math.floor(j / 3) * 59,
                0.94,
                o(0, 17, 25, "#a3573433", 7) +
                  (i === 0
                    ? p(
                        "M0 -28C-13 -28 -10 -17 -20 -5C-43 29 41 29 20 -5C10 -18 13 -28 0 -28",
                        step === 2 ? "#993948" : "#b1d43a",
                        ink,
                      )
                    : o(0, -4, 24, step === 2 ? "#d84132" : "#913349")) +
                  o(-9, -7, 5, "#ffffff88", 8) +
                  p("M0 -22L2 -34", "none", wood, 4) +
                  p("M2 -28Q6 -45 20 -34Q17 -24 2 -28", "#248554"),
              ),
            ) +
            (done
              ? g(
                  0,
                  -25,
                  1.35,
                  r(-38, -60, 76, 105, "#aa324c", 17) +
                    r(-43, -69, 86, 20, gold, 7) +
                    o(0, -8, 23, milk) +
                    g(0, -4, 0.7, sprout),
                )
              : "") +
            r(-118, 62, 236, 64, ink, 15) +
            t(
              0,
              105,
              done
                ? i
                  ? "Packed"
                  : "Preserved"
                : ["Pears", "Plums", "Figs", "Apples"][(step === 2 ? 2 : 0) + i] + " × " + n,
              29,
              milk,
            ),
        ),
      )
      .join("") +
    (done
      ? g(
          490,
          285,
          1,
          r(-38, -60, 76, 105, "#aa324c", 17) +
            r(-43, -69, 86, 20, gold, 7) +
            o(0, -8, 23, milk) +
            g(0, -4, 0.7, sprout),
        )
      : "")
  );
}
function market(step, draft, done) {
  const lamp = step === 2;
  const amount = /^\d{1,2}$/.test(draft) ? Number(draft) : 0;
  return (
    r(0, 168, 800, 170, paint("water")) +
    many(8, (i) => r(5 + i * 105, 190 + (i % 3) * 12, 78, 4, "#ffe59070", 2)) +
    r(65, 0, 18, 272, wood) +
    r(732, 0, 18, 272, wood) +
    many(12, (i) => g(i * 67, 0, 1, p("M0 0H68V44Q34 89 0 44Z", i % 2 ? "#ffebbd" : "#da4845"))) +
    g(
      315,
      185,
      1,
      lamp
        ? o(0, 0, 94, "#ffdc613a") +
            r(-41, -59, 82, 109, ink, 32) +
            r(-31, -50, 62, 89, done ? "#fff8a0" : gold, 24) +
            p("M-54 -51L0 -97L54 -51ZM-47 62H47L32 36H-32Z", ink)
        : p("M0 -95V53", "none", ink, 7) +
            p("M-8 -85L-97 24H-8ZM9 -58L78 24H9Z", done ? gold : milk, ink) +
            p("M-100 34H89L60 64H-60Z", wood, ink),
    ) +
    r(194, 263, 238, 61, ink, 10) +
    t(313, 302, lamp ? "60 · 15% off" : "40 · 25% off", 28, milk) +
    r(454, 80, 265, 247, ink, 28) +
    r(464, 92, 245, 178, "#426271", 20) +
    (done ? p("M537 176L573 210L640 140", "none", gold, 18) : "") +
    many(done ? 0 : amount, (i) =>
      g(
        483 + (i % 10) * 23,
        255 - Math.floor(i / 10) * 17,
        1,
        o(0, 0, 11, "#a85a1c", 8) + o(0, -3, 10, gold, 7) + o(-2, -5, 5, "#fff6a2", 3),
      ),
    ) +
    t(
      587,
      306,
      done
        ? step === 0
          ? "Savings set aside"
          : "Purchase complete"
        : (step === 0 ? "Save " : "Pay ") +
            (draft === "" ? "…" : /^\d{1,2}$/.test(draft) ? amount : "?"),
      done ? 22 : 29,
      milk,
    )
  );
}
function garden(width, height, step, done) {
  const [left, rows] = [
    [0, 0],
    [4, 3],
    [3, 2],
  ][step];
  const a = done ? 5 : width,
    b = done ? 4 : height;
  const size = Math.min(58, 468 / (left + a || 1), 256 / (Math.max(b, rows) || 1));
  const origin = 454 - ((left + a) * size) / 2;
  function bed(x, w, h, color) {
    return many(w * h, (i) =>
      g(
        x + (i % w) * size,
        298 - (1 + Math.floor(i / w)) * size,
        size / 60,
        r(0, 0, 60, 60, milk) +
          r(2, 2, 56, 56, color) +
          g(30, 36, 1, sprout) +
          (done ? o(30, 18, 10, gold) + o(30, 18, 4, wood) : ""),
      ),
    );
  }
  return (
    p("M85 103L415 -62L785 102V398H85Z", "#ceffdf6b", "#276669", 12) +
    many(9, (i) => r(92 + i * 85, 94, 6, 248, "#337665")) +
    r(83, 90, 705, 9, "#337665") +
    many(6, (i) =>
      g(i % 2 ? 746 : 48, 130 + i * 50, 1, r(-39, 0, 78, 52, "#cf6537", 11) + g(0, 0, 2, sprout)),
    ) +
    r(189, 15, 530, 354, wood, 22) +
    r(199, 25, 510, 334, "#593d35", 14) +
    many(80, (i) => o(211 + ((i * 117) % 488), 40 + ((i * 37) % 298), 3, "#98664a")) +
    bed(origin, left, rows, "#317784") +
    bed(origin + left * size, a, b, "#bd7746") +
    r(212, 310, 484, 44, ink, 13) +
    t(454, 340, (left ? left + " × " + rows + "  +  " : "") + a + " × " + b + "   (m²)", 27, milk)
  );
}
export function workshop(unit, step, draft, phase) {
  const index = Number(unit) - 2;
  const palette = [
    ["#86c9d4", "#ffda98", "#ef7045"],
    ["#5fb399", "#fae893", "#ffae25"],
    ["#ee906a", "#ffca76", "#2fb7ac"],
    ["#66b5da", "#e7ffd5", "#ffc233"],
  ][index];
  if (!palette) return "";
  const [sky, haze, accent] = palette;
  const done = ["craft", "place", "end"].includes(phase);
  const raw = phase === "work" ? String(draft ?? "") : "";
  const [a, b] = /^\d \d$/.test(raw) ? raw.split(" ").map(Number) : [0, 0];
  const stage = phase === "end" ? 2 : Math.max(0, Math.min((step || 0) - (done ? 1 : 0), 2));
  return `<svg aria-hidden="true" viewBox="0 0 800 400" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg">
 <defs>${grad("sky", sky, haze)}${grad("water", "#69c4c1", "#176077")}${grad("counter", "#d78b49", "#925030")}</defs>
 ${r(0, 0, 800, 400, paint("sky"))}${o(313, 96, 84, "#fff7c43b")}${o(313, 96, 53, milk)}
 ${many(11, (i) => o(i * 83, 194, 103, i % 2 ? "#5a9577" : "#77aa83", 47 + ((i * 39) % 65)))}
 ${index === 0 ? "" : r(0, 229, 800, 171, paint("counter")) + many(9, (i) => r(i * 93, 231, 4, 169, "#87492966"))}
 ${[() => wetland(stage, raw, done), () => kitchen(stage, a, b, done), () => market(stage, raw, done), () => garden(a, b, stage, phase === "end")][index]()}
 ${scout(accent, done)}
 ${many(10, (i) => g(i < 5 ? i * 35 : 800 - (i - 5) * 24, 408, 1.4 + (i % 4) * 0.6, sprout))}
 ${done ? many(20, (i) => g(24 + ((i * 173) % 759), 17 + ((i * 53) % 154), 0.5 + (i % 4) * 0.3, p("M0 -15L4 -3L13 0L3 4L0 15L-4 3L-13 0L-4 -3Z", milk))) : ""}
 </svg>`;
}

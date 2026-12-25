import { choice, game, panel as P, story } from "./panel.js";

export default {
  id: "lighthouse",
  title: "The Seventh Light",
  theme: "Tikkun Olam (repairing the world)",
  blurb: "A storm is coming, the network is one core short, and turtles are hatching on the beach.",
  core: "#5ee6ff",
  coreName: "Seventh Core",
  gadget: ["The Network", "Every light, shared."],
  mission: "Design a lighthouse in the Workshop. Then show someone what each color is for.",
  cover: { bg: "hill", actors: [["ezra", 290, "cross", "grin", 0.8], ["dovy", 110, "ready", "focus", 0.82]], props: [["lighthouse", 205, 190, 0.9]] },
  pages: [
    story(
      P("beach", "Early summer. Storm in thirty hours.", [["noa", 90, "point", "focus"], ["dovy", 200, "cross", "focus"], ["ezra", 310, "stand", "focus"]],
        [["noa", "Gold says the seventh core is in the old lighthouse."], ["ezra", "Across the inlet. With the bridge out."]], { shape: "wide" }),
      P("beach", "One more problem, about four inches long.", [["turtle", 200, "stand"]], [["turtle", "..."]], { shot: "low" }),
      P("beach", null, [["dovy", 205, "stand", "focus"]], [["dovy", "Hatchlings follow light. Point ours the wrong way and they walk inland."]], { shot: "close" }),
      P("beach", null, [["ezra", 100, "stand", "wary"], ["dovy", 300, "stand", "focus"]],
        [["ezra", "So: no bridge, no bright lights, and a clock."], ["dovy", "Bridge first. We build."]]),
    ),
    game("Rebuild the crossing", "Last bridge. Longest one.",
      [
        { game: "beams", span: 18, pillars: [4, 10, 13], beams: [4, 6, 3, 5, 2, 7], hints: ["4, then 6, gets you to 10."] },
        { game: "beams", span: 24, pillars: [3, 7, 12, 14, 20], beams: [3, 4, 5, 2, 6, 4, 7, 9, 3], hints: ["One long beam may skip a pillar."] },
      ],
      "You are across."),
    game("Wake the lamp", "Light the lens nodes ◎ without sweeping the turtle nests.",
      [
        { game: "laser", avoid: "turtle nest", map: [">/....", ".T.XX.", ".\\..\\.", "......", "...XT.", ".T..\\."], hints: ["Follow the lit path to where it goes wrong, and turn the last mirror it touched.", "Set one mirror at a time, starting from the one nearest the arrow."] },
        { game: "laser", avoid: "turtle nest", map: [">\\.T/..", "X.....X", ".T.....", "X..\\\\.X", ".......", "./T\\...", "......."], hints: ["Follow the lit path to where it goes wrong, and turn the last mirror it touched.", "Set one mirror at a time, starting from the one nearest the arrow."] },
      ],
      "The lens glows. The nests stay dark."),
    story(
      P("hill", "The core cradle has two locks, side by side. Built for two people.", [["dovy", 120, "work", "focus"], ["ezra", 290, "work", "focus"]],
        [["ezra", "Ruth and Gold."], ["dovy", "Us, today."]], { shape: "wide" }),
      P("hill", "Top of the lighthouse.", [["noa", 205, "point", "wow"]],
        [["noa", "Clouds are stacking up offshore. Whatever you are doing, do it now."]], { shot: "close" }),
    ),
    game("Two keys", "You take the code. Ezra takes the cipher.",
      [
        { game: "lock", symbols: ["★", "▲", "●", "■", "◆", "☾"], code: ["▲", "◆", "★", "☾", "■"], hints: ["The circle is not used.", "No symbol repeats."] },
        { game: "cipher", mode: "shift", answer: "LIGHT IS FOR EVERY WINDOW", shift: 11, hints: ["The second word is two letters.", "Turn until it starts with LIGHT."] },
      ],
      "Two clicks, at the same moment."),
    game("Last flight", "Chip carries the core up the tower: keys first, then 1, 2, 3 in order.",
      [{ game: "drone", jump: true, map: ["S..#...", ".#.#.#k", ".#...#.", ".####D#", ".1.#..2", "##.#.##", "3..#..G"], slots: 15, hints: ["The key is top right.", "Number 1 is down the left side."] }],
      "The Seventh Core locks in. East side, west side, every window."),
    choice("b7", "Who runs it now?", "Gold and Ruth say the network is yours.", [
      ["You and Ezra, together.", "Ezra pretends he has something in his eye.", "two"],
      ["The whole neighborhood, with a sign-up sheet.", "Forty names by Friday. Noa runs the meetings. Strictly.", "all"],
    ]),
    story(
      P("night", "The storm hits. Every window stays lit.", [["gold", 70, "stand", "grin"], ["noa", 200, "up", "grin"], ["ora", 330, "stand", "grin"]],
        [["noa", "Fourth floor, east building: lights on!"]], { shape: "wide" }),
      P("night", "Ruth and Gold, on the phone, arguing happily about wire.", [["gold", 205, "stand", "grin"]],
        [["gold", "No, you were right. Yes, I will write it down."]], { shot: "close" }),
      P("hill", "You do not have to finish the whole job. You may not walk away from it either.", [["dovy", 130, "stand", "focus"], ["ezra", 290, "stand", "focus"]],
        [["ezra", "Pirkei Avot?"], ["dovy", "Page one of the manual."]], { shape: "wide" }),
      P("beach", "Down on the sand, one very small hero reaches the water.", [["turtle", 200, "stand"]], [], { sfx: "SPLASH!" }),
    ),
  ],
};

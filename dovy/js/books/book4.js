import { choice, game, panel as P, story } from "./panel.js";

export default {
  id: "maccabee",
  title: "The Oil Protocol",
  theme: "Chanukah",
  blurb: "Under the library is a vault nobody has opened in forty years. Somebody just did.",
  core: "#b487ff",
  coreName: "Violet Core",
  gadget: ["Night Visor", "Read a room in the dark."],
  mission: "Build a PRETEND hanukkiah in the Workshop: eight lights level, one helper taller. Never use real fire for builds.",
  cover: { bg: "vault", actors: [["dovy", 130, "ready", "focus", 0.82], ["static", 310, "cross", "focus", 0.82]], props: [["hanukkiah", 215, 246, 0.7, 4]] },
  pages: [
    story(
      P("library", "Chanukah, night four. Ora locks the library and moves a rug.", [["ora", 110, "point", "focus"], ["dovy", 300, "stand", "wow"]],
        [["ora", "Every good library has a basement. Ours has a second one."]], { shape: "wide" }),
      P("library", null, [["ora", 205, "stand", "focus"]], [["ora", "The Maccabees had one small jar of oil and lit it anyway. Keep that in mind down there."]], { shot: "close" }),
      P("vault", "The stairs end in the dark.", [["dovy", 110, "stand", "wary"], ["chip", 300, "stand"]],
        [["dovy", "Somebody has rearranged the mirrors."]]),
    ),
    game("One jar of light", "There is only enough power for one beam. Make it count.",
      [
        { game: "laser", map: [">T../", "..\\.\\", ".#...", "..T..", "...#."], hints: ["Follow the lit path to where it goes wrong, and turn the last mirror it touched.", "Set one mirror at a time, starting from the one nearest the arrow."] },
        { game: "laser", map: [">.T/.T", "..#..T", "......", "......", "..#/\\.", "....\\/"], hints: ["Follow the lit path to where it goes wrong, and turn the last mirror it touched.", "Set one mirror at a time, starting from the one nearest the arrow."] },
      ],
      "The vault wakes up. Old consoles, older dust."),
    story(
      P("vault", null, [["static", 205, "cross", "focus"]], [["static", "You came. I almost respect that."]], { shot: "low" }),
      P("vault", null, [["dovy", 110, "stand", "focus"], ["static", 300, "stand", "focus"]],
        [["dovy", "Why the cores? You could just ask."], ["static", "Somebody did ask. A long time ago. Ask your Mr. Gold what he said."]], { shape: "wide" }),
      P("vault", "A blast door drops between you.", [["dovy", 205, "up", "wow"]], [], { sfx: "SLAM!", speed: true }),
    ),
    game("The blast door", "Light the pretend hanukkiah on the control panel: night four.",
      [{ game: "menorah", night: 4, hints: ["Four candles fill the four holders on the right.", "Light the newest first: the leftmost of the four."] }],
      "The door reads the pattern and lifts.", { expert: { game: "menorah", night: 8, ask: "The eighth night. All of it, in order.", hints: ["Place from the right. Light from the left."] } }),
    story(
      P("vault", "Static is gone. The core sits behind one last lock.", [["dovy", 120, "work", "focus"], ["noa", 290, "stand", "focus"]],
        [["noa", "Five symbols this time, and repeats are possible. Think before you tap."]], { shape: "wide" }),
    ),
    game("The old lock", "Each try tells you something. Use it.",
      [
        { game: "lock", symbols: ["★", "▲", "●", "■", "◆"], code: ["■", "●", "■", "★"], hints: ["One symbol appears twice.", "The triangle is not in it."] },
        { game: "lock", symbols: ["★", "▲", "●", "■", "◆", "☾"], code: ["☾", "▲", "★", "◆", "●"], ask: "Inner lock: five dials, no repeats.", hints: ["The square is not used.", "The moon is first."] },
      ],
      "The Violet Core drops into your glove, along with a folded letter."),
    choice("b4", "The letter", "It is addressed to Mr. Gold, forty years old, never opened.", [
      ["Take it to him unopened.", "It is his mail. He reads it alone, then calls you in.", "sealed"],
      ["Ask him before anyone opens anything.", "He looks at the handwriting for a long time and says, “Read it to me.”", "ask"],
    ]),
    story(
      P("dining", null, [["gold", 205, "stand", "sad"]], [["gold", "You did not even peek. Thank you. Now sit, I will read it out."]], { shot: "close", when: ["b4", "sealed"] }),
      P("dining", null, [["gold", 205, "stand", "focus"]], [["gold", "Nobody has asked me about Ruth in forty years. You did. Listen."]], { shot: "close", when: ["b4", "ask"] }),
      P("dining", "The letter is from Ruth.", [["gold", 205, "stand", "sad"]],
        [["gold", "She asked me to run the network east, to the apartments. I said there was no money. That was not the whole truth. I wanted it finished my way."]], { shot: "close" }),
      P("library", null, [["ora", 90, "stand", "grin"], ["dovy", 290, "stand", "focus"]],
        [["ora", "Forty years is a long time to leave a letter closed."], ["dovy", "He is opening it now."]]),
      P("night", "Latkes can wait ten minutes. Then they cannot.", [["gold", 60, "stand", "grin"], ["dovy", 170, "stand", "grin"], ["noa", 320, "stand", "grin"]],
        [["noa", "So Static is Ruth's... what?"], ["dovy", "Purim might tell us. Everyone wears a mask."]], { shape: "wide", props: [["hanukkiah", 250, 240, 0.8, 4]] }),
    ),
  ],
};

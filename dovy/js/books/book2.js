import { choice, game, panel as P, story } from "./panel.js";

export default {
  id: "shofar",
  title: "Dead Air",
  theme: "Rosh Hashanah",
  blurb: "Static is broadcasting from the old radio tower, and somehow knows your plans before you do.",
  core: "#6fb7ff",
  coreName: "Blue Core",
  gadget: ["Dash Boots", "Chip can now hop over a wall."],
  mission: "In the Workshop, design a radio tower as tall as the board allows, with a base wider than the top.",
  cover: { bg: "shul", actors: [["noa", 300, "cross", "wary", 0.8], ["dovy", 130, "ready", "focus", 0.82]] },
  pages: [
    story(
      P("shul", "Elul. The last weeks before Rosh Hashanah.", [["gold", 100, "up", "focus"], ["dovy", 300, "stand", "focus"]],
        [["gold", "Every weekday morning in Elul, we blow the shofar. It means: wake up. Check yourself."], ["dovy", "I am awake. Barely."]], { shape: "wide", sfx: "TEKIAH!", props: [["shofar", 135, 80, 1.1]] }),
      P("night", "That night, the radio tower starts talking.", [["static", 200, "up", "focus"]],
        [["static", "Dovy goes north at seven. Dovy takes the drone. Am I close?"]], { shot: "low" }),
      P("hq", null, [["dovy", 200, "cross", "wary"]], [["dovy", "Only one other person knew that plan."]], { shot: "close" }),
      P("hq", null, [["noa", 110, "stand", "sad"], ["dovy", 290, "point", "wary"]],
        [["dovy", "You told him."], ["noa", "Wow. Okay. Find your own way up the tower."]], { shape: "wide" }),
    ),
    game("Catch the frequency", "The tower only opens for the right calls. Memorize, hide, send.",
      [
        { game: "signal", pattern: ["Tekiah", "Shevarim", "Teruah", "Tekiah"], hints: ["Say the names out loud as a list.", "It starts and ends with the long sound."] },
        { game: "signal", pattern: ["Tekiah", "Shevarim", "Tekiah", "Tekiah", "Teruah", "Tekiah"], hints: ["Break it into two groups of three."] },
        { game: "signal", pattern: ["Tekiah", "Teruah", "Shevarim", "Tekiah", "Shevarim", "Teruah", "Tekiah Gedolah"], hints: ["It ends with the longest call, Tekiah Gedolah."] },
      ],
      "The tower door slides open with a groan."),
    story(
      P("vault", "Inside, the stairs are gone. So is Noa.", [["dovy", 110, "stand", "sad"], ["chip", 300, "stand"]],
        [["dovy", "She would have had this solved already."]], { shape: "wide" }),
    ),
    game("Bridge the shaft", "Lay beams across the gap. Joints hold only where there is a pillar.",
      [
        { game: "beams", span: 10, pillars: [3, 7], beams: [4, 3, 3, 2, 4], hints: ["The first beam has to end exactly on a pillar.", "Start with a 3."] },
        { game: "beams", span: 15, pillars: [4, 6, 11], beams: [2, 5, 4, 4, 6, 3], hints: ["Work out the distances between pillars first.", "You can pass over a pillar with one long beam."] },
      ],
      "The cart rolls across without a wobble."),
    story(
      P("hq", "Halfway up: a relay box with a tiny microphone taped inside.", [["dovy", 110, "work", "wow"], ["chip", 300, "stand"]],
        [["dovy", "He was listening. All week. It was never Noa."]], { shape: "wide" }),
      P("hq", null, [["dovy", 205, "stand", "sad"]], [["dovy", "I blamed her without checking."]], { shot: "close" }),
    ),
    choice("b2", "Make it right", "Elul is for fixing things with people. When?", [
      ["Call Noa now, before climbing higher.", "It is an awkward call. You say exactly what you did wrong, with no excuses.", "now"],
      ["Grab the core, then walk to her door.", "You want to say it face to face. That counts too, as long as you really do it.", "after"],
    ]),
    story(
      P("night", "She picks up on the fifth ring.", [["noa", 205, "stand", "wary"]], [["noa", "I am listening."], ["noa", "...Okay. That was a real apology. I am on my way."]], { shot: "close", when: ["b2", "now"] }),
      P("vault", "The relay room.", [["dovy", 130, "work", "focus"], ["chip", 300, "stand"]],
        [["dovy", "First the core. Then the harder part."]], { shape: "wide", when: ["b2", "after"] }),
      P("vault", "A coded panel guards the core.", [["chip", 120, "stand"], ["dovy", 290, "point", "focus"]],
        [["dovy", "Atbash. An old Hebrew trick: first letter swaps with last."]], { shape: "wide" }),
    ),
    game("Mirror alphabet", "Decode Static's lock screen.",
      [{ game: "cipher", mode: "atbash", answer: "WAIT FOR THE STORM", hints: ["Z means A, and A means Z.", "The first word is WAIT."] }],
      "WAIT FOR THE STORM. It is hurricane season."),
    story(
      P("street", "Morning.", [["noa", 120, "cross", "grin"], ["dovy", 290, "stand", "grin"]],
        [["noa", "For the record, I would have had that bridge in two tries."], ["dovy", "For the record, I believe you."]], { shape: "wide", when: ["b2", "now"] }),
      P("street", "Noa's porch.", [["dovy", 120, "stand", "sad"], ["noa", 290, "cross", "focus"]],
        [["dovy", "I said you did it. I did not check. I am sorry."], ["noa", "Thank you. Next time, ask me first."]], { shape: "wide", when: ["b2", "after"] }),
      P("shul", "Rosh Hashanah is days away.", [["gold", 90, "up", "focus"], ["dovy", 200, "stand", "grin"], ["noa", 310, "stand", "grin"]],
        [["gold", "A clean slate. Use it."]], { sfx: "TEKIAH GEDOLAH!" }),
      P("night", null, [["static", 200, "cross"]], [["static", "You made up. Sweet. Sukkot week brings wind. Hope your roof holds."]], { shot: "close" }),
    ),
  ],
};

import { choice, game, panel as P, story } from "./panel.js";

export default {
  id: "purim",
  title: "Masks",
  theme: "Purim",
  blurb: "The whole neighborhood is in costume. Static could be anyone, and is standing very close.",
  core: "#ff6fae",
  coreName: "Rose Core",
  gadget: ["Truth File", "Evidence that holds up."],
  mission: "Design a mask in the Workshop that is a perfect mirror image, left and right.",
  cover: { bg: "palace", actors: [["static", 300, "cross", "focus", 0.82], ["dovy", 120, "point", "focus", 0.82]] },
  pages: [
    story(
      P("palace", "Purim carnival. The Megillah has been read. The groggers have done their damage.", [["dovy", 110, "cross", "focus"], ["noa", 300, "up", "grin"]],
        [["noa", "You came as yourself."], ["dovy", "It is a very convincing costume."]], { shape: "wide" }),
      P("palace", "Ora narrates the puppet show.", [["esther", 205, "stand", "focus"]],
        [["esther", "I kept who I was a secret, until speaking up mattered more than staying safe."]], { shot: "low" }),
      P("palace", null, [["dovy", 205, "stand", "wary"]], [["dovy", "Somewhere in this room, Static is listening to that."]], { shot: "close" }),
    ),
    game("Find the tell", "Three things connect to Static. Prove it, do not guess it.",
      [{ game: "hunt", alt: "A crowded Purim carnival hall",
        scene: { bg: "palace", actors: [["mordechai", 70, "stand", "grin", 0.6], ["static", 210, "stand", "focus", 0.55], ["esther", 330, "stand", "grin", 0.6]], props: [["basket", 135, 244, 1], ["scroll", 275, 244, 0.9]] },
        spots: [
          { x: 18, y: 55, name: "the man with the beard", text: "Mordechai, played by the man from the hardware store. Not him." },
          { x: 52, y: 62, name: "the hooded guest", text: "Purple hood, with one torn thread at the seam.", clue: "The torn thread matches." },
          { x: 34, y: 88, name: "the gift basket", text: "Mishloach manot with a tag: “For Mr. Gold. From E.”", clue: "A gift tag signed E." },
          { x: 69, y: 88, name: "the sign-in scroll", text: "The guest list. One name is new this year: Ezra, table three.", clue: "A new name: Ezra." },
          { x: 82, y: 55, name: "the queen", text: "Your neighbor in a paper crown. Definitely not." },
        ] }],
      "E. Ezra. Now you know."),
    story(
      P("night", "Static bolts for the roof.", [["static", 205, "run", "focus"]], [["static", "Catch me, then."]], { speed: true, sfx: "DASH!" }),
      P("night", null, [["dovy", 100, "run", "focus"], ["noa", 300, "run", "focus"]],
        [["noa", "Roof door. If he gets through it, we lose him."], ["dovy", "Then Chip gets there first."]]),
    ),
    game("Cut him off", "Get Chip to the roof door first. Collect every key on the way.",
      [
        { game: "drone", jump: true, map: ["S...#..", ".##.#k.", ".#..#..", ".#.##.#", "...D..G"], slots: 5, hints: ["The key is high on the right.", "A hop can clear one wall."] },
        { game: "drone", jump: true, map: ["S.#....", "..#.##.", "k.#.#k.", "###.#..", "..D.###", ".##...G"], slots: 8, hints: ["Two keys before the door opens.", "Start with the one on the left."] },
      ],
      "Chip drops in front of the door. Nowhere left to run."),
    story(
      P("night", null, [["ezra", 205, "stand", "sad"]], [["ezra", "Fine. You win. Happy Purim."]], { shot: "close" }),
      P("night", "Under the mask: a kid. Ruth's grandson.", [["dovy", 110, "cross", "focus"], ["ezra", 300, "stand", "sad"]],
        [["ezra", "Last hurricane, your block stayed lit. My grandma's building was dark for nine days. She is on the fourth floor. No elevator."]], { shape: "wide" }),
    ),
    game("His last message", "Ezra hands you the note he never sent.",
      [{ game: "cipher", mode: "atbash", answer: "NO ONE WOULD LISTEN", hints: ["The first word is NO.", "M and N swap."] }],
      "NO ONE WOULD LISTEN."),
    choice("b5", "What now?", "He stole the cores. He also had a point.", [
      ["Offer to fix the network together.", "Ezra stares at you like it is a trick. It is not.", "team"],
      ["Make him return the cores first.", "He hands back one, the Rose Core. “The rest are already wired in. That is the problem.”", "return"],
    ]),
    story(
      P("street", null, [["ezra", 120, "cross", "wary"], ["dovy", 290, "stand", "focus"]],
        [["ezra", "Why would you help me?"], ["dovy", "Because she is on the fourth floor."]], { shape: "wide", when: ["b5", "team"] }),
      P("street", null, [["ezra", 120, "stand", "sad"], ["dovy", 290, "cross", "focus"]],
        [["ezra", "If I unplug them all at once, her building goes dark again."], ["dovy", "Then we do not unplug. We finish the job."]], { shape: "wide", when: ["b5", "return"] }),
      P("night", "Weeks later, almost Passover. Your phone buzzes at midnight.", [["ezra", 205, "stand", "wow"]],
        [["ezra", "Dovy. My rig locked me in. I tried to fix it alone."]], { shot: "close" }),
    ),
  ],
};

import { choice, game, panel as P, story } from "./panel.js";

export default {
  id: "freedom",
  title: "Lockdown",
  theme: "Passover",
  blurb: "Ezra is trapped behind his own security system, and the Seder is tomorrow night.",
  core: "#ff8a3d",
  coreName: "Orange Core",
  gadget: ["Master Key", "No door stays shut."],
  mission: "In the Workshop, draw a route from a locked door to the open sea.",
  cover: { bg: "sea", actors: [["ezra", 290, "stand", "wow", 0.8], ["dovy", 120, "ready", "focus", 0.82]] },
  pages: [
    story(
      P("night", "The night before Passover. Most houses are hunting for chametz.", [["dovy", 110, "run", "focus"], ["noa", 300, "run", "focus"]],
        [["noa", "The last core he took, wired into a homemade box. What could go wrong?"]], { shape: "wide", speed: true }),
      P("vault", "Ezra's workshop. The door has sealed itself.", [["ezra", 205, "cross", "sad"]],
        [["ezra", "Go ahead. Say you told me so."]], { shot: "low" }),
      P("vault", null, [["dovy", 205, "stand", "grin"]], [["dovy", "Later, maybe. Where is the override?"]], { shot: "close" }),
    ),
    game("Override", "Ezra set the code, then forgot it under pressure.",
      [{ game: "lock", symbols: ["★", "▲", "●", "■", "◆", "☾"], code: ["◆", "☾", "●", "★"], hints: ["Ezra says: no square, no triangle.", "No symbol repeats."] }],
      "The outer door grinds open. There is a second door. Of course."),
    game("Melt the latch", "Bend the cutting beam to every latch ◎. Do NOT touch the battery stacks.",
      [
        { game: "laser", avoid: "battery stack", avoidMark: "🔋", map: [">T.\\..", "......", "..T../", ".X....", "..X/.\\", "......"], hints: ["Follow the lit path to where it goes wrong, and turn the last mirror it touched.", "Set one mirror at a time, starting from the one nearest the arrow."] },
        { game: "laser", avoid: "battery stack", avoidMark: "🔋", map: [">T./T.", "..X...", "......", "./.\\..", "......", "X\\..\\X"], hints: ["Follow the lit path to where it goes wrong, and turn the last mirror it touched.", "Set one mirror at a time, starting from the one nearest the arrow."] },
      ],
      "The latch glows, sags and drops."),
    story(
      P("vault", "Halfway out, the floor panels retract.", [["dovy", 110, "up", "wow"], ["ezra", 300, "up", "wow"]], [], { speed: true, sfx: "CLANK!" }),
      P("vault", null, [["ezra", 205, "stand", "sad"]], [["ezra", "I built that trap for you. Back in the fall. Sorry."]], { shot: "close" }),
      P("vault", "Below: a three-floor drop. Above: one exit.", [["dovy", 110, "cross", "focus"], ["ezra", 300, "point", "wary"]],
        [["ezra", "Spare beams. Do not ask why I own them."]], { shape: "wide" }),
    ),
    game("Cross the gap", "Three floors is a long way down. Build it right.",
      [
        { game: "beams", span: 14, pillars: [6, 9], beams: [6, 3, 5, 4, 4, 2], hints: ["The pillar at 6 is your first target.", "After 9 you need exactly 5."] },
        { game: "beams", span: 21, pillars: [5, 8, 12, 18], beams: [5, 3, 4, 6, 3, 2, 7, 4], hints: ["Gaps between pillars: 5, 3, 4, 6, 3."] },
      ],
      "Both of you, one very nervous crossing."),
    choice("b6", "Tomorrow night", "Ezra's grandma is in the hospital for a few days. He has nowhere to be for the Seder.", [
      ["Invite him to yours.", "“Let all who are hungry come and eat.” You are about to say those words anyway.", "invite"],
      ["Ask Mr. Gold to invite him.", "Gold is on the phone before you finish the sentence. To Ezra, then to Ruth.", "gold"],
    ]),
    story(
      P("night", null, [["ezra", 205, "stand", "wow"]], [["ezra", "You are inviting me? After the trap? ...What time."]], { shot: "close", when: ["b6", "invite"] }),
      P("night", null, [["gold", 205, "stand", "grin"]], [["gold", "Done. He is coming, and Ruth says bring horseradish."]], { shot: "close", when: ["b6", "gold"] }),
      P("dining", "Seder night. Every gadget is off.", [["dovyHome", 60, "stand", "grin"], ["ezraHome", 170, "stand", "grin"], ["gold", 340, "stand", "grin"]],
        [["ezraHome", "Why is this night different?"], ["dovyHome", "You are asking the question this year."]], { shape: "wide", props: [["table", 215, 250], ["matzah", 230, 194], ["cup", 275, 194]] }),
      P("desert", "Maggid. Leaving Egypt, as if you were there yourself.", [["dovy", 200, "run", "focus"]],
        [["dovy", "Freedom is not just getting out. It is who you bring."]], { sfx: "ONWARD!", speed: true }),
      P("dining", "Somewhere between the soup and dessert.", [["gold", 205, "stand", "sad"]],
        [["gold", "Tell your grandmother she was right. I will tell her myself, but tell her."]], { shot: "close" }),
      P("night", "After the holiday, the weather report turns ugly.", [["ezra", 110, "cross", "wary"], ["dovy", 300, "stand", "focus"]],
        [["ezra", "Big storm, early season. Six cores is not enough."], ["dovy", "Then we find the seventh."]], { shape: "wide" }),
    ),
  ],
};

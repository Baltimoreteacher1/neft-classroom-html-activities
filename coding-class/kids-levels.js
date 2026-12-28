/* Level data for the Little Coders games. Pure data, shared by the page and the node test.
   Walk maps: H hero, G goal, # wall, K thing to pick up, . empty.
   Blocks: U D L R are one step. R2 / R3 (and so on) repeat that step. */
(function (root) {
  "use strict";

  const walk = (say, map, blocks, sol, extra) => ({
    type: "walk",
    say,
    map,
    blocks: blocks.split(" "),
    sol: sol.split(" "),
    ...extra,
  });
  const copy = (say, blocks, target) => ({
    type: "copy",
    say,
    blocks: blocks.split(" "),
    target: target.split(" "),
    sol: target.split(" "),
  });
  const pattern = (say, row, options, answer) => ({
    type: "pattern",
    say,
    row: row.split(" "),
    options: options.split(" "),
    answer,
  });
  const rule = (say, rules, rounds) => ({
    type: "rule",
    say,
    rules,
    rounds: rounds.map(([item, answer]) => ({ item, answer })),
  });
  const free = (say, blocks, min) => ({ type: "free", say, blocks: blocks.split(" "), min });

  const WEEKS = [
    {
      title: "Pizza Path",
      icon: "🍕",
      hero: "🐶",
      goal: "🍕",
      idea: "Steps in order",
      levels: [
        walk("Get the dog to the pizza. Tap the arrow. Then tap GO.", ["H.G"], "R", "R R"),
        walk("Walk to the pizza.", ["H..G"], "R L", "R R R"),
        walk("Walk down to the pizza.", ["H", ".", "G"], "U D", "D D"),
        walk("Go over, then down.", ["H..", "..G"], "R D", "R R D"),
        walk("Find a way to the pizza.", ["..G", "...", "H.."], "U R L", "U U R R"),
      ],
    },
    {
      title: "Monster Dance",
      icon: "👹",
      hero: "👹",
      idea: "Copy the moves",
      levels: [
        copy("Make the monster jump!", "jump", "jump"),
        copy("Jump, then spin.", "jump spin", "jump spin"),
        copy("Copy the dance.", "jump spin shake", "shake jump spin"),
        copy("Copy the dance.", "jump spin shake grow", "grow grow spin jump"),
        copy("The big dance!", "jump spin shake grow", "jump shake jump shake spin"),
      ],
    },
    {
      title: "Space Rocks",
      icon: "☄️",
      hero: "🚀",
      goal: "🌍",
      wall: "🪨",
      idea: "Go around",
      levels: [
        walk("Fly home. Do not hit the rock.", ["H#G", "..."], "U D R", "D R R U"),
        walk("Fly around the rocks.", ["H..", "##.", "G.."], "R D L", "R R D D L L"),
        walk("Find the safe way.", ["..#G", ".#..", "H..."], "U R D L", "R R U R U"),
        walk("Zig and zag.", ["H.#.", "#..#", "..#G", "...."], "U R D L", "R D D D R R U"),
      ],
    },
    {
      title: "Taco Maker",
      icon: "🌮",
      hero: "🧑‍🍳",
      idea: "First, next, last",
      levels: [
        copy("Make the taco. First the shell, then meat.", "shell meat", "shell meat"),
        copy("Shell, meat, cheese.", "cheese shell meat", "shell meat cheese"),
        copy("Copy the order.", "shell meat cheese leaf", "shell leaf meat cheese"),
        copy("A very big taco!", "shell meat cheese leaf tomato", "shell meat tomato leaf cheese"),
      ],
    },
    {
      title: "Treasure Keys",
      icon: "🗝️",
      hero: "🧒",
      goal: "🚪",
      item: "🗝️",
      wall: "🧱",
      idea: "Get it, then go",
      levels: [
        walk("Get the key. Then go to the door.", ["HKG"], "R L", "R R"),
        walk("Key first, then the door.", ["H.K", "..G"], "R D L", "R R D"),
        walk("The key is behind you!", ["KH..G"], "R L", "L R R R R"),
        walk("Get the key and get out.", ["H#G", ".#.", "K.."], "U D R L", "D D R R U U"),
        walk("Get two keys!", ["H.K", ".#.", "K.G"], "U D R L", "D D U U R R D D"),
      ],
    },
    {
      title: "Rocket Repeat",
      icon: "🔁",
      hero: "🚀",
      goal: "⭐",
      wall: "🪨",
      idea: "Do it again (loops)",
      levels: [
        walk("One block can do 3 steps. Try it!", ["H..G"], "R3", "R3", { max: 1 }),
        walk("Use only 2 blocks.", ["H..", "...", "..G"], "R2 D2", "R2 D2", { max: 2 }),
        walk("Use only 2 blocks.", ["H....", "....G"], "R4 R2 D", "R4 D", { max: 2 }),
        walk("Go around. Use 3 blocks.", ["H...", "###.", "G..."], "R3 L3 D2", "R3 D2 L3", {
          max: 3,
        }),
      ],
    },
    {
      title: "Pattern Party",
      icon: "👑",
      hero: "🧙",
      idea: "What comes next?",
      levels: [
        pattern("What comes next?", "⭐ 🌙 ⭐ 🌙 ⭐", "🌙 ⭐ 🍎", "🌙"),
        pattern("What comes next?", "🐸 🐸 🦆 🐸 🐸", "🐸 🦆 🐶", "🦆"),
        pattern("What comes next?", "🍎 🍌 🍇 🍎 🍌", "🍎 🍌 🍇", "🍇"),
        pattern("What comes next?", "🔴 🔵 🔵 🔴 🔵", "🔴 🔵 🟢", "🔵"),
        pattern("What comes next?", "👑 👑 💎 💎 👑 👑 💎", "👑 💎 🧙", "💎"),
      ],
    },
    {
      title: "Bug Detective",
      icon: "🕵️",
      hero: "🐞",
      goal: "🏠",
      wall: "🌳",
      idea: "Fix the mistake",
      levels: [
        walk(
          "One arrow is wrong. Tap it to take it out. Put in the right one.",
          ["H.G"],
          "R L",
          "R R",
          {
            start: ["R", "L"],
          },
        ),
        walk("Fix the bug.", ["H.", "..", ".G"], "R D U", "R D D", { start: ["R", "D", "U"] }),
        walk("Fix the bug.", ["H..", "##G"], "R L D", "R R D", { start: ["R", "L", "D"] }),
        walk("Fix the bug.", ["..G", ".#.", "H.."], "U D R L", "U U R R", {
          start: ["U", "D", "R", "R"],
        }),
      ],
    },
    {
      title: "Spooky If-Then",
      icon: "👻",
      hero: "👻",
      idea: "If this, then that",
      levels: [
        rule(
          "If you see a ghost, say BOO. If you see a cat, say MEOW.",
          [
            ["👻", "BOO"],
            ["🐱", "MEOW"],
          ],
          [
            ["👻", "BOO"],
            ["🐱", "MEOW"],
            ["👻", "BOO"],
          ],
        ),
        rule(
          "If it rains, take an umbrella. If it is sunny, take a hat.",
          [
            ["🌧️", "☂️"],
            ["☀️", "🧢"],
          ],
          [
            ["🌧️", "☂️"],
            ["☀️", "🧢"],
            ["☀️", "🧢"],
            ["🌧️", "☂️"],
          ],
        ),
        rule(
          "Red means stop. Green means go.",
          [
            ["🔴", "✋"],
            ["🟢", "🏃"],
          ],
          [
            ["🟢", "🏃"],
            ["🔴", "✋"],
            ["🔴", "✋"],
            ["🟢", "🏃"],
          ],
        ),
        rule(
          "Feed the pets! Dog gets a bone. Rabbit gets a carrot. Cat gets a fish.",
          [
            ["🐶", "🦴"],
            ["🐰", "🥕"],
            ["🐱", "🐟"],
          ],
          [
            ["🐰", "🥕"],
            ["🐱", "🐟"],
            ["🐶", "🦴"],
            ["🐱", "🐟"],
            ["🐰", "🥕"],
          ],
        ),
      ],
    },
    {
      title: "Frog Party",
      icon: "🐸",
      hero: "🐸",
      goal: "🎂",
      wall: "🪷",
      idea: "Use it all",
      levels: [
        walk("Hop to the cake.", ["H.#.", "...#", "#..G"], "U D R L", "R D R D R"),
        pattern("What comes next?", "🎈 🎂 🎈 🎂 🎈", "🎈 🎂 🎁", "🎂"),
        walk("Hop with the repeat blocks.", ["H...", "....", "...G"], "R3 D2 L2", "R3 D2", {
          max: 2,
        }),
        free(
          "Make your OWN frog dance! Use 4 or more moves. Then tap GO.",
          "jump spin shake grow",
          4,
        ),
      ],
    },
  ];

  root.KidsLevels = WEEKS;
})(typeof window === "undefined" ? globalThis : window);

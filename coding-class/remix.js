/* A small, local-only design journal shared by all ten games. */
window.CodingRemix = (() => {
  const ideas = [
    ["Make the pizza rain feel different", "Change a number that controls how often food appears."],
    ["Give your monster a personality", "Change its art or the words it says."],
    ["Make the meteors harder to dodge", "Change one speed or timing number."],
    ["Put your own spin on the taco shop", "Change a price, upgrade, or message."],
    ["Redesign the escape", "Change a clue, a room detail, or a message."],
    ["Tune the space battle", "Change how fast something moves or appears."],
    ["Make the boss memorable", "Change a boss move, number, or line of dialogue."],
    ["Change the mission", "Change a clue, code, or message in the game."],
    ["Rewrite a spooky moment", "Change a choice or the words the player sees."],
    ["Tune the jump", "Change a number that affects movement or gravity."],
  ];

  function card(week, store, el, play, next) {
    const key = "remix";
    const saved = store.get(key, {});
    const state = { ...saved };
    const base = ideas[week.num - 1] || ["Remix your game", "Change one part of the game."];
    const options = [
      ["🎮 Gameplay", base[0], base[1]],
      ["🎨 Look & story", "Make it look or sound like yours", "Change art, a title, or words inside quotes."],
      ["🧪 Wild card", "Try your own idea", "Change one thing, then test what happens."],
    ];
    const status = el("p", { class: "remix-status", role: "status" });
    const choices = options.map(([tag, title, instruction], i) => el("button", {
      type: "button", class: "remix-choice", "aria-pressed": String(state.choice === i),
      onclick: () => {
        state.choice = i;
        tested.checked = false;
        save();
        choices.forEach((button, j) => button.setAttribute("aria-pressed", String(j === i)));
        status.textContent = instruction;
      },
    }, el("b", {}, tag), el("span", {}, title)));
    const changed = el("textarea", { id: "remix-changed", rows: "2", maxlength: "400", placeholder: "I changed…" });
    const noticed = el("textarea", { id: "remix-noticed", rows: "2", maxlength: "400", placeholder: "When I played, I noticed…" });
    const tested = el("input", { type: "checkbox", id: "remix-tested" });
    changed.value = state.changed || "";
    noticed.value = state.noticed || "";
    tested.checked = !!state.tested;
    if (Number.isInteger(state.choice) && options[state.choice]) status.textContent = options[state.choice][2];
    function save() {
      state.changed = changed.value;
      state.noticed = noticed.value;
      state.tested = tested.checked;
      store.set(key, state);
      store.set("remixDone", Number.isInteger(state.choice) && state.tested && !!state.changed.trim() && !!state.noticed.trim());
    }
    changed.addEventListener("input", save);
    noticed.addEventListener("input", save);
    tested.addEventListener("change", save);
    return [
      el("h2", {}, "🛠 Make it yours"),
      el("p", {}, "Pick a remix. Change the code, press Play, and tell us what happened. Your notes save on this device."),
      el("div", { class: "remix-choices", role: "group", "aria-label": "Choose a remix" }, choices),
      status,
      el("button", { type: "button", class: "go", onclick: play }, "▶ Play my remix"),
      el("label", { class: "remix-tested", for: "remix-tested" }, tested, "I tested my change in the game"),
      el("label", { for: "remix-changed" }, "What did you change in the code?"), changed,
      el("label", { for: "remix-noticed" }, "What happened when you played?"), noticed,
      el("button", { type: "button", class: "go next", onclick: () => { save(); next(); } }, "Continue to turn it in →"),
    ];
  }
  return { card, ideas, choiceLabel: (week, choice) => {
    if (choice === 0) return ideas[week.num - 1]?.[0] || "Gameplay remix";
    if (choice === 1) return "Look & story";
    if (choice === 2) return "My own idea";
    return "Not chosen yet";
  } };
})();

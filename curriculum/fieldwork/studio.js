// The editor owns a detached copy. Only a validated snapshot enters play.
const kinds = {
  choice: ["Choose one", "Choices separated by |", "Copy one choice exactly"],
  order: [
    "Arrange tiles",
    "Tiles separated by |",
    "Write the tiles in order with spaces between them",
  ],
  listen: [
    "Listen and sequence",
    "Tiles separated by |",
    "Write the tiles in order with spaces between them",
  ],
  write: [
    "Write a response",
    "Writing label",
    "Keywords in order, separated by spaces. Players must add at least one word.",
  ],
  number: ["Number dial", "Unit label", "Whole number from 0 to 99"],
  balance: ["Balance", "Added amount and total, such as 5|13", "Value of the unknown"],
  point: ["Coordinate plane", "Map label", "x and y from −3 to 3, separated by a space"],
  graph: ["Graph", "Map label", "x and y from 0 to 6, separated by a space"],
  mix: ["Mix ingredients", "Two names separated by |", "Two counts separated by a space"],
  plot: [
    "Build a rectangle",
    "Two dimensions separated by |",
    "Width and height separated by a space",
  ],
};
function put(parent, tag, text = "", cls = "") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}
function button(parent, text, fn, cls = "") {
  const b = put(parent, "button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
export function studio(root, games, validate, play, exit) {
  const key = "fieldwork:studio:1";
  let game = structuredClone(games[0]),
    index = 0,
    panel = 0;
  function check(data) {
    try {
      return validate(data);
    } catch {
      return "Check the game file format.";
    }
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && !check(saved)) game = saved;
  } catch {
    /* Storage is optional. */
  }
  root.replaceChildren();
  const wrap = put(root, "div", "", "fw-editor");
  put(
    wrap,
    "style",
    `
 .fw-editor{overflow-wrap:anywhere}
 .fw-editor .fw-columns{display:grid;grid-template-columns:minmax(0, 1.45fr) minmax(0,1fr);gap:1rem;align-items:start;margin-block:1rem}
 .fw-editor label{display:grid;gap:.3rem;margin-block:.75rem;font-weight:650;min-width:0}
 .fw-editor :is(input,textarea,select){box-sizing:border-box;width:100%;min-width:0;max-width:100%;font:inherit;font-weight:400}
 .fw-editor textarea{resize:vertical}
 .fw-editor aside{border-top:6px solid #da9333}
 .fw-editor .fw-chips span{padding:.45rem .8rem;border-radius:12px;background:#daf1e8;color:#173731}
 .fw-editor .fw-error{color:#8d2920;font-weight:bold}
 @media(min-width:761px){.fw-editor aside{position:sticky;top:1rem;max-height:85vh;overflow:auto}}
 @media(max-width:760px){.fw-editor .fw-columns{grid-template-columns:minmax(0,1fr)}}
 `,
  );
  const top = put(wrap, "div", "", "row");
  button(top, "Back to map", exit);
  put(top, "h2", "Game studio");
  put(
    wrap,
    "p",
    "Use a template or import a game. Keep personal details out of your draft. Export a copy before replacing it or closing this tab.",
  );
  const bank = put(wrap, "div", "", "panel");
  const pick = put(put(bank, "label", "Template"), "select");
  games.forEach((g, i) => pick.add(new Option(g.site + " · " + g.title, i)));
  const tools = put(bank, "div", "", "row");
  function replace(g) {
    game = structuredClone(g);
    panel = index = 0;
    render();
  }
  button(tools, "Load template", () => replace(games[pick.selectedIndex]));
  const file = put(bank, "input");
  file.type = "file";
  file.hidden = true;
  file.style.display = "none";
  file.setAttribute("aria-label", "Import game file");
  file.accept = ".json,application/json";
  button(tools, "Import JSON", () => file.click());
  const message = put(bank, "p");
  message.setAttribute("role", "status");
  file.onchange = async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    try {
      if (f.size > 100000) throw Error();
      const data = JSON.parse(await f.text());
      const error = check(data);
      if (error) {
        message.textContent = "Import stopped. " + error;
        return;
      }
      replace(data);
      message.textContent = "Imported " + data.title;
    } catch {
      message.textContent = "Choose a valid game JSON file under 100 KB.";
    }
  };
  button(tools, "Export JSON", () => {
    if (check(game)) return refresh();
    const a = document.createElement("a");
    a.download = "fieldwork-game.json";
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(game, null, 2)], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  button(
    tools,
    "Play preview",
    () => {
      if (check(game)) return refresh();
      play(structuredClone(game));
    },
    "primary",
  );
  const nav = put(wrap, "div", "", "row");
  const columns = put(wrap, "div", "", "fw-columns");
  const edit = put(columns, "section", "", "panel");
  const preview = put(columns, "aside", "", "panel");
  preview.tabIndex = 0;
  preview.setAttribute("aria-label", "Live preview");
  function refresh() {
    const error = check(game);
    message.className = error ? "fw-error" : "";
    message.textContent = error ? "" + error : "Ready to play.";
    if (!error) {
      try {
        sessionStorage.setItem(key, JSON.stringify(game));
      } catch {
        message.textContent += " Export to keep your work. Storage is unavailable.";
      }
    }
    preview.replaceChildren();
    const step = game.steps[index];
    put(preview, "strong", "Live preview · " + game.scene);
    put(preview, "h2", game.title);
    put(preview, "p", game.objective);
    put(preview, "h3", game.guide + " · " + game.object);
    put(preview, "p", game.clue);
    put(preview, "p", game.frame);
    put(preview, "p", game.routes.join("  /  "));
    put(
      preview,
      "h3",
      index === game.steps.length - 1 ? "Independent transfer" : "Step " + (index + 1),
    );
    put(preview, "p", step.prompt);
    const chips = put(preview, "div", "", "row fw-chips");
    step.parts.split("|").forEach((t) => put(chips, "span", t));
    put(
      preview,
      "p",
      game.recipe.join(" + ") + " → " + game.creation + " · " + game.reward + " shells",
    );
  }
  function field(obj, k, title, options) {
    const l = put(edit, "label", title);
    const input = put(
      l,
      Array.isArray(options) ? "select" : options === "long" ? "textarea" : "input",
    );
    if (Array.isArray(options)) options.forEach((o) => input.add(new Option(o, o)));
    if (options === "long") input.rows = 3;
    if (k === "reward") {
      input.type = "number";
      input.min = 1;
      input.max = 9;
    }
    input.value = obj[k];
    input.oninput = () => {
      obj[k] = k === "reward" ? Number(input.value) : input.value;
      refresh();
    };
    return input;
  }
  function render() {
    nav.replaceChildren();
    edit.replaceChildren();
    ["Lesson", "Scene & crafting", "Quest steps"].forEach((t, i) => {
      const b = button(
        nav,
        t,
        () => {
          panel = i;
          render();
          nav.children[i].focus();
        },
        panel === i ? "primary" : "",
      );
      b.setAttribute("aria-pressed", String(panel === i));
    });
    if (panel === 0) {
      put(edit, "h2", "Lesson details");
      field(game, "title", "Game title");
      field(game, "site", "Site", ["Math", "Language"]);
      field(game, "grade", "Grade", ["K", "1", "2", "3", "4", "5", "6", "7", "8"]);
      field(game, "unit", "Unit");
      field(game, "lesson", "Lesson");
      field(game, "objective", "Learning objective", "long");
      field(game, "frame", "Sentence frame or language support", "long");
      field(game, "offline", "Off-screen follow-up", "long");
    } else if (panel === 1) {
      put(edit, "h2", "Scene & crafting");
      field(game, "scene", "Scene", ["Orchard", "Lagoon", "Ridge"]);
      field(game, "guide", "Guide name");
      field(game, "object", "Object to scan");
      field(game, "clue", "Clue revealed by scanning", "long");
      field(game.routes, 0, "First route");
      field(game.routes, 1, "Second route");
      field(game.recipe, 0, "First material");
      field(game.recipe, 1, "Second material");
      field(game, "creation", "What players build");
      field(game, "reward", "Shell reward (1–9)");
    } else {
      put(edit, "h2", "Quest sequence");
      put(
        edit,
        "p",
        "Use the last step to check the same skill in a new setting. Moving a step to the end makes it the independent task.",
      );
      const row = put(edit, "div", "", "row");
      const steps = game.steps;
      steps.forEach((s, i) => {
        const b = button(
          row,
          i === steps.length - 1 ? "Transfer" : "Step " + (i + 1),
          () => {
            index = i;
            render();
            edit.querySelector("[aria-pressed=true]").focus();
          },
          index === i ? "primary" : "",
        );
        b.setAttribute("aria-pressed", String(index === i));
      });
      const actions = put(edit, "div", "", "row");
      const step = steps[index];
      function move(delta) {
        steps.splice(index, 1);
        index += delta;
        steps.splice(index, 0, step);
        render();
      }
      button(actions, "Move earlier", () => move(-1)).disabled = index === 0;
      button(actions, "Move later", () => move(1)).disabled = index === steps.length - 1;
      button(actions, "Add a copy", () => {
        steps.splice(index + 1, 0, structuredClone(step));
        index++;
        render();
      }).disabled = steps.length >= 8;
      button(actions, "Remove step", () => {
        steps.splice(index, 1);
        index = Math.min(index, steps.length - 1);
        render();
      }).disabled = steps.length <= 2;
      const kind = put(put(edit, "label", "Interaction"), "select");
      for (const [id, [name]] of Object.entries(kinds)) kind.add(new Option(name, id));
      kind.value = step.kind;
      kind.onchange = () => {
        step.kind = kind.value;
        render();
        edit.querySelector("select").focus();
      };
      const [, parts, answer] = kinds[step.kind];
      field(
        step,
        "prompt",
        step.kind === "listen" ? "Audio transcript" : "Player instructions",
        "long",
      );
      field(step, "parts", parts);
      field(step, "answer", "Correct response · " + answer);
      field(step, "hint", "Hint", "long");
      field(step, "repair", "Feedback for a misconception", "long");
    }
    refresh();
  }
  render();
}

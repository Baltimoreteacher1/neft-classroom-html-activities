/* Plays one week: tap blocks, press GO, watch it happen. No typing, no timers, no losing. */
(() => {
  "use strict";
  const { el, tone, speak, confetti, reduced } = window.KidsFx;
  const Logic = window.KidsLogic;
  const WEEKS = window.KidsLevels;
  const weekNum = Number(document.body.dataset.week) || 1;
  const week = WEEKS[weekNum - 1];
  const { openPicker, keyFor } = window.KidsPicker;
  const sessions = { start: window.KidsSession.build(week, weekNum) };
  const sessionFor = (id) => (sessions[id] ||= window.KidsPaths.build(weekNum, id));
  let path = "start";
  let { stops, activities } = sessions.start;
  const key = () => keyFor(weekNum, path);
  const walks = () => level.type === "walk" || level.type === "make";
  const pickPath = () => openPicker({ week: weekNum, current: path, sessionFor, choose });

  const ARROWS = { U: ["⬆️", "up"], D: ["⬇️", "down"], L: ["⬅️", "left"], R: ["➡️", "right"] };
  const ROBOT = { "^": ["⏫", "forward"], "<": ["↩️", "turn left"], ">": ["↪️", "turn right"] };
  const MOVES = {
    jump: ["🦘", "jump", 523],
    spin: ["🌀", "spin", 659],
    shake: ["〰️", "shake", 392],
    grow: ["🎈", "grow", 784],
    shell: ["🌮", "shell", 440],
    meat: ["🍖", "meat", 494],
    cheese: ["🧀", "cheese", 587],
    leaf: ["🥬", "lettuce", 659],
    tomato: ["🍅", "tomato", 740],
  };
  const FOOD = ["shell", "meat", "cheese", "leaf", "tomato"];
  const WORDS = {
    "👻": "ghost",
    "🐱": "cat",
    "🌧️": "rain",
    "☀️": "sun",
    "🔴": "red light",
    "🟢": "green light",
    "🐶": "dog",
    "🐰": "rabbit",
    "☂️": "umbrella",
    "🧢": "hat",
    "✋": "stop",
    "🏃": "go",
    "🦴": "bone",
    "🥕": "carrot",
    "🐟": "fish",
    "⭐": "star",
    "🌙": "moon",
    "🍎": "apple",
    "🐸": "frog",
    "🦆": "duck",
    "🍌": "banana",
    "🍇": "grapes",
    "🔵": "blue dot",
    "👑": "crown",
    "💎": "gem",
    "🧙": "wizard",
    "🎈": "balloon",
    "🎂": "cake",
    "🎁": "present",
  };
  const name = (s) => WORDS[s] || s;

  const describe = (block) => {
    if (MOVES[block]) return { icon: MOVES[block][0], text: MOVES[block][1] };
    if (ROBOT[block]) return { icon: ROBOT[block][0], text: ROBOT[block][1] };
    const [, moves, count] = /^(\D+)(\d*)$/.exec(block);
    const icon = [...moves].map((d) => ARROWS[d][0]).join("");
    const word = [...moves].map((d) => ARROWS[d][1]).join(", ");
    const times = Number(count) || 1;
    return {
      icon: times > 1 ? `${icon}×${times}` : icon,
      text: times > 1 ? `${word}, ${times} times` : word,
    };
  };

  const stage = document.getElementById("stage");
  const controls = document.getElementById("controls");
  const sayLine = document.getElementById("say");
  const live = document.getElementById("live");
  const starRow = document.getElementById("stars");

  let index = 0;
  let level = activities[0];
  let flag = false; /* maze maker: next tap moves the goal */
  let program = [];
  let busy = false;
  let round = 0;
  let token = 0; /* bumps on every level change so old animations stop */

  const announce = (text) => {
    live.textContent = "";
    setTimeout(() => (live.textContent = text), 30);
  };
  const wait = (ms) =>
    new Promise((done) => setTimeout(done, reduced.matches ? Math.min(ms, 120) : ms));

  const stopOf = (i) => stops.find((st) => i >= st.from && i < st.from + st.count);

  function paintStars() {
    const done = window.KidsFx.done(key());
    const here = stopOf(index);
    if (path !== "start") {
      const info = window.KidsPaths.PATHS.find((p) => p.id === path);
      starRow.replaceChildren(
        el("button", { type: "button", class: "pick", onclick: pickPath }, "🗺️ Pick a challenge"),
      );
      document.getElementById("where").textContent =
        `${info.icon} ${info.name} · ${here.icon} ${here.name} · ${index - here.from + 1} of ${here.count}`;
      return;
    }
    starRow.replaceChildren(
      ...stops.map((st) => {
        const open = st.list.map((_, k) => st.from + k).find((i) => !done.includes(i));
        const full = open === undefined;
        return el(
          "button",
          {
            type: "button",
            class: "stop" + (full ? " done" : ""),
            "data-stop": st.name,
            "aria-current": st === here ? "step" : null,
            "aria-label": `${st.name}, about ${st.minutes} minutes${full ? ", finished" : ""}`,
            onclick: () => load(full ? st.from : open),
          },
          el("span", {}, full ? "⭐" : st.icon),
          el("small", {}, st.name),
        );
      }),
    );
    document.getElementById("where").textContent =
      `${here.icon} ${here.name} · about ${here.minutes} minutes` +
      (here.count > 1 ? ` · ${index - here.from + 1} of ${here.count}` : "");
  }

  function load(i) {
    token += 1;
    if (location.hash) history.replaceState(null, "", `#${path}-${i + 1}`);
    index = i;
    level = activities[i];
    if (level.type === "make") level = { ...level, map: [...level.map] };
    flag = false;
    program = level.start ? [...level.start] : [];
    busy = false;
    round = 0;
    sayLine.textContent = level.say;
    paintStars();
    closeWin();
    render();
    announce(`${stopOf(i).name}. ${level.say}`);
  }

  /* ---------- stage (what you watch) ---------- */
  function boardNode() {
    const board = Logic.parseMap(level.map);
    const edit = level.type === "make" || level.type === "guess";
    const grid = el("div", { class: "board", role: edit ? "group" : "img", "aria-label": boardLabel(board) });
    grid.style.setProperty("--cols", board.cols);
    grid.style.setProperty("--rows", board.rows);
    for (let y = 0; y < board.rows; y++)
      for (let x = 0; x < board.cols; x++) {
        const at = `${x},${y}`;
        const what = board.walls.includes(at)
          ? week.wall || "🪨"
          : board.items.includes(at)
            ? level.item || week.item || "🗝️"
            : board.goal && board.goal[0] === x && board.goal[1] === y
              ? week.goal || "🏁"
              : "";
        const wallHere = board.walls.includes(at);
        const goalHere = board.goal && board.goal[0] === x && board.goal[1] === y;
        const heroHere = board.hero[0] === x && board.hero[1] === y;
        const attrs = { class: "cell" + (wallHere ? " wall" : ""), "data-at": at };
        const tap = edit && (!heroHere || level.type === "guess");
        if (tap) {
          attrs.type = "button";
          attrs["aria-label"] = `Column ${x + 1}, row ${y + 1}: ${wallHere ? "rock" : goalHere ? "goal" : "empty"}`;
          if (level.type === "make") attrs.onclick = () => paintSquare(x, y);
        }
        grid.append(el(tap ? "button" : "div", attrs, what));
      }
    const hero = el("div", { class: "hero", "aria-hidden": "true" }, el("span", {}, week.hero));
    if (level.turns) hero.append(el("i", { class: "pointer" }));
    grid.append(hero);
    if (level.turns) face(hero, level.face);
    place(hero, ...board.hero);
    return grid;
  }
  function boardLabel(board) {
    const spot = ([x, y]) => `column ${x + 1}, row ${y + 1}`;
    const list = (cells) => cells.map((c) => spot(c.split(",").map(Number))).join("; ");
    return (
      `Game board, ${board.cols} columns and ${board.rows} rows. You start at ${spot(board.hero)}.` +
      (board.goal ? ` Goal at ${spot(board.goal)}.` : "") +
      (level.turns ? ` You face ${["up", "right", "down", "left"][level.face]}.` : "") +
      (board.walls.length ? ` Blocked: ${list(board.walls)}.` : "") +
      (board.items.length ? ` To collect: ${list(board.items)}.` : "")
    );
  }
  function paintSquare(x, y) {
    if (busy) return;
    const rows = level.map.map((row) => [...row]);
    const now = rows[y][x];
    if (flag) {
      if (now === "#") return;
      rows.forEach((row) => row.forEach((ch, i) => ch === "G" && (row[i] = ".")));
      rows[y][x] = "G";
      flag = false;
    } else {
      if (now === "G") return;
      rows[y][x] = now === "#" ? "." : "#";
    }
    level.map = rows.map((row) => row.join(""));
    tone([now === "#" ? 330 : 520]);
    resetStage();
    renderBuilder();
    stage.querySelector(`[data-at="${x},${y}"]`)?.focus();
  }

  function cardNode() {
    return el(
      "div",
      { class: "card" },
      el("h2", {}, level.title),
      el("ol", {}, level.lines.map((line) => el("li", {}, line))),
    );
  }

  function cardControls() {
    return el(
      "div",
      { class: "actions" },
      el("button", { type: "button", class: "go", id: "done", onclick: win }, "✅ We did it!"),
      el("button", { type: "button", class: "hint", onclick: () => speak([level.title, ...level.lines].join(". ")) }, "🗣️ Read to us"),
    );
  }

  function face(hero, heading) {
    hero.querySelector(".pointer").style.transform = `rotate(${heading * 90}deg)`;
  }

  /* Walks the first n steps of a "guess" code, lighting each block as it goes. */
  async function walkHero(n, whole) {
    const mine = token;
    const run = Logic.runWalk(level, level.code);
    const hero = stage.querySelector(".hero");
    place(hero, ...Logic.parseMap(level.map).hero);
    if (level.turns) face(hero, level.face);
    await wait(300);
    for (const frame of run.frames.slice(0, whole ? run.frames.length : n)) {
      if (mine !== token) return false;
      light(frame.index);
      place(hero, frame.x, frame.y);
      if (level.turns) face(hero, frame.h);
      tone([440 + frame.index * 30]);
      await wait(430);
    }
    return mine === token;
  }

  function place(hero, x, y) {
    hero.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
  }

  function actorNode() {
    const isFood = level.blocks.some((b) => FOOD.includes(b));
    const goalRow = el(
      "div",
      { class: "goal-row" },
      el("b", {}, level.type === "free" ? "Your show!" : "Copy this:"),
      (level.target || []).map((b) =>
        el(
          "span",
          { class: "chip", role: "img", "aria-label": describe(b).text },
          describe(b).icon,
        ),
      ),
    );
    const actor = el("div", { class: "actor", "aria-hidden": "true" }, week.hero);
    const plate = isFood ? el("div", { class: "plate", "aria-hidden": "true" }) : null;
    return el("div", { class: "show" }, goalRow, el("div", { class: "floor" }, actor, plate));
  }

  function patternNode() {
    return el(
      "div",
      {
        class: "pattern",
        role: "img",
        "aria-label": `Pattern: ${level.row.map(name).join(", ")}, then what?`,
      },
      level.row.map((s) => el("span", { class: "tile" }, s)),
      el("span", { class: "tile mystery" }, "❓"),
    );
  }

  function ruleNode() {
    const now = level.rounds[round];
    return el(
      "div",
      { class: "rules" },
      el(
        "ul",
        { class: "rule-list" },
        level.rules.map(([when, then]) =>
          el(
            "li",
            { "aria-label": `If ${name(when)}, then ${name(then)}` },
            el("span", {}, "IF"),
            when,
            el("span", {}, "THEN"),
            then,
          ),
        ),
      ),
      el(
        "div",
        { class: "now", role: "img", "aria-label": `You see: ${name(now.item)}` },
        now.item,
      ),
      el("p", { class: "count" }, `${round + 1} of ${level.rounds.length}`),
    );
  }

  /* ---------- controls (what you tap) ---------- */
  function render() {
    if (level.type === "guess") {
      window.KidsPicker.guess({ level, stage, controls, board: boardNode, describe, walkHero, win, tone, announce });
      return;
    }
    const view = {
      walk: boardNode,
      copy: actorNode,
      free: actorNode,
      pattern: patternNode,
      rule: ruleNode, make: boardNode, card: cardNode };
    stage.replaceChildren(view[level.type]());
    if (level.type === "card") controls.replaceChildren(cardControls());
    else if (level.type === "pattern") controls.replaceChildren(choices(level.options, level.answer));
    else if (level.type === "rule")
      controls.replaceChildren(
        choices(
          level.rules.map((r) => r[1]),
          level.rounds[round].answer,
        ),
      );
    else renderBuilder();
  }

  function choices(options, answer) {
    return el(
      "div",
      { class: "choices", role: "group", "aria-label": "Pick one" },
      el("h2", {}, "Tap the answer"),
      el(
        "div",
        { class: "palette" },
        options.map((option) =>
          el(
            "button",
            {
              type: "button",
              class: "block big" + (option.length > 2 && /^[A-Z]+$/.test(option) ? " word" : ""),
              "data-choice": option,
              "data-answer": option === answer ? "yes" : null,
              "aria-label": name(option),
              onclick: (e) => pick(e.currentTarget, option === answer),
            },
            option,
          ),
        ),
      ),
      el("button", { type: "button", class: "hint", onclick: showHint }, "💡 Help"),
    );
  }

  async function pick(button, right) {
    if (busy) return;
    if (!right) {
      tone([180, 140]);
      button.classList.remove("nope");
      void button.offsetWidth;
      button.classList.add("nope");
      announce("Not that one. Try again!");
      return;
    }
    busy = true;
    button.classList.add("yes");
    tone([523, 784]);
    const mine = token;
    await wait(550);
    if (mine !== token) return;
    busy = false;
    if (level.type === "rule" && round < level.rounds.length - 1) {
      round += 1;
      render();
      announce(`Yes! Now you see: ${name(level.rounds[round].item)}`);
      controls.querySelector(".block")?.focus();
      return;
    }
    win();
  }

  function renderBuilder(focus) {
    const max = Logic.maxBlocks(level);
    const made = program.filter(Boolean).length;
    const want = level.sol ? level.sol.length : level.min || 4;
    const slots = Math.min(max, Math.max(program.length + (program.length < max ? 1 : 0), want));
    const track = el(
      "ol",
      { class: "track", "aria-label": "Your code. Tap a block to take it out." },
      Array.from({ length: slots }, (_, i) => {
        const block = program[i];
        if (!block) return el("li", {}, el("span", { class: "slot empty" }, String(i + 1)));
        const d = describe(block);
        return el(
          "li",
          {},
          el(
            "button",
            {
              type: "button",
              class: "slot",
              "data-slot": i,
              "aria-label": `Step ${i + 1}: ${d.text}. Take it out.`,
              onclick: () => remove(i),
            },
            d.icon,
          ),
        );
      }),
    );
    const palette = el(
      "div",
      { class: "palette", role: "group", "aria-label": "Blocks" },
      level.blocks.map((block) => {
        const d = describe(block);
        return el(
          "button",
          {
            type: "button",
            class: "block",
            "data-block": block,
            "aria-label": `Add ${d.text}`,
            onclick: () => add(block),
          },
          el("span", {}, d.icon),
          el("small", {}, d.text),
        );
      }),
    );
    const flagTool =
      level.type === "make"
        ? el(
            "button",
            {
              type: "button",
              class: "hint",
              id: "flag",
              "aria-pressed": String(flag),
              onclick: () => {
                flag = !flag;
                renderBuilder("#flag");
              },
            },
            flag ? "👉 Tap a square for the goal" : "🏁 Move the goal",
          )
        : null;
    const actions = el(
      "div",
      { class: "actions" },
      el(
        "button",
        { type: "button", class: "go", id: "go", disabled: !made, onclick: go },
        "▶ GO!",
      ),
      level.type !== "free"
        ? el("button", { type: "button", class: "hint", onclick: showHint }, "💡 Help")
        : null,
      el("button", { type: "button", class: "clear", onclick: clear }, "🗑️ Start over"),
      flagTool,
    );
    controls.replaceChildren(
      el("h2", {}, "Tap the blocks"),
      palette,
      el("h2", {}, "Your code"),
      track,
      actions,
    );
    if (focus) controls.querySelector(focus)?.focus();
  }

  function add(block) {
    if (busy) return;
    const max = Logic.maxBlocks(level);
    let at = program.findIndex((b) => !b);
    if (at < 0) at = program.length;
    if (at >= max) {
      tone([200]);
      announce("No more room. Take a block out first.");
      controls.querySelector(".track").classList.add("full");
      return;
    }
    program[at] = block;
    tone([MOVES[block] ? MOVES[block][2] : 600]);
    resetStage();
    renderBuilder(`[data-block="${block}"]`);
    announce(`Added ${describe(block).text}`);
  }
  function remove(i) {
    if (busy) return;
    program[i] = null;
    while (program.length && !program[program.length - 1]) program.pop();
    tone([330]);
    resetStage();
    renderBuilder(".block");
    announce("Block taken out");
  }
  function clear() {
    if (busy) return;
    program = level.start ? [...level.start] : [];
    resetStage();
    renderBuilder(".block");
    announce("Start over");
  }
  function resetStage() {
    if (walks()) stage.replaceChildren(boardNode());
    else stage.replaceChildren(actorNode());
  }

  function showHint() {
    controls.querySelectorAll(".pulse").forEach((n) => n.classList.remove("pulse"));
    let target;
    let text;
    if (level.type === "pattern" || level.type === "rule") {
      target = controls.querySelector('[data-answer="yes"]');
      text = "Try the glowing one.";
    } else {
      const sol = level.type === "make" ? Logic.solve(level) : level.sol;
      if (!sol) {
        announce("No way to the goal. Take a rock out.");
        speak("No way to the goal. Take a rock out.");
        return;
      }
      const h = Logic.hint({ ...level, sol }, program);
      if (h.wrong) {
        target =
          controls.querySelector(`[data-slot="${h.slot}"]`) || controls.querySelector(".clear");
        text = "Tap the glowing block to take it out.";
      } else if (h.block) {
        target = controls.querySelector(`[data-block="${h.block}"]`);
        text = "Tap the glowing block.";
      } else {
        target = document.getElementById("go");
        text = "Tap GO!";
      }
    }
    target?.classList.add("pulse");
    announce(text);
    speak(text);
  }

  /* ---------- run ---------- */
  async function go() {
    if (busy || !program.some(Boolean)) return;
    busy = true;
    const mine = token;
    controls.querySelectorAll("button").forEach((b) => (b.disabled = true));
    resetStage();
    if (level.type === "make") {
      const need = level.rocks - level.map.join("").split("#").length + 1;
      if (need > 0) {
        busy = false;
        oops(`Add ${need} more rock${need > 1 ? "s" : ""} first.`);
        return;
      }
    }
    const ok = walks() ? await walk(mine) : await perform(mine);
    if (mine !== token) return;
    busy = false;
    if (ok) win(); /* a miss already redrew the blocks with the problem marked */
  }

  const light = (i) => {
    controls.querySelectorAll(".slot").forEach((s) => s.classList.remove("running"));
    controls.querySelector(`[data-slot="${i}"]`)?.classList.add("running");
  };
  function oops(message, slot) {
    tone([220, 160], 0.14);
    renderBuilder("#go");
    if (slot !== undefined) controls.querySelector(`[data-slot="${slot}"]`)?.classList.add("oops");
    sayLine.textContent = message;
    announce(message);
  }

  async function walk(mine) {
    const run = Logic.runWalk(level, program);
    const hero = stage.querySelector(".hero");
    await wait(200);
    for (const frame of run.frames) {
      if (mine !== token) return false;
      light(frame.index);
      if (frame.bump) {
        hero.classList.add("bump");
        await wait(500);
        if (mine !== token) return false;
        busy = false;
        oops("Bonk! Change the red block.", frame.index);
        return false;
      }
      place(hero, frame.x, frame.y);
      if (level.turns) face(hero, frame.h);
      tone([440 + frame.index * 40]);
      if (frame.got) stage.querySelector(`[data-at="${frame.got}"]`).textContent = "✨";
      await wait(430);
    }
    if (run.result === "win") return true;
    if (mine !== token) return false;
    busy = false;
    oops(run.needsItem ? "Get the key first! Add more blocks." : "Almost! Add more blocks.");
    return false;
  }

  async function perform(mine) {
    const actor = stage.querySelector(".actor");
    const plate = stage.querySelector(".plate");
    for (let i = 0; i < program.length; i++) {
      const move = program[i];
      if (!move) continue;
      if (mine !== token) return false;
      light(i);
      tone([MOVES[move][2], MOVES[move][2] * 1.25]);
      actor.className = "actor";
      void actor.offsetWidth;
      if (FOOD.includes(move)) plate.append(el("span", {}, MOVES[move][0]));
      else actor.classList.add(move);
      await wait(650);
    }
    if (mine !== token) return false;
    if (level.type === "free") {
      if (program.filter(Boolean).length >= level.min) return true;
      busy = false;
      oops(`Nice! Now add ${level.min - program.filter(Boolean).length} more.`);
      return false;
    }
    if (Logic.sameMoves(level, program)) return true;
    busy = false;
    const h = Logic.hint(level, program);
    oops(
      h.block && !h.wrong ? "Good start! Add more." : "Not quite. Look at the top again.",
      h.wrong ? h.slot : undefined,
    );
    return false;
  }

  /* ---------- winning ---------- */
  const winBox = document.getElementById("win");
  function win() {
    window.KidsFx.finish(key(), index);
    paintStars();
    confetti();
    tone([523, 659, 784, 1047]);
    const last = index === activities.length - 1;
    const all = window.KidsFx.done(key()).length >= activities.length;
    const title = last && all && path === "start" ? "You won the whole game! 🏆" : "You did it! ⭐";
    const next = !last
      ? el(
          "button",
          { type: "button", class: "go", id: "next", onclick: () => load(index + 1) },
          stopOf(index + 1) === stopOf(index) ? "Next ➡️" : `Next: ${stopOf(index + 1).icon} ${stopOf(index + 1).name}`,
        )
      : path !== "start"
        ? el("button", { type: "button", class: "go", id: "next", onclick: pickPath }, "Pick more 🗺️")
        : weekNum < WEEKS.length
        ? el(
            "a",
            { class: "go", id: "next", href: `week-${String(weekNum + 1).padStart(2, "0")}.html` },
            "Next game ➡️",
          )
        : el("a", { class: "go", id: "next", href: "./" }, "All games 🏠");
    winBox.replaceChildren(
      el("div", { class: "win-hero", "aria-hidden": "true" }, week.hero),
      el("p", { class: "win-title" }, title),
      next,
      el("button", { type: "button", class: "again", onclick: () => load(index) }, "🔁 Play again"),
      path === "start"
        ? el("button", { type: "button", class: "hint", id: "harder", onclick: pickPath }, "🗺️ Want it harder?")
        : "",
      last ? el("button", { type: "button", class: "hint", onclick: () => window.print() }, "🖨️ Print my star page") : "",
    );
    winBox.hidden = false;
    controls.hidden = true;
    announce(title);
    next.focus();
  }
  function closeWin() {
    winBox.hidden = true;
    controls.hidden = false;
  }

  document.getElementById("read").addEventListener("click", () => speak(sayLine.textContent));
  window.KidsFx.muteButton(document.getElementById("mute"));
  /* First two puzzles of a week: a pointing hand shows the next thing to tap. */
  function coach() {
    document.querySelectorAll(".coach").forEach((node) => node.classList.remove("coach"));
    if (!level.guide) return;
    let next;
    if (level.type === "pattern") next = '[data-answer="yes"]';
    else if (level.type === "rule") next = `[data-choice="${level.rounds[round]?.answer}"]`;
    else if (level.sol) {
      const h = Logic.hint(level, program);
      next = h.wrong ? `[data-slot="${h.slot}"]` : h.block ? `[data-block="${h.block}"]` : "#go";
    }
    if (next) controls.querySelector(next)?.classList.add("coach");
  }
  const watcher = new MutationObserver(coach);
  watcher.observe(controls, { childList: true, subtree: true });
  watcher.observe(stage, { childList: true, subtree: true });

  /* The address keeps the path and puzzle (#master-12), so reload and Back work. */
  function choose(id, i) {
    const next = `#${id}-${i + 1}`;
    if (location.hash === next) open(id, i);
    else location.hash = next;
  }
  function open(id, i) {
    path = id;
    ({ stops, activities } = sessionFor(id));
    load(Math.min(i, activities.length - 1));
  }
  function fromAddress() {
    const [, id, n] = /^#(start|explorer|master)-(\d+)$/.exec(location.hash) || [];
    if (id) return open(id, Number(n) - 1);
    const firstOpen = sessions.start.activities.findIndex((_, i) => !window.KidsFx.done(weekNum).includes(i));
    open("start", firstOpen < 0 ? 0 : firstOpen);
  }
  window.addEventListener("hashchange", fromAddress);
  document.getElementById("paths").addEventListener("click", pickPath);
  fromAddress();
})();

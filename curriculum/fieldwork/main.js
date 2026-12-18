import { scene, illustrate, chime, sceneTargets } from "./direction.js";
import { games as templates } from "./quests.js";
import { check, coins, fresh, recommend, record, restore, validate, parts } from "./model.js";
import { esc, btn, widget, answer, speech, scale } from "./tasks.js";
import { world, stop, blueprint, walkable } from "./world.js";
import { studio } from "./studio.js";
const root = document.querySelector("#app"),
  status = document.querySelector("#status"),
  storage = document.querySelector("#storage");
const site = location.pathname.includes("language-adventures") ? "Language" : "Math";
const bank = templates.filter((g) => g.site === site);
let games = bank,
  key = "fieldwork.v1." + site,
  d,
  screen = "map",
  id = 0,
  trial = false,
  zoom = false,
  ingredients = [],
  started = Date.now();
function load() {
  try {
    d = restore(localStorage.getItem(key), games);
  } catch {
    d = fresh();
    unavailable();
  }
  if (!walkable(d.x, d.y)) {
    d.x = 5;
    d.y = 4;
  }
}
function unavailable() {
  storage.textContent = "This browser can’t save progress. Keep this tab open.";
}
function save() {
  if (trial) return;
  try {
    localStorage.setItem(key, JSON.stringify(d));
  } catch {
    unavailable();
  }
}
function tell(t) {
  status.textContent = t;
}
const row = (html) => '<div class="row">' + html + "</div>";
const label = (t) => '<p class="label">' + esc(t) + "</p>";
const panel = (t) => '<section class="panel">' + t + "</section>";
const title = (t) => '<h2 tabindex="-1">' + esc(t) + "</h2>";
const para = (t) => "<p>" + esc(t) + "</p>";
const primary = (a, t, i) => btn(a, t, i, "primary");
const details = (t, x) => "<details><summary>" + esc(t) + "</summary>" + x + "</details>";
const name = (i) => games[i].title;
function roster(ids) {
  return (
    '<div class="list">' +
    ids
      .map((i) => btn("go", (d.records[i]?.done ? "✓ " : "") + (i + 1) + " · " + name(i), i))
      .join("") +
    "</div>"
  );
}
function map() {
  return `<section class="world"><div class="map${zoom ? " zoom" : ""}"><div class="land" style="transform-origin:${((d.x + 0.5) * 100) / 11}% ${((d.y + 0.5) * 100) / 9}%">${world(d, games, id)}</div></div>
 ${row(btn("zoom", zoom ? "Whole island" : "Zoom in") + btn("calm", d.calm ? "Motion off" : "Motion on") + btn("yard", "Visit workshop"))}
 ${details("Walk the island", para("Use arrow keys or the buttons to walk. Press Enter on the trail to visit a stop. You can also choose a numbered pin.") + row(["West", "North", "East", "South"].map((x, i) => btn("move", x, i)).join("")) + '<p id="position"></p>')}</section>`;
}
function home() {
  const [i, why] = recommend(d, games);
  id = i;
  return (
    '<div class="split">' +
    map() +
    panel(
      label("Next trail · " + games[i].scene) +
        title(name(i)) +
        para(games[i].objective) +
        para(why) +
        primary("go", d.active.includes(i) ? "Resume trail" : "Meet " + games[i].guide, i) +
        "<h3>Choose a trail</h3>" +
        roster(games.map((_, i) => i)) +
        details(
          "Play a game from your teacher",
          '<label>Open a Fieldwork JSON file<input type="file" id="custom" accept=".json"></label>',
        ),
    ) +
    "</div>"
  );
}
function work(g, r) {
  const s = g.steps[r.step],
    independent = r.step === g.steps.length - 1;
  const audio = g.unit === "Listening";
  let html = label(independent ? "On your own" : "Step " + (r.step + 1) + " of " + g.steps.length);
  if (!independent) html += audio ? speech(g.clue) : para(g.clue);
  if (independent) html += para("Try this new task before asking for a hint.");
  if (games === bank && s.kind === "mix")
    html += para("Tap a basket to add fruit. Use the minus buttons to take fruit out.");
  html +=
    '<div class="task">' +
    widget(s, r) +
    (games === bank && g.unit === "4"
      ? row(
          [-10, -1, 1, 10]
            .map((n) =>
              btn("coin", (n > 0 ? "+" : "") + n + " " + (Math.abs(n) === 1 ? "coin" : "coins"), n),
            )
            .join(""),
        )
      : "") +
    "</div>" +
    row(
      primary("check", independent ? "Finish trail" : "Check my work") +
        btn("hint", "Ask " + g.guide),
    );
  if (r.help[r.step]) html += '<p class="tip">' + esc(s.hint) + "</p>";
  if ((r.tries[r.step] || 0) > 0) html += para(s.repair);
  if (!independent)
    html += details(
      "Explain your thinking",
      para(g.frame) +
        '<label>My field note (stays on this device)<textarea id="note" maxlength="500">' +
        esc(r.note) +
        "</textarea></label>",
    );
  return html;
}
function progress(g, r) {
  return (
    label(g.unit + " · " + (r.done ? "Complete" : "In progress")) +
    title(g.title) +
    para(g.objective) +
    para(
      "Checks by step · " +
        g.steps.map((_, i) => (r.tries[i] || 0) + (r.help[i] ? " with hint" : "")).join(" / "),
    ) +
    (r.done
      ? para(
          r.help.at(-1) || r.tries.at(-1) > 1
            ? "Final task completed with support or revision."
            : "Final task completed on the first check without a hint.",
        )
      : "") +
    para(g.offline)
  );
}
function mission() {
  const g = games[id],
    r = d.records[id];
  const stage = scene(g, r, games === bank, d);
  let html =
    label(
      (games === bank && site === "Math" ? "Lesson " + g.lesson + " · " : "") +
        g.scene +
        (stage ? "" : " · " + g.guide + " • scripted guide"),
    ) + title(g.title);
  if (r.stage === "offer")
    html +=
      para(g.objective) +
      '<div class="paths">' +
      g.routes
        .map(
          (x, i) =>
            '<button data-act="accept" data-i="' +
            i +
            '"><strong>' +
            esc(x) +
            "</strong><span>" +
            (i ? "Build after the first task." : "Build before the final task.") +
            "</span></button>",
        )
        .join("") +
      "</div>";
  if (r.stage === "scan")
    html += para("Find a clue to open your first task.") + primary("scan", "Scan " + g.object);
  if (r.stage === "work")
    html +=
      work(g, r) + (r.bag.length ? details("Materials in your pack", para(r.bag.join(" + "))) : "");
  if (r.stage === "craft")
    html +=
      para(
        "You earned " + r.bag.join(" and ") + ". Select both materials to make a " + g.creation + ".",
      ) +
      row(
        r.bag.map((m, i) => btn("material", (ingredients.includes(m) ? "✓ " : "") + m, i)).join(""),
      ) +
      blueprint(ingredients.length) +
      para("Preview · " + (ingredients.join(" + ") || "Empty tray")) +
      primary("craft", "Craft " + g.creation);
  if (r.stage === "place")
    html +=
      para("Choose a dry plot for your " + g.creation + ". You can change it later in Build.") +
      row(
        ["West", "South", "East", "Reef"]
          .map((x, i) => btn("place", x + (d.lots[i] ? " · occupied" : ""), i))
          .join(""),
      ) +
      btn("yard", "Manage plots");
  if (r.stage === "end")
    html =
      progress(g, r) +
      para("Trail reward · " + g.reward + " shells. Replays keep your original reward.") +
      row(primary("map", "Next trail") + btn("replay", "Play again"));
  if (r.stage !== "offer" && r.stage !== "end")
    html += details(
      "Journal options",
      btn("leave", "Abandon trail") +
        para("Clears this attempt. Placed buildings and earned shells stay."),
    );
  return (
    '<div class="split playing' +
    (stage ? " featured" : "") +
    '">' +
    (stage || map()) +
    panel(html) +
    "</div>"
  );
}
function yard() {
  return (
    '<div class="split">' +
    map() +
    panel(
      title("Signal yard") +
        para(
          "Complete a trail task to earn building materials. Each finished house can light the shore.",
        ) +
        Object.entries(d.lots)
          .map(
            ([i, b]) =>
              "<h3>" +
              ["West", "South", "East"][i] +
              " · " +
              esc(games[b.id].creation) +
              "</h3>" +
              row(
                parts
                  .map((p, j) =>
                    btn("part", (b.parts.includes(p) ? "Remove " : "Add ") + p, i + "-" + j),
                  )
                  .join(""),
              ) +
              row(
                btn("light", b.lit ? "Turn light off" : "Turn light on", i) +
                  btn("remove", "Clear plot", i),
              ),
          )
          .join("") +
        "<h3>Shell market</h3>" +
        row(
          ["Gold sail", "Red cap"]
            .map((x, i) =>
              d.bought.includes(x) ? para(x + " owned") : btn("buy", x + " · 2 shells", i),
            )
            .join(""),
        ) +
        btn("book", "Return to journal"),
    ) +
    "</div>"
  );
}
function recap() {
  return panel(
    title(screen === "family" ? "Family field notes" : "Trail journal") +
      para("Progress is stored in this browser. Anyone using this profile can see it.") +
      (screen === "family"
        ? '<label>Suggest a trail<select id="goal"><option value="">Any trail</option>' +
          games
            .map(
              (g) =>
                "<option " +
                (d.goal === g.title ? "selected" : "") +
                ">" +
                esc(g.title) +
                "</option>",
            )
            .join("") +
          '</select></label><label>Wrap up after<select id="limit">' +
          [0, 5, 10, 20, 30, 45, 60]
            .map(
              (n) =>
                '<option value="' +
                n +
                '" ' +
                (n === d.limit ? "selected" : "") +
                ">" +
                (n ? n + " minutes" : "No reminder") +
                "</option>",
            )
            .join("") +
          "</select></label>"
        : "<h3>Active trails · " + d.active.length + " of 3</h3>" + roster(d.active)) +
      "<h3>Learning map</h3>" +
      games
        .map((g, i) =>
          details(
            g.title +
              " · " +
              (d.records[i]?.done ? "Complete" : d.active.includes(i) ? "Active" : "Available"),
            progress(g, d.records[i] || record()) + btn("go", "Visit trail", i),
          ),
        )
        .join("") +
      btn("map", "Return to island"),
  );
}
function draw(msg = "", focus = true) {
  save();
  tell(msg);
  document.body.classList.toggle("calm", !!d.calm);
  if (screen === "studio") {
    root.replaceChildren();
    studio(
      root,
      templates,
      validate,
      (g) => start(g, true),
      () => navigate("map"),
    );
    return;
  }
  root.innerHTML =
    '<div class="row heading">' +
    label(
      (trial ? "Studio preview" : games === bank ? site + " expeditions" : "Teacher game") +
        " · " +
        coins(d, games) +
        " shells",
    ) +
    (trial
      ? btn("studio", "Back to editor")
      : games !== bank
        ? btn("reset", "Main island")
        : row(
            btn(
              "book",
              d.active.length + (d.active.length === 1 ? " active trail" : " active trails"),
            ) + btn("family", "My progress"),
          )) +
    "</div>" +
    (screen === "map"
      ? home()
      : screen === "mission"
        ? mission()
        : screen === "yard"
          ? yard()
          : recap());
  if (focus) {
    root.querySelector("h2")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (!d.calm && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      root.querySelector(".paint")?.animate(
        [
          { opacity: 0.55, transform: "scale(1.025)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 420, easing: "ease-out" },
      );
  }
}
function start(g, preview) {
  if (validate(g)) return tell(validate(g));
  trial = preview;
  games = [g];
  key = "fieldwork.custom." + JSON.stringify(g);
  if (trial) d = fresh();
  else load();
  go(0);
}
function go(i) {
  id = i;
  [d.x, d.y] = stop(games, i);
  d.records[i] ??= record();
  ingredients = [];
  screen = "mission";
  draw();
}
function navigate(a, msg) {
  if (a === "reset" || (a === "studio" && trial)) {
    games = bank;
    key = "fieldwork.v1." + site;
    trial = false;
    load();
  }
  screen = a === "reset" ? "map" : a;
  draw(msg);
}
load();
const unit = new URLSearchParams(location.search).get("unit");
const initial = bank.findIndex((g) => g.unit === unit);
if (initial >= 0) go(initial);
else draw("", false);
function move(i) {
  const x = d.x + [-1, 0, 1, 0][i],
    y = d.y + [0, -1, 0, 1][i];
  if (!walkable(x, y)) return tell("Water ahead. Try another direction.");
  d.x = x;
  d.y = y;
  const index = games.findIndex((_, i) => stop(games, i).join() === [x, y].join());
  root.querySelector(".land").innerHTML = world(d, games, index);
  root.querySelector(".land").style.transformOrigin =
    ((x + 0.5) * 100) / 11 + "% " + ((y + 0.5) * 100) / 9 + "%";
  tell(
    "Column " +
      x +
      ", row " +
      y +
      ". " +
      (games[index] ? name(index) + " is here. Press Enter." : "Keep exploring."),
  );
  save();
}
function speak(text) {
  const fallback = () => {
    root.querySelector(".transcript")?.setAttribute("open", "");
    tell("Audio unavailable. Use the transcript.");
  };
  try {
    const line = new SpeechSynthesisUtterance(text);
    line.lang = "en-US";
    line.rate = 0.9;
    line.onerror = fallback;
    speechSynthesis.cancel();
    speechSynthesis.speak(line);
  } catch {
    fallback();
  }
}
function refresh(a, i) {
  const old = window.scrollY;
  draw("", false);
  const b = [...root.querySelectorAll("[data-act]")].find(
    (x) => x.dataset.act === a && x.dataset.i === String(i),
  );
  (b || root.querySelector(".task button") || root.querySelector("h2"))?.focus({
    preventScroll: true,
  });
  window.scrollTo(0, old);
}
root.addEventListener("click", (e) => {
  const hit = e.target.closest(".chart-touch");
  if (!hit) return;
  const rect = hit.getBoundingClientRect();
  const min = games[id].steps[d.records[id].step].kind === "graph" ? 0 : -3;
  const cell = (f) => Math.max(0, Math.min(6, Math.floor(f * 7)));
  const x = min + cell((e.clientX - rect.left) / rect.width);
  const y = min + 6 - cell((e.clientY - rect.top) / rect.height);
  root.querySelector('[data-act="point"][data-i="' + x + " " + y + '"]')?.click();
});
document.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-act]");
  if (!button) return;
  const { act: a, i: v } = button.dataset,
    i = Number(v),
    g = games[id],
    r = d.records[id],
    s = g?.steps[r?.step];
  if (["map", "book", "family", "yard", "studio", "reset"].includes(a)) return navigate(a);
  if (a === "sound") {
    d.sound = !d.sound;
    chime(a, d.sound);
    return refresh(a, v);
  }
  if (!["check", "craft", "place"].includes(a)) chime(a, d.sound);
  if (a === "go") return go(i);
  if (a === "move") return move(i);
  if (a === "zoom") {
    zoom = !zoom;
    return refresh(a, v);
  }
  if (a === "calm") {
    d.calm = !d.calm;
    return refresh(a, v);
  }
  if (a === "buy") {
    const item = ["Gold sail", "Red cap"][i];
    if (coins(d, games) < 2 || d.bought.includes(item))
      return tell("Earn two shells by finishing a trail.");
    d.bought.push(item);
    return draw(item + " equipped.");
  }
  if (a === "part") {
    const [lot, j] = v.split("-"),
      b = d.lots[lot],
      part = parts[j];
    if (part !== "Walls" && !b.parts.includes("Walls")) return tell("Start with walls.");
    if (b.parts.includes(part)) b.parts = part === "Walls" ? [] : b.parts.filter((x) => x !== part);
    else b.parts.push(part);
    if (b.parts.length < 4) b.lit = false;
    return refresh(a, v);
  }
  if (a === "remove") {
    delete d.lots[i];
    return draw("Plot cleared.");
  }
  if (a === "light") {
    const b = d.lots[i];
    if (b.parts.length < 4) return tell("Finish the walls, door, window and roof first.");
    b.lit = !b.lit;
    return refresh(a, v);
  }
  if (a === "leave" || a === "replay") {
    d.active = d.active.filter((n) => n !== id);
    d.records[id] = { ...record(), done: r.done };
    return a === "leave" ? navigate("book") : go(id);
  }
  if (a === "accept") {
    if (d.active.length >= 3) return tell("Your journal is full. Finish or abandon a trail first.");
    d.active.push(id);
    r.route = i;
    r.stage = "scan";
    return draw();
  }
  if (a === "scan") {
    r.stage = "work";
    return draw("Clue found. The first task is open.");
  }
  if (a === "material") {
    const m = r.bag[i];
    ingredients = ingredients.includes(m) ? ingredients.filter((x) => x !== m) : [...ingredients, m];
    return refresh(a, v);
  }
  if (a === "craft") {
    if (!g.recipe.every((x) => ingredients.includes(x)))
      return tell("Check the tray. Your design needs both materials.");
    chime("craft", d.sound);
    r.stage = "place";
    r.bag = [];
    return draw("Ready to place your creation.");
  }
  if (a === "place") {
    if (i > 2) return tell("The reef floods at high tide. Choose dry land.");
    if (d.lots[i]) return tell("That spot is taken. Choose another or clear a plot in Build.");
    chime("place", d.sound);
    d.lots[i] = { id, parts: [...parts], lit: true };
    r.stage = "work";
    return draw("Your signal is shining. Finish the trail.");
  }
  if (a === "speak") return speak(s.kind === "listen" ? s.prompt : g.clue);
  if (a === "hint") {
    r.help[r.step] = true;
    refresh(a, v);
    return tell(s.hint);
  }
  if (a === "coin") {
    r.draft = String(Math.max(0, Math.min(99, Number(r.draft || 0) + i)));
    refresh(a, v);
    return;
  }
  if (a === "check") {
    const value = answer(s, r.draft);
    if (value === "") return tell("Try a response first.");
    if (!check(r, g, value)) {
      if (r.tries[r.step] >= 2 && r.step < g.steps.length - 1) r.help[r.step] = true;
      refresh(a, v);
      return tell(s.repair);
    }
    chime(r.stage === "end" ? "end" : "check", d.sound);
    if (r.stage === "end") d.active = d.active.filter((n) => n !== id);
    return draw(
      s.kind === "write"
        ? "Key words found in order. Review the sentence with a reader."
        : "That works!",
    );
  }
  if (a === "point") r.draft = v;
  if (a === "pick") r.draft = s.parts.split("|")[i];
  if (a === "tile") r.draft = [r.draft, v].filter(Boolean).join(",");
  if (a === "undo") r.draft = r.draft.split(",").slice(0, -1).join(",");
  if (a === "plus" || a === "minus") {
    const pair = (r.draft || "0 0").split(" ").map(Number);
    pair[i] = Math.max(0, Math.min(9, pair[i] + (a === "plus" ? 1 : -1)));
    r.draft = pair.join(" ");
  }
  refresh(a, v);
  if (a === "plus" || a === "minus") {
    const controls = root.querySelectorAll(".task [data-act=" + a + "]");
    if (!button.classList.contains("fruit-target")) controls[i]?.focus({ preventScroll: true });
    if (!d.calm && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      root
        .querySelectorAll(".fruit-target")
        [i]?.animate([{ transform: "translateY(-4px)" }, { transform: "translateY(0)" }], {
          duration: 160,
        });
  }
});
root.addEventListener("input", (e) => {
  const el = e.target,
    r = d.records[id];
  if (el.id === "note") r.note = el.value;
  if (el.id === "mass" || el.id === "draft") {
    const other = root.querySelector(el.id === "mass" ? "#draft" : "#mass");
    if (other) other.value = el.value;
    r.draft = el.value;
    const art = root.querySelector("#art");
    if (art && games === bank) art.innerHTML = illustrate(games[id], r) + sceneTargets(games[id], r);
    const out = root.querySelector("#scale");
    if (out) out.textContent = scale(games[id].steps[r.step].parts.split("|"), el.value);
  }
  if (el.id === "goal") d.goal = el.value;
  if (el.id === "limit") {
    d.limit = Number(el.value);
    started = Date.now();
  }
  save();
});
root.addEventListener("change", async (e) => {
  if (e.target.id !== "custom") return;
  try {
    const f = e.target.files[0];
    if (!f || f.size > 100000) throw Error();
    start(JSON.parse(await f.text()), false);
  } catch {
    tell("Choose a valid Fieldwork file under 100 KB.");
  }
});
document.addEventListener("keydown", (e) => {
  const i = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].indexOf(e.key);
  if (e.target.closest(".grid") && i >= 0) {
    e.preventDefault();
    const [x, y] = e.target.dataset.i.split(" ").map(Number);
    root
      .querySelector(`[data-act="point"][data-i="${x + [-1, 0, 1, 0][i]} ${y + [0, 1, 0, -1][i]}"]`)
      ?.focus();
  } else if (screen === "map" && !e.target.closest("input,textarea,select")) {
    if (i >= 0) {
      e.preventDefault();
      move(i);
    }
    if (e.key === "Enter" && !e.target.closest("button,summary")) {
      const n = games.findIndex((_, i) => stop(games, i).join() === [d.x, d.y].join());
      if (games[n]) go(n);
    }
  }
});
setInterval(() => {
  if (d.limit && Date.now() - started >= 60000 * d.limit && screen !== "studio") {
    started = Date.now();
    navigate("family", "Time for a break. Your trail is ready to resume when you return.");
  }
}, 10000);

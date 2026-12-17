import { CATALOG } from "./engine/catalog.js";
import { ENGINES } from "./engine/biomes.js";

const app = document.getElementById("dir-app");
const params = new URLSearchParams(location.search);
const filters = document.createElement("form");
filters.className = "dir-filters";
const unit = select(
  "unit",
  "Unit",
  ["all", ...new Set(CATALOG.map((mission) => String(mission.unit)))],
  params.get("unit") || "all",
);
const genre = select(
  "genre",
  "Genre",
  ["all", ...Object.keys(ENGINES)],
  params.get("genre") || "all",
);
const time = select("time", "Time", ["all", "short", "finale"], params.get("time") || "all");
const query = document.createElement("input");
query.type = "search";
query.placeholder = "Search title or skill";
query.value = params.get("q") || "";
query.setAttribute("aria-label", "Search");
filters.append(unit.wrap, genre.wrap, time.wrap, query);
const results = document.createElement("div");
results.id = "dir-results";
results.className = "dir-grid";
app.append(filters, results);

function draw() {
  const text = query.value.trim().toLowerCase();
  const rows = CATALOG.filter((mission) => {
    if (unit.control.value !== "all" && String(mission.unit) !== unit.control.value) return false;
    if (genre.control.value !== "all" && mission.engine !== genre.control.value) return false;
    if (time.control.value === "short" && mission.minutes > 15) return false;
    if (time.control.value === "finale" && mission.kind !== "review") return false;
    if (!text) return true;
    return [
      mission.title.en,
      mission.title.es,
      mission.curriculumTitle.en,
      mission.standard,
      mission.objective.en,
    ]
      .join(" ")
      .toLowerCase()
      .includes(text);
  });
  results.replaceChildren();
  for (const mission of rows) {
    const card = document.createElement("article");
    card.className = "dir-card";
    const img = document.createElement("img");
    img.src = mission.preview;
    img.alt = "";
    img.className = "swatch";
    const title = document.createElement("h2");
    title.textContent = mission.title.en;
    const meta = document.createElement("p");
    meta.className = "meta";
    const lesson =
      mission.kind === "review" ? "Unit finale" : `Lesson ${mission.unit}-${mission.lesson}`;
    meta.textContent = `${lesson} · ${mission.curriculumTitle.en} · ${ENGINES[mission.engine].en} · ${mission.minutes} min`;
    const objective = document.createElement("p");
    objective.textContent = mission.objective.en;
    const play = document.createElement("a");
    play.className = "play";
    play.href = mission.url;
    play.textContent = "Play";
    card.append(img, title, meta, objective, play);
    results.append(card);
  }
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.textContent = "No missions match those filters.";
    results.append(empty);
  }
}

for (const node of [unit.control, genre.control, time.control, query])
  node.addEventListener("input", draw);
draw();

function select(name, label, values, current) {
  const wrap = document.createElement("label");
  wrap.textContent = label;
  const control = document.createElement("select");
  control.name = name;
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent =
      value === "all"
        ? "All"
        : value === "short"
          ? "Under 15 min"
          : value === "finale"
            ? "Unit finales"
            : ENGINES[value]?.en || value;
    if (value === current) option.selected = true;
    control.append(option);
  }
  wrap.append(control);
  return { wrap, control };
}

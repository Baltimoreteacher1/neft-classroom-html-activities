import { COLORS } from "./engine/biomes.js";
import { CATALOG } from "./engine/catalog.js";
import { loadSave, writeSave } from "./engine/save.js";

const save = loadSave();
const app = document.getElementById("hub-app");
const units = [...new Set(CATALOG.map((mission) => mission.unit))];

const picker = document.createElement("section");
picker.className = "hub-card";
const heading = document.createElement("h2");
heading.textContent = "Courier";
picker.append(heading);
const colors = document.createElement("div");
colors.className = "axiom-actions";
COLORS.forEach((color, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = `Color ${index + 1}`;
  button.style.background = color;
  button.setAttribute("aria-pressed", String(save.character.color === index));
  button.addEventListener("click", () => {
    save.character.color = index;
    writeSave(save);
    for (const node of colors.querySelectorAll("button"))
      node.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
  });
  colors.append(button);
});
const bodies = document.createElement("div");
bodies.className = "axiom-actions";
["Scout", "Pilot", "Keeper", "Builder"].forEach((name, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.setAttribute("aria-pressed", String(save.character.body === index));
  button.addEventListener("click", () => {
    save.character.body = index;
    writeSave(save);
    for (const node of bodies.querySelectorAll("button"))
      node.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
  });
  bodies.append(button);
});
picker.append(colors, bodies);

const resume = Object.entries(save.missions).find(([, row]) => row && !row.done);
if (resume) {
  const mission = CATALOG.find((item) => item.id === resume[0]);
  if (mission) {
    const link = document.createElement("a");
    link.className = "play";
    link.href = mission.url;
    link.textContent = `Continue ${mission.title.en}`;
    picker.append(link);
  }
}

const grid = document.createElement("div");
grid.className = "hub-grid";
for (const unit of units) {
  const finale = CATALOG.find((mission) => mission.unit === unit && mission.kind === "review");
  const card = document.createElement("article");
  card.className = "hub-card";
  const title = document.createElement("h2");
  title.textContent = `Unit ${unit}`;
  const text = document.createElement("p");
  text.textContent = finale?.objective.en || "";
  const play = document.createElement("a");
  play.className = "play";
  play.href = finale.url;
  play.textContent = finale.title.en;
  const list = document.createElement("p");
  const sample = CATALOG.find((mission) => mission.unit === unit && mission.kind !== "review");
  const all = document.createElement("a");
  all.href = `/curriculum/axiom-legends/directory/?unit=${unit}`;
  all.textContent = "All missions in this unit";
  list.append(all);
  card.append(title, text, play, list);
  if (sample) card.dataset.sample = sample.id;
  grid.append(card);
}
app.append(picker, grid);

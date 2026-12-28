// Every line "Math at the table" reads aloud, as JSON for build-audio.py: { group, lang, text }.
import { readdirSync, readFileSync } from "node:fs";
import { phrase, verbWord } from "../../assets/family-table/mural-words.mjs";

const DIR = new URL("../../assets/family-table/", import.meta.url);
const read = (rel) => JSON.parse(readFileSync(new URL(rel, DIR), "utf8"));
const out = [];
const add = (group, pair) => {
  for (const lang of ["en", "es"])
    out.push({ group, lang, text: (lang === "es" ? pair.spokenEs : pair.spoken) || pair[lang] });
};
/** A line is read aloud when its entry says so ("say": 1). */
function walk(group, node) {
  if (!node || typeof node !== "object") return;
  if (node.say) add(group, node);
  else for (const child of Object.values(node)) walk(group, child);
}
walk("common", read("common.json"));
// Written out in full: these are the table's own deals, not the curriculum lessons folder.
for (const file of readdirSync(new URL("../../assets/family-table/lessons/", import.meta.url)))
  walk(file.replace(".json", ""), read(`lessons/${file}`));
const mural = read("mural.json");
walk("mural", [mural.ui, mural.math]);
const { colors, things, verbs } = mural.words;
for (const color of colors)
  for (const thing of things)
    add("mural", { en: phrase(color, thing, "en"), es: phrase(color, thing, "es") });
for (const verb of verbs) add("mural", { en: verbWord(verb, "en"), es: verbWord(verb, "es") });
process.stdout.write(JSON.stringify(out));

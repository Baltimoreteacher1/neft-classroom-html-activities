// Prints every narrated line as JSON: [{ key, lang, text }]. Input to build-audio.py (the one source is scenes.mjs).

import { CASES } from "../../assets/casefile/language-cases.mjs";
import { buildScene, TEMPLATE_IDS } from "../../assets/casefile/scenes.mjs";

const out = [];
for (const id of TEMPLATE_IDS)
  buildScene(id).steps.forEach((st, i) => {
    for (const lang of ["en", "es"])
      out.push({ key: `${id}.${lang}.${i}`, lang, text: st.say[lang] });
  });
for (const c of Object.values(CASES))
  for (const k of c.clues)
    for (const lang of ["en", "es"])
      out.push({ key: `case-${c.id}.${lang}.${k.id}`, lang, text: k.link[lang] });
process.stdout.write(JSON.stringify(out));

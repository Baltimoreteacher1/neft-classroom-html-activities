// BCPSS Writing Lab — worked examples for the "Learn it" cards, read from a unit's own writing data.
// Pure (no DOM) so tools/bcpss-writing-guide.test.mjs can check every unit's data produces a usable example.
import { splitSentences } from "./wl-coach.js";

export const byLevelOf = (o, level) => o?.[level] ?? o?.l3_4 ?? "";
export const modelSentences = (w, level) => splitSentences(byLevelOf(w.model, level));

const clip = (s) => String(s || "").replace("___", "…");

/** Worked example rows [label-en, label-es, text] for a step, taken from the unit's own data. */
export function exampleRows(key, w, level) {
  const byLevel = (o) => byLevelOf(o, level);
  switch (key) {
    case "audience": {
      const idea = modelSentences(w, level)[0];
      return (
        idea && [
          ["Reader", "Lector", "A younger student"],
          ["An idea for that reader", "Una idea para ese lector", idea],
        ]
      );
    }
    case "notes": {
      const n = w.notes?.[0];
      return (
        n && [
          ["Source sentence", "Oración del texto", n.sentence],
          ["My note", "Mi nota", n.note],
        ]
      );
    }
    case "bbs": {
      const b = w.bbs?.[0];
      return (
        b && [
          ["Beginning", "Comienzo", `${b.kernel} …`],
          ["Because", "Porque", `${b.kernel} because ${b.because}`],
          ["But", "Pero", `${b.kernel} but ${b.but}`],
          ["So", "Así que", `${b.kernel} so ${b.so}`],
        ]
      );
    }
    case "expand": {
      const e = w.expand?.[0];
      return (
        e && [
          ["Short sentence", "Oración corta", e.kernel],
          ["Questions answered", "Preguntas respondidas", Object.keys(e.parts || {}).join(", ")],
          ["Stretched sentence", "Oración ampliada", e.model],
        ]
      );
    }
    case "frag": {
      const f = (w.fragments || []).find((x) => !x.is_sentence && x.fix);
      return (
        f && [
          ["Fragment", "Fragmento", f.text],
          ["Complete sentence", "Oración completa", f.fix],
        ]
      );
    }
    case "appos": {
      const a = w.appositives?.[0];
      return (
        a && [
          ["Sentence", "Oración", clip(a.sentence)],
          ["Appositive", "Aposición", a.options?.[a.answer]],
          ["Together", "Todo junto", a.model],
        ]
      );
    }
    case "sub": {
      const s = w.subordinate?.[0];
      return (
        s && [
          ["Clue word", "Palabra clave", s.conjunction],
          ["Idea", "Idea", s.stem],
          ["Sentence", "Oración", s.model],
        ]
      );
    }
    case "plan": {
      const p = w.spo;
      return [
        ["Topic sentence frame", "Marco de oración principal", byLevel(p.topic)],
        [
          "Detail notes",
          "Notas de detalle",
          (p.details || [])
            .slice(0, 3)
            .map((d) => d.note)
            .join(" · "),
        ],
        ["Concluding frame", "Marco de conclusión", byLevel(p.conclusion)],
      ];
    }
    case "revise": {
      const sentences = modelSentences(w, level);
      return [
        ["A question to ask", "Una pregunta para hacerte", w.revise?.[0]],
        [
          "A strong sentence from the model",
          "Una oración fuerte del modelo",
          sentences[1] || sentences[0],
        ],
      ];
    }
    case "mpo": {
      const m = w.mpo;
      return (
        m && [
          ["Thesis", "Tesis", m.thesis],
          ["Body paragraph 1 topic", "Tema del párrafo de desarrollo 1", m.paragraphs?.[0]?.topic],
          ["Conclusion", "Conclusión", m.conclusion],
        ]
      );
    }
    default:
      return null;
  }
}


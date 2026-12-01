#!/usr/bin/env node
// Build access-practice-lab/prototypes/cause-effect/data.json.
// The English mentor sentence and its chunk roles come from the unit seed (single source of truth);
// the Spanish lines and the 3D scene captions are authored here and need a native Spanish reviewer before the flag is lifted.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const { default: unit } = await import(`${ROOT}db/seeds/bcpss/v2/units/g3-ela-u4.mjs`);
const [c0, c1, , c3] = unit.mentor.chunks;
const ES = {
  chunks: [
    "Como la pintora veía el puerto todos los días,",
    "su arte está lleno de barcos.",
    "Como resultado,",
    "los vecinos se sienten orgullosos de su ciudad.",
  ],
  roles: ["Causa", "Efecto", "Palabras que unen", "Efecto en las personas"],
};
const roleEn = ["Cause", "Effect", "Linking words", "Effect on people"];
const clean = (s) =>
  s.replace(/^(Because|As a result,|Como resultado,|Como)\s+/i, "").replace(/[.,]$/, "");
const out = {
  schema: 1,
  source:
    "db/seeds/bcpss/v2/units/g3-ela-u4.mjs (mentor); Spanish and 3D captions authored in tools/wida-slice/build-proto-data.mjs",
  reviewStatus: {
    english: "from seed",
    spanish: "NOT reviewed by a native speaker",
    threeD: "NOT reviewed",
  },
  sentence: {
    en: unit.mentor.text,
    es: ES.chunks.slice(0, 2).join(" ") + " " + ES.chunks.slice(2).join(" "),
  },
  diagram: [
    {
      id: "cause",
      icon: "harbor",
      lead: { en: "Because", es: "Como" },
      role: { en: roleEn[0], es: ES.roles[0] },
      text: { en: clean(c0.text), es: clean(ES.chunks[0]) },
      ask: c0.ask,
    },
    {
      id: "effect1",
      icon: "painting",
      link: { en: "so", es: "así que" },
      role: { en: roleEn[1], es: ES.roles[1] },
      text: { en: clean(c1.text), es: clean(ES.chunks[1]) },
      ask: c1.ask,
    },
    {
      id: "effect2",
      icon: "neighbors",
      link: { en: "As a result,", es: "Como resultado," },
      role: { en: roleEn[3], es: ES.roles[3] },
      text: { en: clean(c3.text), es: clean(ES.chunks[3]) },
      ask: c3.ask,
    },
  ],
  scene: [
    {
      id: "cause",
      role: { en: "Cause", es: "Causa" },
      text: { en: "A ball rolls down the ramp.", es: "Una pelota rueda por la rampa." },
    },
    {
      id: "effect1",
      role: { en: "Effect", es: "Efecto" },
      text: {
        en: "Because the ball rolled, it hits the paint cup and paint splashes.",
        es: "Como la pelota rodó, golpea el vaso de pintura y la pintura salpica.",
      },
    },
    {
      id: "effect2",
      role: { en: "Effect", es: "Efecto" },
      text: {
        en: "As a result, the empty canvas shows a bright picture.",
        es: "Como resultado, el lienzo vacío muestra una imagen brillante.",
      },
    },
  ],
  ui: {
    en: {
      title: "Cause and effect, step by step",
      play: "Play",
      pause: "Pause",
      step: "Next step",
      back: "Back",
      restart: "Start over",
      stepOf: "Step {n} of {t}",
      motionOff: "Motion is off because your device asks for less motion. Use the step buttons.",
      show3d: "Try the 3D paint scene",
      showPicture: "Show the picture instead",
      view3d: "3D view. Drag or use the arrow keys to turn it.",
      resetView: "Reset view",
      flagOff: "This prototype is switched off.",
      lang: "Language",
      slow: "This device is slow, so the picture is shown instead.",
    },
    es: {
      title: "Causa y efecto, paso a paso",
      play: "Reproducir",
      pause: "Pausar",
      step: "Siguiente paso",
      back: "Atrás",
      restart: "Empezar de nuevo",
      stepOf: "Paso {n} de {t}",
      motionOff:
        "El movimiento está apagado porque tu dispositivo pide menos movimiento. Usa los botones de paso.",
      show3d: "Probar la escena 3D de pintura",
      showPicture: "Mostrar la imagen",
      view3d: "Vista 3D. Arrastra o usa las flechas para girarla.",
      resetView: "Restablecer vista",
      flagOff: "Este prototipo está apagado.",
      lang: "Idioma",
      slow: "Este dispositivo es lento, así que se muestra la imagen.",
    },
  },
};
fs.writeFileSync(
  `${ROOT}access-practice-lab/prototypes/cause-effect/data.json`,
  `${JSON.stringify(out, null, 2)}\n`,
);
console.log("data.json written");

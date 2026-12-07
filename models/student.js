// Student page for the Visual Model Builder (models/student.js). Reads the model from ?m=, validates it, and
// mounts the shared student experience. No sign-in, no storage, no network beyond this site's own files.
import { decodeModel } from "./lib/codec.js";
import { findEntry, loadEntries } from "./lib/vocab-model.js";
import { L, mountModel } from "./lib/views.js";

const stage = document.getElementById("vm-stage");
const title = document.getElementById("vm-title");
const lead = document.getElementById("vm-lead");
const full = document.getElementById("vm-full");

const TITLES = {
  eq: ["Solve on the balance", "Resuelve en la balanza", "Do the same thing to both sides until the letter is alone.", "Haz lo mismo en los dos lados hasta que la letra quede sola."],
  ratio: ["Ratio model", "Modelo de razón", "Use the picture to find the missing amount.", "Usa el dibujo para encontrar la cantidad que falta."],
  vocab: ["Word study", "Estudio de palabras", "Read the meaning, sort the examples, then say it in a sentence.", "Lee el significado, clasifica los ejemplos y dilo en una oración."],
};

function notFound() {
  title.textContent = "This link is not complete";
  lead.innerHTML = L("both", "Ask your teacher for the class link again.", "Pídele a tu maestro o maestra el enlace otra vez.");
  stage.innerHTML = "";
}

async function start() {
  const res = decodeModel(new URLSearchParams(location.search).get("m") || "");
  if (!res.ok) return notFound();
  const { model } = res;
  const [en, es, leadEn, leadEs] = TITLES[model.kind];
  title.innerHTML = L(model.lang, en, es);
  lead.innerHTML = L(model.lang, leadEn, leadEs);
  if (model.lang === "es") document.documentElement.lang = "es";
  document.title = model.lang === "es" ? es : en;
  let entry;
  if (model.kind === "vocab") {
    try {
      entry = findEntry(await loadEntries(), model.id);
    } catch {
      entry = null;
    }
    if (!entry) return notFound();
  }
  stage.innerHTML = "";
  await mountModel(stage, model, { entry });
  if (stage.requestFullscreen) {
    full.hidden = false;
    full.addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()));
  }
}
start();

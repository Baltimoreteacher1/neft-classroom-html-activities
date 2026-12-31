/** Compare concentrate-to-water ratios with exact integer arithmetic. */
export function compareMix(concentrate, water, targetConcentrate, targetWater) {
  return Math.sign(concentrate * targetWater - water * targetConcentrate);
}

const recipes = [
  { concentrate: 1, water: 2, total: 6 },
  { concentrate: 2, water: 3, total: 10 },
  { concentrate: 2, water: 5, total: 14 },
];

export function mountRecipeLab(host, language) {
  let index = 0;
  let count = 1;
  let tested = false;
  let lang = language;
  const t = (en, es) => (lang === "es" ? es : en);
  const node = (tag, copy, className) => {
    const el = document.createElement(tag);
    if (copy) el.textContent = copy;
    if (className) el.className = className;
    return el;
  };
  const summary = node("summary");
  const body = node("div", "", "recipe-lab__body");
  const instruction = node("p");
  const model = node("div", "", "recipe-lab__model");
  const controls = node("div", "", "recipe-lab__controls");
  const slider = node("input");
  slider.type = "range";
  slider.min = "1";
  slider.id = "recipe-concentrate";
  const label = node("label");
  label.htmlFor = slider.id;
  const test = node("button");
  const next = node("button");
  test.type = next.type = "button";
  const feedback = node("p", "", "recipe-lab__feedback");
  feedback.setAttribute("role", "status");
  const talk = node("p", "", "recipe-lab__talk");
  controls.append(label, slider, test, next);
  body.append(instruction, model, controls, feedback, talk);
  host.replaceChildren(summary, body);

  function batch(name, concentrate, water) {
    const card = node("div", "", "recipe-lab__batch");
    const cups = node("div", "", "recipe-lab__cups");
    cups.setAttribute("aria-hidden", "true");
    for (let i = 0; i < concentrate + water; i++) {
      cups.append(node("span", "", i < concentrate ? "is-concentrate" : "is-water"));
    }
    card.append(
      node("strong", name),
      node("p", t(`${concentrate} concentrate + ${water} water`, `${concentrate} de concentrado + ${water} de agua`)),
      cups,
    );
    return card;
  }

  function render() {
    const recipe = recipes[index];
    const water = recipe.total - count;
    const result = compareMix(count, water, recipe.concentrate, recipe.water);
    summary.textContent = t("Recipe Lab: match the flavor", "Laboratorio de recetas: iguala el sabor");
    instruction.textContent = t(
      `Make a ${recipe.total}-cup batch that tastes like the original. Predict how much concentrate you’ll need, then move the slider and test your mix.`,
      `Prepara ${recipe.total} tazas con el mismo sabor que la receta original. Predice cuánto concentrado necesitarás, mueve el control y prueba tu mezcla.`,
    );
    model.replaceChildren(
      batch(t("Original recipe", "Receta original"), recipe.concentrate, recipe.water),
      batch(t("Your batch", "Tu mezcla"), count, water),
    );
    label.textContent = t("Cups of concentrate", "Tazas de concentrado");
    slider.max = String(recipe.total - 1);
    slider.value = String(count);
    slider.setAttribute("aria-valuetext", t(`${count} concentrate and ${water} water`, `${count} de concentrado y ${water} de agua`));
    test.textContent = t("Test my mix", "Probar mi mezcla");
    next.textContent = index === recipes.length - 1 ? t("Start over", "Volver a empezar") : t("Try a new recipe", "Probar otra receta");
    next.hidden = !tested || result !== 0;
    feedback.textContent = !tested ? "" : result < 0
      ? t("Weaker flavor. Your mix has less concentrate for each cup of water.", "Sabor más suave. Tu mezcla tiene menos concentrado por cada taza de agua.")
      : result > 0
        ? t("Stronger flavor. Your mix has more concentrate for each cup of water.", "Sabor más fuerte. Tu mezcla tiene más concentrado por cada taza de agua.")
        : t(
            `Same flavor! You multiplied both ingredients by ${count / recipe.concentrate}.`,
            `¡El mismo sabor! Multiplicaste ambos ingredientes por ${count / recipe.concentrate}.`,
          );
    talk.hidden = next.hidden;
    talk.textContent = t(
      "Explain it together: The flavor stayed the same because I multiplied both amounts by ___.",
      "Explíquenlo juntos: El sabor quedó igual porque multipliqué las dos cantidades por ___.",
    );
  }

  slider.addEventListener("input", () => {
    count = Number(slider.value);
    tested = false;
    render();
  });
  test.addEventListener("click", () => {
    tested = true;
    render();
  });
  next.addEventListener("click", () => {
    index = (index + 1) % recipes.length;
    count = 1;
    tested = false;
    render();
    slider.focus();
  });
  render();
  return (newLanguage) => {
    lang = newLanguage;
    render();
  };
}

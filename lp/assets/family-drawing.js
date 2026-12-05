// On-device family drawing-and-talk activity. Add one [data-family-drawing] mount per grade.
// The scene is an SVG made from a small, safe vocabulary of shapes; no response leaves the device.
const prompts = {
  "k-1": [
    ["Draw a place where you feel safe. What do you see, hear, or feel there?", "Dibuja un lugar donde te sientes a salvo. ¿Qué ves, oyes o sientes allí?"],
    ["Draw something that helps a plant grow. What does it need?", "Dibuja algo que ayuda a crecer a una planta. ¿Qué necesita?"],
    ["Draw a character on a little adventure. What happens first?", "Dibuja un personaje en una pequeña aventura. ¿Qué pasa primero?"]
  ],
  "2-3": [
    ["Sketch a place in your neighborhood. What makes it useful or special?", "Dibuja un lugar de tu comunidad. ¿Qué lo hace útil o especial?"],
    ["Draw a tiny problem and a helpful solution. How does the solution work?", "Dibuja un pequeño problema y una solución útil. ¿Cómo funciona la solución?"],
    ["Show a change from morning to night. What caused it?", "Muestra un cambio de la mañana a la noche. ¿Qué lo causó?"]
  ],
  "4-5": [
    ["Draw two ways to solve an everyday problem. Which would you choose, and why?", "Dibuja dos maneras de resolver un problema diario. ¿Cuál elegirías y por qué?"],
    ["Sketch a place before and after a change. What evidence shows the difference?", "Dibuja un lugar antes y después de un cambio. ¿Qué evidencia muestra la diferencia?"],
    ["Make a picture that teaches one fact about something you enjoy. What should viewers notice?", "Crea un dibujo que enseñe un dato sobre algo que disfrutas. ¿Qué deberían notar quienes lo vean?"]
  ],
  "6-8": [
    ["Draw a point of view about a topic you care about. What detail supports your view?", "Dibuja un punto de vista sobre un tema que te importa. ¿Qué detalle apoya tu idea?"],
    ["Map a change you would like to see in your community. Who could help make it happen?", "Representa un cambio que te gustaría ver en tu comunidad. ¿Quién podría ayudar a lograrlo?"],
    ["Sketch a moment from a story, article, or video. What clue shaped your interpretation?", "Dibuja un momento de un cuento, artículo o video. ¿Qué pista influyó en tu interpretación?"]
  ]
};

const vocab = [
  { id: "sun", en: "sun", es: "sol", shape: '<circle cx="0" cy="0" r="22"/><path d="M0-34v-8M0 34v8M-34 0h-8M34 0h8M-24-24l-6-6M24 24l6 6M24-24l6-6M-24 24l-6 6"/>' },
  { id: "house", en: "house", es: "casa", shape: '<path d="M-32-2L0-29 32-2v31H-32zM-8 29V7H8v22M14 4h9v9h-9z"/>' },
  { id: "tree", en: "tree", es: "árbol", shape: '<path d="M0-36l24 26H10l20 22H-30l20-22h-14zM-4 12h8v22h-8z"/>' },
  { id: "heart", en: "heart", es: "corazón", shape: '<path d="M0 29S-31 10-31-9a16 16 0 0 1 31-7 16 16 0 0 1 31 7C31 10 0 29 0 29z"/>' },
  { id: "star", en: "star", es: "estrella", shape: '<path d="M0-34l9 23 25 2-19 16 6 25L0 18l-21 14 6-25-19-16 25-2z"/>' }
];

const words = { en: { title: "Draw it. Talk it through.", intro: "Choose a picture prompt, add a few shapes, then tell the story in English. Home languages are welcome for planning and comparing ideas.", prompt: "Today's picture idea", pick: "Add to the picture", undo: "Undo", clear: "Start over", notes: "Words or sentences to practice (optional)", placeholder: "I notice… / I think… because…", saved: "Your note is saved on this device.", live: "Picture updated.", actions: ["Say it", "Sketch it", "Act it out"], sentence: ["I notice…", "I think… because…", "First… then…"], tips: ["Tell what you added and why. Try: I notice… because…", "Add shapes to show the idea. Label one shape with an English word.", "Act out one part. Your partner can describe what happened."] }, es: { title: "Dibújalo. Conversen.", intro: "Elijan una idea, agreguen algunas formas y cuenten la historia en inglés. Pueden usar el idioma del hogar para planear y comparar ideas.", prompt: "Idea para el dibujo", pick: "Agrega al dibujo", undo: "Deshacer", clear: "Empezar de nuevo", notes: "Palabras u oraciones para practicar (opcional)", placeholder: "I notice… / I think… because…", saved: "La nota se guarda en este dispositivo.", live: "Dibujo actualizado.", actions: ["Cuéntalo", "Dibújalo", "Represéntalo"], sentence: ["I notice…", "I think… because…", "First… then…"], tips: ["Cuenta qué agregaste y por qué. Prueba: I notice… because…", "Agrega formas para mostrar la idea. Pon una palabra en inglés a una forma.", "Representa una parte. Tu compañero puede describir qué pasó."] },
  langs: Object.fromEntries(vocab.map(v => [v.id, [v.en, v.es]]))
};

function mount(host) {
  if (!document.querySelector('link[data-family-drawing-css]')) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/lp/assets/family-drawing.css";
    stylesheet.dataset.familyDrawingCss = "true";
    document.head.append(stylesheet);
  }
  const grade = prompts[host.dataset.grade] ? host.dataset.grade : "k-1";
  const key = `family-drawing-${grade}-v1`;
  let lang = host.closest(".fr-root")?.dataset.frView === "es" ? "es" : "en";
  let current = 0;
  let shapes = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(saved?.shapes)) shapes = saved.shapes.filter((id) => vocab.some((item) => item.id === id)).slice(0, 24);
  } catch { /* private storage may be unavailable */ }
  host.innerHTML = `<section class="fd-card" aria-labelledby="fd-title-${grade}">
    <header class="fd-header"><span class="fd-kicker">A family art & language studio · Taller familiar de arte e idioma</span><h3 id="fd-title-${grade}"></h3><p data-fd-intro></p></header>
    <div class="fd-grid"><div class="fd-workbench"><div class="fd-prompt"><span data-fd-prompt-label></span><p data-fd-question></p><button type="button" class="fd-button fd-prompt-next" data-fd-next>Another idea · Otra idea</button></div>
      <div class="fd-paper-wrap"><svg class="fd-paper" viewBox="0 0 360 230" role="img" aria-labelledby="fd-art-title-${grade} fd-art-desc-${grade}"><title id="fd-art-title-${grade}">Family drawing canvas</title><desc id="fd-art-desc-${grade}">A picture made with selected shapes.</desc><rect class="fd-paper-bg" width="360" height="230" rx="22"/><g data-fd-shapes></g></svg></div>
      <div class="fd-palette"><span class="fd-label" data-fd-pick-label></span><div class="fd-stamps" role="group" aria-label="Picture shape choices"></div><div class="fd-actions"><button type="button" class="fd-button" data-fd-undo></button><button type="button" class="fd-button fd-button-light" data-fd-clear></button></div></div>
    </div><aside class="fd-language"><span class="fd-label">Choose a way to share · Elige cómo compartir</span><div class="fd-modes" role="group" aria-label="Choose how to share your idea"><button type="button" class="fd-mode" aria-pressed="true" data-fd-mode="0"></button><button type="button" class="fd-mode" aria-pressed="false" data-fd-mode="1"></button><button type="button" class="fd-mode" aria-pressed="false" data-fd-mode="2"></button></div><p class="fd-frame" data-fd-frame></p><label class="fd-label" for="fd-note-${grade}" data-fd-note-label></label><textarea id="fd-note-${grade}" data-fd-note rows="4"></textarea><p class="fd-private" data-fd-saved></p></aside></div><p class="fd-status" role="status" aria-live="polite"></p>
  </section>`;
  const $ = (selector) => host.querySelector(selector);
  const getPair = (en, es) => lang === "en" ? en : lang === "es" ? es : `${en} · ${es}`;
  const draw = () => {
    const group = $("[data-fd-shapes]");
    group.replaceChildren();
    shapes.forEach((id, index) => {
      const item = vocab.find((entry) => entry.id === id);
      const wrapper = document.createElementNS("http://www.w3.org/2000/svg", "g");
      const x = 52 + ((index * 67) % 258);
      const y = 54 + ((Math.floor(index / 4) * 74 + (index % 2) * 21) % 126);
      wrapper.setAttribute("transform", `translate(${x} ${y})`);
      wrapper.setAttribute("class", `fd-shape fd-shape-${id}`);
      wrapper.innerHTML = `<g>${item.shape}</g>`;
      group.append(wrapper);
    });
    try { localStorage.setItem(key, JSON.stringify({ shapes })); } catch { /* keep the activity usable */ }
  };
  const render = () => {
    const copy = words[lang === "es" ? "es" : "en"];
    const label = (key) => lang === "bilingual" ? `${words.en[key]} · ${words.es[key]}` : copy[key];
    $("h3").textContent = label("title");
    $("[data-fd-intro]").textContent = label("intro");
    $("[data-fd-prompt-label]").textContent = label("prompt");
    $("[data-fd-question]").textContent = getPair(...prompts[grade][current]);
    $("[data-fd-pick-label]").textContent = label("pick");
    $("[data-fd-note-label]").textContent = label("notes");
    $("[data-fd-note]").placeholder = copy.placeholder;
    $("[data-fd-saved]").textContent = label("saved");
    $("[data-fd-undo]").textContent = label("undo");
    $("[data-fd-clear]").textContent = label("clear");
    copy.actions.forEach((text, index) => { $(`[data-fd-mode="${index}"]`).textContent = lang === "bilingual" ? `${words.en.actions[index]} · ${words.es.actions[index]}` : text; });
    const modeIndex = Number($(".fd-mode[aria-pressed='true']")?.dataset.fdMode || 0);
    $("[data-fd-frame]").textContent = lang === "bilingual"
      ? `${words.en.tips[modeIndex]} · ${words.es.tips[modeIndex]} ${words.en.sentence[modeIndex]}`
      : `${copy.tips[modeIndex]} ${copy.sentence[modeIndex]}`;
    const group = $(".fd-stamps");
    group.replaceChildren(...vocab.map((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `fd-stamp fd-shape-${item.id}`;
      button.dataset.fdStamp = item.id;
      button.setAttribute("aria-label", getPair(...words.langs[item.id]));
      button.innerHTML = `<svg viewBox="-24 -24 48 48" aria-hidden="true"><g>${item.shape}</g></svg><span>${getPair(...words.langs[item.id])}</span>`;
      return button;
    }));
  };
  host.addEventListener("click", (event) => {
    const stamp = event.target.closest("[data-fd-stamp]");
    if (stamp) { if (shapes.length < 24) shapes.push(stamp.dataset.fdStamp); draw(); $(".fd-status").textContent = labelFor("live"); return; }
    if (event.target.closest("[data-fd-next]")) { current = (current + 1) % prompts[grade].length; render(); return; }
    if (event.target.closest("[data-fd-undo]")) { shapes.pop(); draw(); return; }
    if (event.target.closest("[data-fd-clear]")) { shapes = []; draw(); $(".fd-status").textContent = ""; return; }
    const mode = event.target.closest("[data-fd-mode]");
    if (mode) { host.querySelectorAll("[data-fd-mode]").forEach((button) => button.setAttribute("aria-pressed", String(button === mode))); render(); }
  });
  $("[data-fd-note]").addEventListener("input", (event) => {
    try { localStorage.setItem(`${key}-note`, event.target.value); } catch { /* optional note */ }
  });
  const updateLanguage = (event) => {
    const selected = event.detail?.lang;
    if (["en", "es", "bilingual"].includes(selected)) {
      lang = selected;
      render();
    }
  };
  const labelFor = (key) => lang === "bilingual" ? `${words.en[key]} · ${words.es[key]}` : words[lang][key];
  document.addEventListener("lp:lang", updateLanguage);
  document.addEventListener("family-resources:language", updateLanguage);
  try { $("[data-fd-note]").value = localStorage.getItem(`${key}-note`) || ""; } catch { /* optional note */ }
  render();
  draw();
}

if (!document.querySelector('link[data-family-drawing-css]')) {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = "/lp/assets/family-drawing.css";
  stylesheet.dataset.familyDrawingCss = "";
  document.head.append(stylesheet);
}
document.querySelectorAll("[data-family-drawing]").forEach(mount);

// A small, grade-aware pocket of family ideas. No identity, network requests, or sharing.
const CONFIG = Object.freeze({ key: "lp:family-pocket:v1", maxIdeas: 8 });
const root = document.querySelector('[data-fr-page="hub"]');
const workshop = root?.querySelector("[data-family-pathways]");
if (workshop) {
  let kind = "connect";
  let memory = {};
  try {
    const value = JSON.parse(localStorage.getItem(CONFIG.key) || "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) memory = value;
  } catch { /* The current visit still works when storage is blocked. */ }
  const grade = () => root.dataset.frActiveGrade || "k-1";
  const language = () => root.dataset.frView || "en";
  const text = (en, es) => language() === "es" ? es : language() === "bilingual" ? `${en} / ${es}` : en;
  const ideas = () => {
    const stored = memory[grade()];
    if (!Array.isArray(stored)) return [];
    return stored.filter((item) => item && typeof item.en === "string" && typeof item.es === "string" && typeof item.id === "string").slice(0, CONFIG.maxIdeas);
  };
  const status = (en, es) => { workshop.querySelector("[data-fp-status]").textContent = text(en, es); };
  const persist = () => {
    try { localStorage.setItem(CONFIG.key, JSON.stringify(memory)); }
    catch { workshop.querySelector("[data-fp-storage]").textContent = text("Storage is unavailable. Download your ideas before leaving this page.", "No hay almacenamiento disponible. Descargue sus ideas antes de salir de esta página."); }
  };
  const renderPocket = () => {
    const list = workshop.querySelector("[data-fp-saved-list]");
    list.replaceChildren();
    for (const idea of ideas()) {
      const item = document.createElement("li");
      const label = document.createElement("p"); label.className = "fr-bi";
      const en = document.createElement("span"); en.className = "fr-en"; en.lang = "en"; en.textContent = idea.en;
      const es = document.createElement("span"); es.className = "fr-es"; es.lang = "es"; es.textContent = idea.es;
      label.append(en, es);
      const remove = document.createElement("button"); remove.type = "button"; remove.dataset.fpRemove = idea.id;
      remove.textContent = text("Remove idea", "Quitar idea");
      item.append(label, remove); list.append(item);
    }
    workshop.querySelector("[data-fp-empty]").hidden = ideas().length > 0;
    const download = workshop.querySelector("[data-fp-download]");
    download.disabled = ideas().length === 0;
  };
  const setKind = (value) => {
    kind = ["connect", "try", "ask"].includes(value) ? value : "connect";
    for (const button of workshop.querySelectorAll("[data-fp-kind]")) button.setAttribute("aria-pressed", String(button.dataset.fpKind === kind));
    for (const panel of workshop.querySelectorAll("[data-fp-panel]")) panel.hidden = panel.dataset.fpPanel !== kind;
    status("", "");
  };
  const activePrompt = () => {
    const group = workshop.querySelector(`[data-fr-grade-panel="${grade()}"] [data-fp-panel="${kind}"]`);
    if (kind === "try") {
      const chosen = group.querySelector("[data-fp-subject]").value;
      return group.querySelector(`[data-fp-subject-idea="${chosen}"] [data-fp-prompt]`);
    }
    return group.querySelector("[data-fp-prompt]");
  };
  async function copyCurrentIdea() {
    const prompt = activePrompt();
    if (!prompt) return;
    const en = prompt.querySelector(".fr-en")?.textContent.trim() || "";
    const es = prompt.querySelector(".fr-es")?.textContent.trim() || "";
    const content = language() === "es" ? es : language() === "bilingual" ? `${en}\n${es}` : en;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(content);
    } catch {
      const field = document.createElement("textarea");
      field.value = content;
      field.setAttribute("readonly", "");
      field.className = "visually-hidden";
      document.body.append(field);
      field.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch { /* Clipboard may be blocked. */ }
      field.remove();
      if (!copied) {
        status("Copy is unavailable here. You can select the idea text.", "No se puede copiar aquí. Puede seleccionar el texto de la idea.");
        return;
      }
    }
    status("Idea copied. Paste it wherever you want to keep it.", "Idea copiada. Péguela donde quiera guardarla.");
  }

  workshop.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-fp-kind")) { setKind(button.dataset.fpKind); return; }
    if (button.hasAttribute("data-fp-copy")) { await copyCurrentIdea(); return; }
    if (button.hasAttribute("data-fp-save")) {
      const prompt = activePrompt();
      const en = prompt.querySelector(".fr-en").textContent.trim();
      const es = prompt.querySelector(".fr-es").textContent.trim();
      const id = `${kind}:${en}`;
      const current = ideas();
      if (current.some((item) => item.id === id)) { status("This idea is already in your pocket.", "Esta idea ya está en su bolsillo."); return; }
      if (current.length >= CONFIG.maxIdeas) { status("Your pocket has eight ideas. Remove one before adding another.", "Su bolsillo tiene ocho ideas. Quite una antes de añadir otra."); return; }
      memory[grade()] = [...current, { id, en, es }]; persist(); renderPocket();
      status("Idea kept for this grade.", "Idea guardada para este grado."); return;
    }
    if (button.hasAttribute("data-fp-remove")) {
      const current = ideas(); const index = current.findIndex((item) => item.id === button.dataset.fpRemove);
      memory[grade()] = current.filter((item) => item.id !== button.dataset.fpRemove); persist(); renderPocket();
      const next = workshop.querySelectorAll("[data-fp-remove]")[Math.min(index, ideas().length - 1)];
      (next || workshop.querySelector("[data-fp-save]")).focus({ preventScroll: true });
      status("Idea removed from this device.", "Idea quitada de este dispositivo."); return;
    }
    if (button.hasAttribute("data-fp-download")) {
      const content = [text("Our family ideas", "Nuestras ideas en familia"), text(`Grade: ${grade()}`, `Grados: ${grade()}`), "", ...ideas().map((item, i) => `${i + 1}. ${text(item.en, item.es)}`), "", text("A few ideas to try when they fit your day. These are optional.", "Ideas para probar cuando se adapten a su día. Son opcionales.")].join("\n\n");
      const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = `family-ideas-${grade()}.txt`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status("Your ideas are ready to keep.", "Sus ideas están listas para guardar.");
    }
  });
  workshop.addEventListener("change", (event) => {
    if (!event.target.matches("[data-fp-subject]")) return;
    const panel = event.target.closest('[data-fp-panel="try"]');
    for (const item of panel.querySelectorAll("[data-fp-subject-idea]")) item.hidden = item.dataset.fpSubjectIdea !== event.target.value;
    status("", "");
  });
  new MutationObserver(() => { renderPocket(); status("", ""); }).observe(root, { attributes: true, attributeFilter: ["data-fr-active-grade", "data-fr-view"] });
  setKind("connect"); renderPocket();
}

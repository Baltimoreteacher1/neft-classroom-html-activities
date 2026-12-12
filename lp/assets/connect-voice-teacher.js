import { installVoiceStyles, voiceRequest } from "./connect-voice.js";

const GUIDE = "https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning";
const LOCALES = { en: "English", es: "Español" };
const COPY = {
  en: {
    title: "My Teacher Voice",
    optional: "You can share a verified digital copy of your voice to read directions in selected classes. Students and families can choose a standard voice, turn off audio or read the directions.",
    process: "Use your own ElevenLabs account to record and verify your voice. ElevenLabs processes your samples and verifies that the voice belongs to you. The Language Page saves your permission and keeps generated directions in private storage.",
    guide: "Read the ElevenLabs recording and verification guide",
    prompt: "When you record, follow the provider’s script and recording length. Try a quiet room and practice how you say directions, feedback, questions and words such as evidence, ratio and equivalent fractions.",
    consent: "I am an adult. I authorize The Language Page to use my own verified voice for approved directions in the classrooms and languages I choose. I can withdraw this permission at any time.",
    begin: "Record my permission",
    pending: "Ask your site administrator for the address to share your verified voice privately. Once they approve the voice for your account, play a sample in each language you plan to use.",
    preview: "Play sample",
    regenerate: "Generate a new sample",
    language: "Sample language",
    previewOutput: "AI-generated sample of your voice",
    tags: "Languages",
    scope: "Classrooms",
    approve: "I listened to each selected language and approve using this voice for directions.",
    activate: "Save and use voice",
    pause: "Pause voice",
    withdraw: "Withdraw permission",
    delete: "Delete this voice from The Language Page",
    confirmDelete: "Confirm deletion",
    cancel: "Cancel",
    deletion: "This stops playback and removes the site’s saved audio and provider import. Remove the original model and samples from your ElevenLabs account if you want to delete those too.",
    saved: "Saved.",
    unavailable: "Teacher voice is unavailable right now.",
    missingPreview: "Play a sample in each selected language before approving.",
    needsReview: "Your voice is awaiting verification or is unavailable in this language. Ask your site administrator to check the private share.",
    revoked: "Your permission was withdrawn. Use Delete to remove the site’s audio and provider import.",
    deleted: "The site’s audio and provider import were deleted.",
    retryDelete: "Playback has stopped. Some deletion steps are pending. Try again or contact your site administrator.",
    active: "Your voice is active in the selected classes.",
    paused: "Your voice is paused.",
  },
  es: {
    title: "Mi voz docente",
    optional: "Puedes compartir una copia digital verificada de tu voz para leer instrucciones en las clases que elijas. Estudiantes y familias pueden elegir una voz estándar, apagar el audio o leer las instrucciones.",
    process: "Graba y verifica tu voz en tu propia cuenta de ElevenLabs. ElevenLabs procesa tus muestras y verifica que la voz sea tuya. The Language Page guarda tu permiso y almacena las instrucciones generadas de forma privada.",
    guide: "Lee la guía de grabación y verificación de ElevenLabs",
    prompt: "Al grabar, sigue el guion y la duración que indique el proveedor. Busca un lugar tranquilo y practica cómo das instrucciones, haces preguntas, comentas respuestas y dices palabras como evidencia, razón y fracciones equivalentes.",
    consent: "Soy una persona adulta. Autorizo a The Language Page a usar mi propia voz verificada para instrucciones aprobadas en las clases y los idiomas que elija. Puedo retirar este permiso en cualquier momento.",
    begin: "Guardar mi permiso",
    pending: "Pide a la persona que administra el sitio la dirección para compartir tu voz verificada de forma privada. Cuando apruebe la voz para tu cuenta, escucha una muestra en cada idioma que pienses usar.",
    preview: "Escuchar muestra",
    regenerate: "Generar otra muestra",
    language: "Idioma de la muestra",
    previewOutput: "Muestra de tu voz generada por IA",
    tags: "Idiomas",
    scope: "Clases",
    approve: "Escuché los idiomas seleccionados y apruebo el uso de esta voz para dar instrucciones.",
    activate: "Guardar y usar mi voz",
    pause: "Pausar mi voz",
    withdraw: "Retirar mi permiso",
    delete: "Eliminar esta voz de The Language Page",
    confirmDelete: "Confirmar la eliminación",
    cancel: "Cancelar",
    deletion: "Esto detiene la reproducción y elimina el audio guardado y la copia de la voz que usa el sitio. Si también quieres borrar el modelo original y las muestras, hazlo en tu cuenta de ElevenLabs.",
    saved: "Guardado.",
    unavailable: "La voz docente no está disponible en este momento.",
    missingPreview: "Escucha una muestra en cada idioma seleccionado antes de dar tu aprobación.",
    needsReview: "La voz está pendiente de verificación o no está disponible en este idioma. Pide a la persona que administra el sitio que revise el enlace privado.",
    revoked: "Se retiró tu permiso. Usa la opción de eliminar para borrar el audio guardado y la copia de la voz que usa el sitio.",
    deleted: "Se eliminaron el audio guardado y la copia de la voz que usaba el sitio.",
    retryDelete: "Se detuvo la reproducción. Aún quedan pasos pendientes. Inténtalo de nuevo o contacta a la persona que administra el sitio.",
    active: "Tu voz está activa en las clases seleccionadas.",
    paused: "Tu voz está en pausa.",
  },
};

function element(tag, text, ...children) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}

function checkbox(label, value, checked = false) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = value;
  input.checked = checked;
  const wrapper = element("label", "", input, document.createTextNode(label));
  wrapper.className = "connect-voice-check";
  return { input, wrapper };
}

function checkGroup(title, choices, existing) {
  const group = element("fieldset", "", element("legend", title));
  const fields = choices.map(([value, label]) => checkbox(label, value, existing.includes(value)));
  group.append(...fields.map(({ wrapper }) => wrapper));
  return { group, selected: () => fields.filter(({ input }) => input.checked).map(({ input }) => input.value) };
}

export async function mountTeacherVoice(container, classrooms) {
  installVoiceStyles();
  container.classList.add("connect-voice-teacher");
  const copy = COPY[document.documentElement.lang.startsWith("es") ? "es" : "en"];
  const title = element("h3", copy.title);
  const main = element("div", "");
  const status = element("p", "");
  status.setAttribute("role", "status");
  status.tabIndex = -1;
  container.replaceChildren(title, main, status);
  let profile;
  let pending = false;
  let sample;
  let objectUrl;

  function releaseSample() {
    if (sample) {
      sample.pause();
      sample.removeAttribute("src");
      sample.remove();
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    sample = undefined;
  }

  function button(label, action, primary = false) {
    const control = element("button", label);
    control.type = "button";
    control.className = primary ? "btn btn-primary" : "btn";
    control.addEventListener("click", async () => {
      if (pending) return;
      pending = true;
      control.disabled = true;
      status.textContent = "";
      try { await action(); } catch { status.textContent = copy.unavailable; }
      finally {
        pending = false;
        control.disabled = false;
        if (!control.isConnected && status.textContent) status.focus();
      }
    });
    return control;
  }

  async function refresh(message = "") {
    releaseSample();
    const response = await voiceRequest("status");
    if (!response.ok) throw Error();
    profile = (await response.json()).profile;
    if (container.isConnected) render(message);
  }

  async function change(path, body, message) {
    const response = await voiceRequest(path, body);
    if (!response.ok) {
      const reason = (await response.json()).error;
      status.textContent = reason === "preview-required" ? copy.missingPreview :
        reason === "provider-review-required" ? copy.needsReview : copy.unavailable;
      return;
    }
    if (path === "delete") {
      const result = await response.json();
      message = result.cacheDeleted && result.providerImportDeleted ? copy.deleted : copy.retryDelete;
    }
    await refresh(message);
  }

  function enrollment() {
    const link = element("a", copy.guide);
    link.href = GUIDE;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const consent = checkbox(copy.consent, "yes");
    const start = button(copy.begin, () => change("consent", { consent: true }, copy.saved), true);
    start.disabled = true;
    consent.input.addEventListener("change", () => { start.disabled = !consent.input.checked; });
    main.append(element("p", copy.optional), element("p", copy.process), element("p", "", link),
      element("p", copy.prompt), consent.wrapper, start);
  }

  function deletion() {
    const details = element("details", "", element("summary", copy.delete), element("p", copy.deletion));
    details.append(
      button(copy.confirmDelete, () => change("delete", {}, copy.deleted)),
      " ",
      button(copy.cancel, () => { details.open = false; details.querySelector("summary").focus(); }),
    );
    return details;
  }

  function controls() {
    const locale = document.createElement("select");
    locale.append(...Object.entries(LOCALES).map(([key, label]) => new Option(label, key)));
    locale.value = document.documentElement.lang.startsWith("es") ? "es" : "en";
    const sampleLanguage = element("label", copy.language, " ", locale);
    sampleLanguage.className = "connect-voice-sample-language";
    const previewControls = element("div", "");
    previewControls.className = "connect-actions";
    const previewOutput = element("div", "");
    async function preview(regenerate) {
      releaseSample();
      const response = await voiceRequest("preview", { locale: locale.value, regenerate });
      if (!response.ok) {
        status.textContent = copy.needsReview;
        return;
      }
      const blob = await response.blob();
      if (!container.isConnected) return;
      objectUrl = URL.createObjectURL(blob);
      sample = document.createElement("audio");
      sample.controls = true;
      sample.src = objectUrl;
      sample.setAttribute("aria-label", copy.previewOutput);
      previewOutput.replaceChildren(element("p", copy.previewOutput), sample);
      sample.focus();
      void sample.play().catch(() => {});
    }
    previewControls.append(button(copy.preview, () => preview(false)),
      button(copy.regenerate, () => preview(true)));
    const languages = checkGroup(copy.tags, Object.entries(LOCALES), profile.languages);
    const classes = checkGroup(copy.scope, classrooms.map(({ id, name }) => [id, name]), profile.classroomIds);
    const approved = checkbox(copy.approve, "yes");
    const save = button(copy.activate, () => change("settings", {
      active: true, approved: approved.input.checked, classroomIds: classes.selected(), languages: languages.selected(),
    }, copy.saved), true);
    save.disabled = true;
    const updateSave = () => { save.disabled = !approved.input.checked || !classes.selected().length || !languages.selected().length; };
    for (const field of [approved.input, classes.group, languages.group]) field.addEventListener("change", updateSave);
    const scopes = element("div", "", languages.group, classes.group);
    scopes.className = "connect-voice-scopes";
    const actions = element("div", "", save);
    actions.className = "connect-actions";
    if (profile.state === "active") actions.append(button(copy.pause, () => change("settings", { active: false }, copy.paused)));
    actions.append(button(copy.withdraw, () => change("withdraw", {}, copy.revoked)));
    if (profile.state === "pending") main.append(element("p", copy.pending));
    main.append(sampleLanguage, previewControls, previewOutput, scopes, approved.wrapper, actions, deletion());
  }

  function render(message) {
    main.replaceChildren();
    status.textContent = message;
    if (!profile || profile.state === "deleted") return enrollment();
    if (profile.state === "revoked") {
      main.append(element("p", copy.revoked), deletion());
      return;
    }
    if (profile.state === "active") main.append(element("p", copy.active));
    if (profile.state === "paused") main.append(element("p", copy.paused));
    controls();
  }

  const observer = new MutationObserver(() => {
    if (!container.isConnected) {
      releaseSample();
      observer.disconnect();
      window.removeEventListener("pagehide", releaseSample);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("pagehide", releaseSample, { once: true });
  try { await refresh(); } catch { status.textContent = copy.unavailable; }
}

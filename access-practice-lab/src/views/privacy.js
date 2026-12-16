// /privacy: what the lab keeps, where, and how to delete it, in plain English and Spanish. Written from what the code
// does (PLATFORM.md "Privacy and retention", docs/class-platform.md, src/reset.js, src/class/*). Practices, not legal
// advice. The site-level about/privacy.html is not served on the lab host, so the lab answers this itself.
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { bindToggles } from "../../../shared/signals/client.js";
import { K_THRESHOLD } from "../../../shared/signals/vocab.js";
import { BASE, esc, html, icon, storage, toHtml } from "../util.js";

/** One section: a heading and a list of [en, es] points. Shared with the accessibility page. */
export const trustSectionHTML = (I, id, title, points) =>
  html`<section class="panel trust-section" aria-labelledby="${id}">
    <h2 id="${id}">${I.T(...title)}</h2>
    <ul>
      ${points.map((p) => html`<li>${I.T(...p)}</li>`)}
    </ul>
  </section>`;

export const PRIVACY_SECTIONS = [
  {
    id: "privShort",
    title: ["The short version", "En pocas palabras"],
    points: [
      [
        "No accounts, no passwords and no email addresses. Nobody needs a real name to practice.",
        "Sin cuentas, sin contraseñas y sin correos electrónicos. Nadie necesita su nombre real para practicar.",
      ],
      [
        "Your practice saves on this device. It stays here unless you join a class, make a save code or press an AI helper.",
        "Tu práctica se guarda en este dispositivo. Se queda aquí, a menos que te unas a una clase, crees un código para guardar o presiones un ayudante de IA.",
      ],
      [
        "No ads. We add no third-party analytics or trackers. Nothing is sold. A few optional parts load from other websites; see Other websites below.",
        "Sin anuncios. No agregamos análisis ni rastreadores de terceros. Nada se vende. Algunas partes opcionales se cargan desde otros sitios web; mira Otros sitios web más abajo.",
      ],
      [
        "The site adds up anonymous counts of how activities are used (started, helped, finished, left). The counts have no name or id, and you can turn them off.",
        "El sitio suma conteos anónimos de cómo se usan las actividades (empezadas, con ayuda, terminadas, abandonadas). Los conteos no tienen nombre ni identificador, y puedes desactivarlos.",
      ],
    ],
  },
  {
    id: "privDevice",
    title: ["What stays on this device", "Lo que se queda en este dispositivo"],
    points: [
      [
        "Your choices: language, grade, text size and reading comfort.",
        "Tus opciones: idioma, grado, tamaño del texto y comodidad de lectura.",
      ],
      [
        "Your display and reading settings (text size, spacing, font, motion, colors, voice and speed) are saved under one name, lp:a11y, and apply on every page of the site. They stay on this device and \u201cStart everything fresh\u201d does not remove them; the Display panel has a Reset button.",
        "Tus ajustes de pantalla y lectura (tamaño del texto, espacios, letra, movimiento, colores, voz y velocidad) se guardan con un solo nombre, lp:a11y, y valen en todas las páginas del sitio. Se quedan en este dispositivo y \u201cEmpezar todo de nuevo\u201d no los borra; el panel de pantalla tiene un botón para restablecer.",
      ],
      [
        "Your practice: answers, finished activities, drafts, missions, your Passport and your learning record.",
        "Tu práctica: respuestas, actividades terminadas, borradores, misiones, tu Pasaporte y tu registro de aprendizaje.",
      ],
      [
        "The browser keeps these under names that start with “accessPracticeLab”, plus an on-device database for practice tests (ACCESS_Lab_DB).",
        "El navegador los guarda con nombres que empiezan con “accessPracticeLab”, además de una base de datos en el dispositivo para las pruebas de práctica (ACCESS_Lab_DB).",
      ],
      [
        "When you write about a math problem, the link to the writing page carries only the skill, the problem number and your short answer. The problem is rebuilt on this device, and your writing is saved here like any other draft.",
        "Cuando escribes sobre un problema de matemáticas, el enlace a la página de escritura lleva solo la destreza, el número del problema y tu respuesta corta. El problema se vuelve a crear en este dispositivo y tu escritura se guarda aquí como cualquier otro borrador.",
      ],
      [
        "If you sign in with a student account, your saved work also goes to that account so it opens on another computer. Signing out clears it from the computer. The site’s privacy page lists what an account keeps. Recordings are never sent to an account.",
        "Si entras con una cuenta de estudiante, tu trabajo guardado también va a esa cuenta para abrirse en otra computadora. Al cerrar la sesión se borra de la computadora. La página de privacidad del sitio dice qué guarda una cuenta. Las grabaciones nunca se envían a una cuenta.",
      ],
      [
        "On a shared device, export your work from Passport before someone else uses the lab.",
        "En un dispositivo compartido, exporta tu trabajo desde el Pasaporte antes de que otra persona use el laboratorio.",
      ],
    ],
  },
  {
    id: "privAudio",
    title: ["Your voice and recordings", "Tu voz y tus grabaciones"],
    points: [
      [
        "The microphone turns on only when you press record.",
        "El micrófono se enciende solo cuando presionas grabar.",
      ],
      [
        "A recording disappears when the page closes or reloads, unless you press “Keep for my teacher”. Kept recordings stay on this device for up to 30 days (the newest 12), and you can delete them sooner.",
        "Una grabación desaparece al cerrar o recargar la página, a menos que presiones “Guardar para mi docente”. Las grabaciones guardadas se quedan en este dispositivo hasta 30 días (las 12 más recientes), y puedes borrarlas antes.",
      ],
      [
        "Some speaking tasks can turn your voice into words with the browser’s speech recognition. The lab asks for on-device recognition first; some browsers use their own speech service. You can always type instead.",
        "Algunas tareas orales pueden convertir tu voz en palabras con el reconocimiento de voz del navegador. El laboratorio pide primero el reconocimiento en el dispositivo; algunos navegadores usan su propio servicio de voz. Siempre puedes escribir en su lugar.",
      ],
      [
        "“Listen” and “Read this page” use the voices already on your device.",
        "“Escuchar” y “Leer esta página” usan las voces que ya tiene tu dispositivo.",
      ],
    ],
  },
  {
    id: "privClass",
    title: ["Only if you join a class", "Solo si te unes a una clase"],
    points: [
      [
        "You join with your teacher’s class code and an alias: a nickname, never an email or a full name.",
        "Te unes con el código de clase de tu docente y un alias: un apodo, nunca un correo ni tu nombre completo.",
      ],
      [
        "Then your practice progress and a short summary are copied to this site’s own class database (Cloudflare D1) so your teacher can see your work. Writing you share, books and pictures you share, live-room answers and assignment status are kept there too.",
        "Entonces tu progreso de práctica y un resumen corto se copian en la base de datos de clases de este sitio (Cloudflare D1) para que tu docente vea tu trabajo. También se guardan allí la escritura que compartes, los libros y las imágenes que compartes, las respuestas de las salas en vivo y el estado de las tareas.",
      ],
      [
        "A recording goes to your teacher only when you choose to send it. Your teacher can answer with a voice note. After 30 days they can no longer be played. They are removed from the database the next time any teacher creates a class.",
        "Una grabación llega a tu docente solo cuando eliges enviarla. Tu docente puede responder con una nota de voz. Después de 30 días ya no se pueden escuchar. Se quitan de la base de datos la próxima vez que cualquier docente crea una clase.",
      ],
      [
        "A writing “second look” sends your draft and what it is for, and only when you press its button.",
        "La “segunda mirada” a tu escritura envía tu borrador y para qué es, y solo cuando presionas su botón.",
      ],
      [
        "A class that is not used for 120 days counts as expired. It is removed from the database, with everything in it, the next time any teacher creates a class. Nothing runs on a schedule.",
        "Una clase que no se usa durante 120 días cuenta como vencida. Se quita de la base de datos, con todo lo que contiene, la próxima vez que cualquier docente crea una clase. Nada se ejecuta en un horario.",
      ],
    ],
  },
  {
    id: "privSet",
    title: ["If your teacher shares a practice set", "Si tu docente comparte un conjunto de práctica"],
    points: [
      [
        "A set link is just a list of activities. You do not sign in, and no name is needed.",
        "El enlace de un conjunto es solo una lista de actividades. No inicias sesión y no hace falta un nombre.",
      ],
      [
        "When you finish, the page makes a short code on your device. It says which activities you finished and a rough result for each. It has no name and no answers.",
        "Al terminar, la página crea un código corto en tu dispositivo. Dice qué actividades terminaste y un resultado aproximado de cada una. No tiene nombre ni respuestas.",
      ],
      [
        "Nothing is sent to this site or stored on a server. You give the code to your teacher yourself, and your teacher types or pastes it into a tool that runs on their own device.",
        "No se envía nada a este sitio ni se guarda en un servidor. Tú le das el código a tu docente, y tu docente lo escribe o lo pega en una herramienta que funciona en su propio dispositivo.",
      ],
      [
        "The code is a receipt that checks for typing mistakes. It is not a secret and it cannot prove who did the work.",
        "El código es un recibo que detecta errores al escribir. No es un secreto y no puede probar quién hizo el trabajo.",
      ],
    ],
  },
  {
    id: "privAI",
    title: ["AI helpers: what they get and what they keep", "Ayudantes de IA: lo que reciben y lo que guardan"],
    points: [
      [
        "AI is used in a few places, and most run only when a person presses a button or sends a typed question: Mr. Neft (the guide on the teacher and family pages), the writing “second look” in a class, the Book Studio coach, the characters in the simulations, and a few teacher-only tools. The simulation characters can also run on their own when the lab’s built-in match is weak, and a class has a Fluency Lab hint.",
        "La IA se usa en pocos lugares, y la mayoría funcionan solo cuando una persona presiona un botón o envía una pregunta escrita: el Sr. Neft (la guía de las páginas para docentes y familias), la “segunda mirada” a la escritura en una clase, el entrenador de Book Studio, los personajes de las simulaciones y algunas herramientas solo para docentes. Los personajes de las simulaciones también pueden funcionar solos cuando la coincidencia integrada del laboratorio es débil, y una clase tiene una pista en Fluency Lab.",
      ],
      [
        "No AI helper writes your work for you or gives a score or level. The site never adds your name; if you type a name in your writing, it goes with the text. The writing “second look” only picks which authored tip to show. The Book Studio coach only asks questions.",
        "Ningún ayudante de IA escribe tu trabajo ni da una nota o un nivel. El sitio nunca agrega tu nombre; si escribes un nombre en tu texto, va con el texto. La “segunda mirada” a la escritura solo elige qué consejo escrito por nosotros mostrar. El entrenador de Book Studio solo hace preguntas.",
      ],
      [
        "Mr. Neft: your typed question (up to 400 characters) and up to three earlier turns go to an AI model (Google Gemini, or else Anthropic Claude Haiku, or else Cloudflare Workers AI). Please do not type names. We keep the question for 90 days with names, emails and phone numbers replaced, plus the page, grade choice, language and time. We keep no IP address and no answer.",
        "Sr. Neft: tu pregunta escrita (hasta 400 caracteres) y hasta tres turnos anteriores van a un modelo de IA (Google Gemini, o si no Anthropic Claude Haiku, o si no Cloudflare Workers AI). Por favor no escribas nombres. Guardamos la pregunta 90 días, con los nombres, correos y teléfonos reemplazados, junto con la página, el grado elegido, el idioma y la hora. No guardamos la dirección IP ni la respuesta.",
      ],
      [
        "Luma, the family guide: when it cannot answer on its own, your question and up to three earlier questions go to Google Gemini, or else Anthropic Claude Haiku, or else Cloudflare Workers AI. The site removes emails, long numbers, street addresses and names it recognizes first, but this can miss things, so do not type names. This site does not keep the question; the AI company may keep a copy for a limited time under its own terms.",
        "Luma, la guía para familias: cuando no puede responder sola, su pregunta y hasta tres preguntas anteriores van a Google Gemini, o si no a Anthropic Claude Haiku, o si no a Cloudflare Workers AI. Antes el sitio quita correos, números largos, direcciones y los nombres que reconoce, pero puede fallar, así que no escriba nombres. Este sitio no guarda la pregunta; la empresa de IA puede conservar una copia por un tiempo limitado según sus condiciones.",
      ],
      [
        "Writing “second look” and the Book Studio coach: the words you wrote (up to about 2,000 characters), and for the coach also the page prompt, the book title and the headings, go to Anthropic Claude Haiku or Cloudflare Workers AI, never to Gemini. Nothing is stored. No picture or recording is sent, only the name of a picture from the catalogue.",
        "“Segunda mirada” a la escritura y entrenador de Book Studio: las palabras que escribiste (hasta unos 2,000 caracteres), y en el entrenador también la indicación de la página, el título del libro y los encabezados, van a Anthropic Claude Haiku o a Cloudflare Workers AI, nunca a Gemini. No se guarda nada. No se envía ninguna imagen ni grabación, solo el nombre de una imagen del catálogo.",
      ],
      [
        "Simulation characters: only your typed question, with names, emails and phone numbers replaced first, goes to the model, which just picks which authored answer the character gives. If no AI service is available, each helper stops and the lab shows its built-in tips instead.",
        "Personajes de las simulaciones: solo tu pregunta escrita, con los nombres, correos y teléfonos reemplazados antes, va al modelo, que solo elige qué respuesta escrita por nosotros da el personaje. Si no hay un servicio de IA disponible, cada ayudante se detiene y el laboratorio muestra sus consejos integrados.",
      ],
    ],
  },
  {
    id: "privOther",
    title: ["Other websites", "Otros sitios web"],
    points: [
      [
        "Three optional parts of the lab load from another website. The Arcade page loads fonts from Google Fonts, so Google receives your IP address and the page address. Videos in a Book Studio book load from YouTube. The first time you turn on a local transcript, the lab downloads a speech model (about 60 MB) from Hugging Face, which sees your IP address and browser type.",
        "Tres partes opcionales del laboratorio se cargan desde otro sitio web. La página Arcade carga letras desde Google Fonts, así que Google recibe tu dirección IP y la dirección de la página. Los videos en un libro de Book Studio se cargan desde YouTube. La primera vez que activas una transcripción local, el laboratorio descarga un modelo de voz (unos 60 MB) desde Hugging Face, que ve tu dirección IP y el tipo de navegador.",
      ],
      [
        "Our host, Cloudflare, serves the pages. The full list of what the site sends and where is on the data map at eduwonderlab.com/about/data-map/.",
        "Nuestro proveedor, Cloudflare, sirve las páginas. La lista completa de lo que el sitio envía y adónde está en el mapa de datos en eduwonderlab.com/about/data-map/.",
      ],
    ],
  },
  {
    id: "privCounts",
    title: ["Anonymous activity counts", "Conteos anónimos de actividad"],
    points: [
      [
        "When you start, ask for help with, finish or leave a practice activity, the page adds one to a total for that activity. The total has no name, no account, no device or browser id, no IP address, no cookie and nothing you typed or said.",
        "Cuando empiezas, pides ayuda, terminas o dejas una actividad de práctica, la página suma uno al total de esa actividad. El total no tiene nombre, cuenta, identificador de dispositivo o navegador, dirección IP, cookie ni nada de lo que escribiste o dijiste.",
      ],
      [
        "We use the totals to see which activities are too hard, too easy or confusing, so we can fix them. A total is kept by activity and by day. Daily totals older than 90 days are combined into weekly totals.",
        "Usamos los totales para ver qué actividades son muy difíciles, muy fáciles o confusas, y así corregirlas. Cada total se guarda por actividad y por día. Los totales diarios de más de 90 días se combinan en totales semanales.",
      ],
      [
        `Counts are not taken on teacher, class or family pages, in the writing studios or for writing activities. The Learning Cycle counts which stage a learner reached, never what they wrote. The owner's report leaves out any activity-day with fewer than ${K_THRESHOLD} events, so a small class cannot be picked out.`,
        `No se toman conteos en las páginas de docentes, de clase ni de familia, en los estudios de escritura ni en las actividades de escritura. El Ciclo de aprendizaje cuenta en qué etapa llegó un estudiante, nunca lo que escribió. El informe del propietario omite cualquier actividad-día con menos de ${K_THRESHOLD} eventos, para que no se pueda identificar a una clase pequeña.`,
      ],
      [
        "Teach-Back Postcards and Home Echo: a postcard's words live in the part of its link after the # sign, which browsers do not send to any server, and its QR code is made on the device. A Home Echo code has no names, no typed words and no device id, and the family's taps are not stored. The teacher's Echo tally stays in the teacher's browser, with a reset button. Only when the teacher presses the share button is an anonymous count of Echoes added to these totals; nothing from any Echo is sent.",
        "Postales para enseñar en casa y Eco del hogar: las palabras de una postal están en la parte del enlace después del signo #, que los navegadores no envían a ningún servidor, y su código QR se hace en el dispositivo. Un código de Eco del hogar no tiene nombres, ni palabras escritas, ni identificador de dispositivo, y no se guardan los toques de la familia. El conteo de Ecos del docente se queda en su navegador, con un botón para reiniciarlo. Solo cuando el docente presiona el botón para compartir se suma a estos totales un conteo anónimo de Ecos; no se envía nada de ningún Eco.",
      ],
      [
        "Nothing is counted when your browser sends Global Privacy Control or Do Not Track. You can also turn counts off for this browser with the button below. That choice is saved on this device only, under the name “ewl.signals.off”.",
        "No se cuenta nada cuando tu navegador envía Global Privacy Control o No rastrear. También puedes desactivar los conteos en este navegador con el botón de abajo. Esa elección se guarda solo en este dispositivo, con el nombre “ewl.signals.off”.",
      ],
      [
        "A total cannot be traced back to one person, so it cannot be deleted for one person. Clearing your browser data does not remove counts already added.",
        "Un total no se puede rastrear hasta una persona, así que no se puede borrar para una sola persona. Borrar los datos del navegador no quita los conteos ya sumados.",
      ],
    ],
  },
  {
    id: "privPromises",
    title: ["What we do with student data", "Qué hacemos con los datos de estudiantes"],
    points: [
      [
        "An alias is enough to join a class. The lab asks for no email address and no password.",
        "Un alias basta para unirse a una clase. El laboratorio no pide correo electrónico ni contraseña.",
      ],
      [
        "Student data is not sold and not used for advertising. Your teacher can see your class work, and items you choose to share, such as a book, can be seen by your class.",
        "Los datos de estudiantes no se venden ni se usan para publicidad. Tu docente puede ver tu trabajo de clase, y lo que eliges compartir, como un libro, lo puede ver tu clase.",
      ],
      [
        "A teacher can delete one student or a whole class. Nothing is deleted on a schedule, and backups can keep a copy until they are removed.",
        "Un docente puede borrar a un estudiante o una clase completa. Nada se borra en un horario, y las copias de seguridad pueden conservar una copia hasta que se eliminen.",
      ],
      [
        "This page describes how the lab works. It is not legal advice, and it does not say the lab meets any law.",
        "Esta página describe cómo funciona el laboratorio. No es asesoría legal y no dice que el laboratorio cumpla ninguna ley.",
      ],
    ],
  },
  {
    id: "privDelete",
    title: ["How to delete your data", "Cómo borrar tus datos"],
    points: [
      [
        "On this device: press “Start everything fresh” at the bottom of any lab page. It clears all lab work, kept recordings and choices here.",
        "En este dispositivo: presiona “Empezar todo de nuevo” al final de cualquier página del laboratorio. Borra todo el trabajo del laboratorio, las grabaciones guardadas y las opciones de aquí.",
      ],
      [
        "Kept recordings and postcards also have their own Delete buttons in Passport.",
        "Las grabaciones y postales guardadas también tienen su propio botón Eliminar en el Pasaporte.",
      ],
      [
        "In a class: “Leave class” on the My class page unlinks this device. To remove what the class already has, ask your teacher: a teacher can remove one student or delete the whole class. Backups can keep a copy until they are removed.",
        "En una clase: “Salir de la clase” en la página Mi clase desconecta este dispositivo. Para borrar lo que la clase ya tiene, pídeselo a tu docente: puede quitar a un estudiante o borrar toda la clase. Las copias de seguridad pueden conservar una copia hasta que se eliminen.",
      ],
    ],
  },
];


// ── "What is saved on this device right now": read from the browser's own storage, nothing leaves the device ────────
const LAB_KEY = /^accessPracticeLab/;
const PRACTICE_KEY = /^accessPracticeLab:v1:(?:g(?:K|1|2-3|3-5):)?(?:Listening|Reading|Speaking|Writing|Model-Test):/;

/** Group the lab's saved keys for a person to read. Pure, so it can be tested without a browser. */
export function groupSavedData(entries) {
  const groups = [
    { id: "choices", test: (k) => /:prefs$/.test(k), en: "Your choices (language, grade, text size, reading comfort)", es: "Tus opciones (idioma, grado, tamaño del texto, comodidad de lectura)" },
    { id: "practice", test: (k) => PRACTICE_KEY.test(k), en: "Your practice (answers, drafts, finished activities)", es: "Tu práctica (respuestas, borradores, actividades terminadas)" },
    { id: "class", test: (k) => /^accessPracticeLabClass/.test(k), en: "Your class link (alias and join code, only if you joined a class)", es: "Tu enlace de clase (alias y código, solo si te uniste a una clase)" },
    { id: "other", test: () => true, en: "Everything else the lab saves (goals, Passport, Book Studio and other tools)", es: "Todo lo demás que guarda el laboratorio (metas, Pasaporte, Book Studio y otras herramientas)" },
  ];
  const out = groups.map((g) => ({ ...g, count: 0, bytes: 0 }));
  for (const [key, bytes] of entries) {
    const g = out.find((x) => x.test(key));
    g.count += 1;
    g.bytes += bytes;
  }
  return out.filter((g) => g.count > 0);
}

const kb = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`);

function savedEntries() {
  const entries = [];
  for (const key of storage.keys()) {
    if (!LAB_KEY.test(key)) continue;
    let size = 0;
    try {
      size = key.length + JSON.stringify(storage.get(key) ?? "").length;
    } catch {
      size = key.length;
    }
    entries.push([key, size]);
  }
  return entries;
}

/** The learner's own export: every lab key and its value, as one JSON file made in the browser. No upload. */
export function myDataFile(now = new Date()) {
  const data = {};
  for (const key of storage.keys()) if (LAB_KEY.test(key)) data[key] = storage.get(key);
  return JSON.stringify(
    {
      about: "Everything The Language Page saved on this device. Made in your browser; nothing was sent anywhere. Recordings are kept separately and are not in this file.",
      exportedAt: now.toISOString(),
      data,
    },
    null,
    2,
  );
}

export function mount(root, ctx) {
  const I = i18nFor(ctx);
  bindToggles(root);
  const list = root.querySelector("[data-my-data-list]");
  const summary = root.querySelector("[data-my-data-summary]");
  if (!list || !summary) return;
  const paint = () => {
    const entries = savedEntries();
    const groups = groupSavedData(entries);
    const total = entries.reduce((n, [, b]) => n + b, 0);
    summary.innerHTML = toHtml(
      entries.length
        ? I.T(
            `${entries.length} saved items, about ${kb(total)}.`,
            `${entries.length} elementos guardados, unos ${kb(total)}.`,
          )
        : I.T("Nothing is saved on this device yet.", "Todavía no hay nada guardado en este dispositivo."),
    );
    list.innerHTML = groups
      .map((g) => `<li>${toHtml(I.T(g.en, g.es))} <span class="fine">(${g.count} · ${esc(kb(g.bytes))})</span></li>`)
      .join("");
  };
  paint();
  root.querySelector("[data-my-data-download]")?.addEventListener("click", () => {
    const blob = new Blob([myDataFile()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "language-page-my-data.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

export function render(ctx) {
  const I = i18nFor(ctx);
  const q = `?grades=${ctx.band}`;
  return {
    title: I.S("Privacy", "Privacidad"),
    html: html`${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/${q}`],
        [I.S("Privacy", "Privacidad"), null],
      ])}
      <article class="trust-page" aria-labelledby="privacyTitle">
        <header class="trust-head">
          <p class="eyebrow">${icon("lock")} ${I.T("Privacy", "Privacidad")}</p>
          <h1 id="privacyTitle" tabindex="-1">
            ${I.T("Your privacy in the lab", "Tu privacidad en el laboratorio")}
          </h1>
          <p class="lead">
            ${I.T("What the lab keeps, where it keeps it, and how to delete it.", "Lo que guarda el laboratorio, dónde lo guarda y cómo borrarlo.")}
          </p>
        </header>
        ${PRIVACY_SECTIONS.map((s) => trustSectionHTML(I, s.id, s.title, s.points))}
        <section class="panel trust-section" aria-labelledby="privCountsControl">
          <h2 id="privCountsControl">${I.T("Activity counts on this browser", "Conteos de actividad en este navegador")}</h2>
          <p>
            <button type="button" class="btn signals-toggle" data-signals-toggle data-signals-status="#privCountsStatus" aria-describedby="privCountsStatus">
              <span data-show="on">${I.T("Activity counts: on", "Conteo de actividad: activado")}</span>
              <span data-show="off">${I.T("Activity counts: off", "Conteo de actividad: desactivado")}</span>
              <span data-show="browser">${I.T("Activity counts: off (your browser asks not to be tracked)", "Conteo de actividad: desactivado (tu navegador pide no ser rastreado)")}</span>
            </button>
          </p>
          <p class="fine" id="privCountsStatus" data-signals-status role="status">
            <span data-show="on">${I.T("Anonymous counts are on. Press the button to turn them off.", "Los conteos anónimos están activados. Presiona el botón para desactivarlos.")}</span>
            <span data-show="off">${I.T("Nothing from this browser is counted. Press the button to turn counts back on.", "No se cuenta nada de este navegador. Presiona el botón para volver a activar los conteos.")}</span>
            <span data-show="browser">${I.T("Your browser sends a Global Privacy Control or Do Not Track signal, so nothing is counted.", "Tu navegador envía una señal Global Privacy Control o No rastrear, así que no se cuenta nada.")}</span>
          </p>
        </section>
        <section class="panel trust-section" aria-labelledby="privMine">
          <h2 id="privMine">${I.T("What is saved on this device right now", "Lo que hay guardado ahora en este dispositivo")}</h2>
          <p class="fine" data-my-data-summary role="status">${I.T("Counting…", "Contando…")}</p>
          <ul data-my-data-list></ul>
          <p class="start-fresh-actions">
            <button type="button" class="btn btn-primary" data-my-data-download>${I.T("Download my data", "Descargar mis datos")}</button>
            <button type="button" class="btn" data-start-fresh>${I.T("Start everything fresh", "Empezar todo de nuevo")}</button>
          </p>
          <p class="fine">${I.T("The file is made in your browser and goes nowhere else. Kept recordings are stored separately: delete them in Passport.", "El archivo se crea en tu navegador y no va a ningún otro lugar. Las grabaciones guardadas se almacenan por separado: bórralas en el Pasaporte.")}</p>
        </section>
        <p class="fine">
          <a href="${BASE}/class${q}">${I.T("My class", "Mi clase")}</a> ·
          <a href="${BASE}/passport${q}">${I.T("My Passport", "Mi Pasaporte")}</a> ·
          <a href="${BASE}/accessibility${q}">${I.T("Accessibility", "Accesibilidad")}</a>
        </p>
      </article>`,
  };
}

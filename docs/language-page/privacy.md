# The Language Page — privacy statement (draft for legal review)

> **GENERATED FILE.** Built by `tools/generate-language-page-privacy-doc.mjs` from the lab's privacy page
> (`access-practice-lab/src/views/privacy.js`) and `data/language-page-third-parties.json`. Edit those, then regenerate.
> **This is a draft for counsel (H-08). It is not legal advice and has not been reviewed.** The page says it describes
> "how the lab works", not what a statute requires.

## Third-party hosts the lab may contact
Checked in a real browser across the site's routes by `tools/validate-language-page-network.mjs`. Cloudflare serves the
site itself (it sees the visit's IP address and browser, as any host does). The list below is every *other* host:

| Host | Purpose | Data sent | Retention |
| --- | --- | --- | --- |
| _none_ | | | |

AI model providers are contacted **by the site's servers**, not by the browser, and only when a person presses a button or
sends a typed question; they are described in "AI helpers" below.

## Activity counts: design and decision (2026-12-02)

**Decision.** The site now keeps anonymous aggregate counters of how activities are used, so lessons and activities can
be ranked by evidence (finished, asked for help, left) instead of by guesswork. Until this change the public pages said
the site "collects nothing". That sentence is no longer true and has been replaced on the About page, the Privacy page,
"How we make this", the home and privacy descriptions, the playlist note and the contact line (the reason for H-26 is
now "no messages or personal details are collected", not "nothing is collected"). The Practice Lab privacy page above
carries the same disclosure in both languages.

**What is stored.** One counter per (activity id, event, progress bucket, UTC day) in D1 table `activity_signal`
(migration 0024), and the same counts by week in `activity_signal_week`. Events are a fixed list: `start`, `step`, `hint`, `complete`, `quit`.
Progress is a bucket from 0 to 9 (tenths of the way through). The tables have no column for an address, browser,
cookie, token, session, class, name, free text or time of day; `tools/signals-privacy.test.mjs` fails if one is added.

**What is accepted.** Only ids on a generated allow-list (`functions/_lib/signals/allowlist.generated.js`, built by
`tools/generate-signal-allowlist.mjs`): the front-layer practice sets, the Practice Lab activities and the Learning
Cycle lessons. ACCESS writing activities and front-layer writing sets are not on the list, and the Learning Cycle sends
only which stage was reached. A request is refused whole if it holds more than 20 events, is larger than
2048 bytes, or has an unknown id, event or bucket. The client keeps counts in memory only and sends them in batches with
`sendBeacon` or `fetch` with `keepalive`.

**Switches.** Nothing is sent, by the client or accepted by the server, when the browser sends Global Privacy Control
(`Sec-GPC: 1`) or Do Not Track. A visible switch in the footer of every front page and on both privacy pages turns counting
off for the browser; it is the only thing stored on the device (`ewl.signals.off`, "1" when off). Teacher, class, family
and writing-studio paths never send, and neither does any page served from eduwonderlab.com (the client checks the host).

**What the server sees.** Like any host, Cloudflare receives each request's address and browser. The signals function
does not read, store or log them. The shared request handler keeps a per-address request counter in memory to stop a
runaway loop; it is never written anywhere. Request log lines carry route, method, status and duration only
(`functions/_lib/security/log.js` drops every other field).

**Who can read it.** The owner's report (`/tools/activity-signals/`, noindex) and its CSV export read
`/api/signals/summary` and `/api/signals/export.csv`, both behind the site teacher key header. An activity-day with
fewer than 10 events is dropped before any figure is computed, an activity is listed only when the counted days hold at
least 10 starts, and the point where people leave is named only when at least 10 left. Activities below those lines are
reported only as a count.

**Retention.** Day rows older than 90 days are added to weekly rows and deleted (`rollupSignals` in
`functions/_lib/privacy/retention.js`; the first accepted request of each UTC day on an isolate runs it, and `runRetention` runs it
too). Weekly totals are kept; they hold no person.

**Known limits.** A counter cannot be traced to one person, so it cannot be deleted for one person. A forged request can
inflate a count (the cost of accepting writes with no login), bounded by the allow-list, the size caps and the in-memory
rate limit. A very small class on a quiet day is hidden by the 10-event rule, not by anything stronger such as noise.
Counts say what happened, not why.

## What the privacy page says (English)

### The short version

- No accounts, no passwords and no email addresses. Nobody needs a real name to practice.
- Your practice saves on this device. It stays here unless you choose to join a class or make a save code.
- No ads. No third-party analytics or trackers. Nothing is sold.
- The site adds up anonymous counts of how activities are used (started, helped, finished, left). The counts have no name or id, and you can turn them off.

### What stays on this device

- Your choices: language, grade, text size and reading comfort.
- Your practice: answers, finished activities, drafts, missions, your Passport and your learning record.
- The browser keeps these under names that start with “accessPracticeLab”, plus an on-device database for practice tests (ACCESS_Lab_DB).
- Your display and reading settings (text size, spacing, font, motion, colors, ruler, voice and speed) are saved under one name, `lp:a11y`, and apply on every page of the site. They stay on this device, hold nothing about you, and are not removed by “Start everything fresh”. The Display panel has a “Reset all” button, and clearing the site’s data in your browser removes them.
- When you write about a math problem, the link to the writing page carries only the skill, the problem number and your short answer. The problem is rebuilt on this device, and your writing is saved here like any other draft.
- On a shared device, export your work from Passport before someone else uses the lab.

### Your voice and recordings

- The microphone turns on only when you press record.
- A recording disappears when the page closes or reloads, unless you press “Keep for my teacher”. Kept recordings stay on this device for up to 30 days (the newest 12), and you can delete them sooner.
- Some speaking tasks can turn your voice into words with the browser’s speech recognition. The lab asks for on-device recognition first; some browsers use their own speech service. You can always type instead.
- “Listen” and “Read this page” use the voices already on your device.

### Only if you join a class

- You join with your teacher’s class code and an alias: a nickname, never an email or a full name.
- Then your practice progress and a short summary are copied to this site’s own class database (Cloudflare D1) so your teacher can see your work.
- A recording goes to your teacher only when you choose to send it. Your teacher can answer with a voice note. Sent recordings and voice notes are deleted after 30 days.
- A writing “second look” sends only your draft, and only when you press its button.
- A class that is not used for 120 days is deleted with everything in it.

### If your teacher shares a practice set

- A set link is just a list of activities. You do not sign in, and no name is needed.
- When you finish, the page makes a short code on your device. It says which activities you finished and a rough result for each. It has no name and no answers.
- Nothing is sent to this site or stored on a server. You give the code to your teacher yourself, and your teacher types or pastes it into a tool that runs on their own device.
- The code is a receipt that checks for typing mistakes. It is not a secret and it cannot prove who did the work.

### AI helpers: what they get and what they keep

- AI is used in a few places, and each one runs only when a person presses its button or sends a typed question: Mr. Neft (the guide on the teacher and family pages), the writing “second look” in a class, the Book Studio coach, the characters in the simulations, and a few teacher-only tools.
- No AI helper writes your work for you, gives a score or level, or sees your name. The writing “second look” only picks which authored tip to show. The Book Studio coach only asks questions.
- Mr. Neft: your typed question (up to 400 characters) and up to three earlier turns go to an AI model (Google Gemini, or else Anthropic Claude Haiku, or else Cloudflare Workers AI). Please do not type names. We keep the question for 90 days with names, emails and phone numbers replaced, plus the page, grade choice, language and time. We keep no IP address and no answer.
- Writing “second look” and the Book Studio coach: only the words you wrote (up to about 2,000 characters) go to Anthropic Claude Haiku or Cloudflare Workers AI, never to Gemini. Nothing is stored, and no name, picture or recording is sent.
- Simulation characters: only your typed question, with names, emails and phone numbers replaced first, goes to the model, which just picks which authored answer the character gives. If no AI service is available, each helper stops and the lab shows its built-in tips instead.

### Anonymous activity counts

- When you start, ask for help with, finish or leave a practice activity, the page adds one to a total for that activity. The total has no name, no account, no device or browser id, no IP address, no cookie and nothing you typed or said.
- We use the totals to see which activities are too hard, too easy or confusing, so we can fix them. A total is kept by activity and by day. Daily totals older than 90 days are combined into weekly totals.
- Counts are not taken on teacher, class or family pages, in the writing studios or for writing activities. The Learning Cycle counts which stage a learner reached, never what they wrote. The owner's report leaves out any activity-day with fewer than 10 events, so a small class cannot be picked out.
- Nothing is counted when your browser sends Global Privacy Control or Do Not Track. You can also turn counts off for this browser with the button below. That choice is saved on this device only, under the name “ewl.signals.off”.
- A total cannot be traced back to one person, so it cannot be deleted for one person. Clearing your browser data does not remove counts already added.

### Our practices for student data

- Children’s privacy (COPPA): no accounts and no personal information required; an alias is enough.
- School records (FERPA): class data is used only for instruction and is shown only to the student and their teacher.
- Maryland Student Data Privacy Act: no selling of student data, no targeted advertising, no profiles for anything other than school, and data is deleted when asked.
- These describe how the lab works. They are not legal advice.

### How to delete your data

- On this device: press “Start everything fresh” at the bottom of any lab page. It clears all lab work, kept recordings and choices here.
- Kept recordings and postcards also have their own Delete buttons in Passport.
- In a class: “Leave class” on the My class page unlinks this device. To remove what the class already has, ask your teacher: a teacher can remove one student or delete the whole class.

## Lo que dice la página de privacidad (español)

### En pocas palabras

- Sin cuentas, sin contraseñas y sin correos electrónicos. Nadie necesita su nombre real para practicar.
- Tu práctica se guarda en este dispositivo. Se queda aquí, a menos que elijas unirte a una clase o crear un código para guardar.
- Sin anuncios. Sin análisis ni rastreadores de terceros. Nada se vende.
- El sitio suma conteos anónimos de cómo se usan las actividades (empezadas, con ayuda, terminadas, abandonadas). Los conteos no tienen nombre ni identificador, y puedes desactivarlos.

### Lo que se queda en este dispositivo

- Tus opciones: idioma, grado, tamaño del texto y comodidad de lectura.
- Tu práctica: respuestas, actividades terminadas, borradores, misiones, tu Pasaporte y tu registro de aprendizaje.
- El navegador los guarda con nombres que empiezan con “accessPracticeLab”, además de una base de datos en el dispositivo para las pruebas de práctica (ACCESS_Lab_DB).
- Tus ajustes de pantalla y lectura (tamaño del texto, espacios, letra, movimiento, colores, regla, voz y velocidad) se guardan con un solo nombre, `lp:a11y`, y valen en todas las páginas del sitio. Se quedan en este dispositivo, no dicen nada sobre ti y “Empezar todo de nuevo” no los borra. El panel de pantalla tiene el botón “Restablecer todo”. (Texto en español: borrador automático, sin revisar.)
- Cuando escribes sobre un problema de matemáticas, el enlace a la página de escritura lleva solo la destreza, el número del problema y tu respuesta corta. El problema se vuelve a crear en este dispositivo y tu escritura se guarda aquí como cualquier otro borrador.
- En un dispositivo compartido, exporta tu trabajo desde el Pasaporte antes de que otra persona use el laboratorio.

### Tu voz y tus grabaciones

- El micrófono se enciende solo cuando presionas grabar.
- Una grabación desaparece al cerrar o recargar la página, a menos que presiones “Guardar para mi docente”. Las grabaciones guardadas se quedan en este dispositivo hasta 30 días (las 12 más recientes), y puedes borrarlas antes.
- Algunas tareas orales pueden convertir tu voz en palabras con el reconocimiento de voz del navegador. El laboratorio pide primero el reconocimiento en el dispositivo; algunos navegadores usan su propio servicio de voz. Siempre puedes escribir en su lugar.
- “Escuchar” y “Leer esta página” usan las voces que ya tiene tu dispositivo.

### Solo si te unes a una clase

- Te unes con el código de clase de tu docente y un alias: un apodo, nunca un correo ni tu nombre completo.
- Entonces tu progreso de práctica y un resumen corto se copian en la base de datos de clases de este sitio (Cloudflare D1) para que tu docente vea tu trabajo.
- Una grabación llega a tu docente solo cuando eliges enviarla. Tu docente puede responder con una nota de voz. Las grabaciones enviadas y las notas de voz se borran después de 30 días.
- La “segunda mirada” a tu escritura envía solo tu borrador, y solo cuando presionas su botón.
- Una clase que no se usa durante 120 días se borra con todo lo que contiene.

### Si tu docente comparte un conjunto de práctica

- El enlace de un conjunto es solo una lista de actividades. No inicias sesión y no hace falta un nombre.
- Al terminar, la página crea un código corto en tu dispositivo. Dice qué actividades terminaste y un resultado aproximado de cada una. No tiene nombre ni respuestas.
- No se envía nada a este sitio ni se guarda en un servidor. Tú le das el código a tu docente, y tu docente lo escribe o lo pega en una herramienta que funciona en su propio dispositivo.
- El código es un recibo que detecta errores al escribir. No es un secreto y no puede probar quién hizo el trabajo.

### Ayudantes de IA: lo que reciben y lo que guardan

- La IA se usa en pocos lugares, y cada uno funciona solo cuando una persona presiona su botón o envía una pregunta escrita: el Sr. Neft (la guía de las páginas para docentes y familias), la “segunda mirada” a la escritura en una clase, el entrenador de Book Studio, los personajes de las simulaciones y algunas herramientas solo para docentes.
- Ningún ayudante de IA escribe tu trabajo, da una nota o un nivel, ni ve tu nombre. La “segunda mirada” a la escritura solo elige qué consejo escrito por nosotros mostrar. El entrenador de Book Studio solo hace preguntas.
- Sr. Neft: tu pregunta escrita (hasta 400 caracteres) y hasta tres turnos anteriores van a un modelo de IA (Google Gemini, o si no Anthropic Claude Haiku, o si no Cloudflare Workers AI). Por favor no escribas nombres. Guardamos la pregunta 90 días, con los nombres, correos y teléfonos reemplazados, junto con la página, el grado elegido, el idioma y la hora. No guardamos la dirección IP ni la respuesta.
- “Segunda mirada” a la escritura y entrenador de Book Studio: solo las palabras que escribiste (hasta unos 2,000 caracteres) van a Anthropic Claude Haiku o a Cloudflare Workers AI, nunca a Gemini. No se guarda nada y no se envía ningún nombre, imagen ni grabación.
- Personajes de las simulaciones: solo tu pregunta escrita, con los nombres, correos y teléfonos reemplazados antes, va al modelo, que solo elige qué respuesta escrita por nosotros da el personaje. Si no hay un servicio de IA disponible, cada ayudante se detiene y el laboratorio muestra sus consejos integrados.

### Conteos anónimos de actividad

- Cuando empiezas, pides ayuda, terminas o dejas una actividad de práctica, la página suma uno al total de esa actividad. El total no tiene nombre, cuenta, identificador de dispositivo o navegador, dirección IP, cookie ni nada de lo que escribiste o dijiste.
- Usamos los totales para ver qué actividades son muy difíciles, muy fáciles o confusas, y así corregirlas. Cada total se guarda por actividad y por día. Los totales diarios de más de 90 días se combinan en totales semanales.
- No se toman conteos en las páginas de docentes, de clase ni de familia, en los estudios de escritura ni en las actividades de escritura. El Ciclo de aprendizaje cuenta en qué etapa llegó un estudiante, nunca lo que escribió. El informe del propietario omite cualquier actividad-día con menos de 10 eventos, para que no se pueda identificar a una clase pequeña.
- No se cuenta nada cuando tu navegador envía Global Privacy Control o No rastrear. También puedes desactivar los conteos en este navegador con el botón de abajo. Esa elección se guarda solo en este dispositivo, con el nombre “ewl.signals.off”.
- Un total no se puede rastrear hasta una persona, así que no se puede borrar para una sola persona. Borrar los datos del navegador no quita los conteos ya sumados.

### Nuestras prácticas con los datos de estudiantes

- Privacidad infantil (COPPA): sin cuentas y sin información personal obligatoria; basta con un alias.
- Registros escolares (FERPA): los datos de clase se usan solo para enseñar y solo los ven el estudiante y su docente.
- Ley de Privacidad de Datos Estudiantiles de Maryland: no se venden datos de estudiantes, no hay publicidad dirigida, no se crean perfiles para nada que no sea la escuela y los datos se borran cuando se pide.
- Esto describe cómo funciona el laboratorio. No es asesoría legal.

### Cómo borrar tus datos

- En este dispositivo: presiona “Empezar todo de nuevo” al final de cualquier página del laboratorio. Borra todo el trabajo del laboratorio, las grabaciones guardadas y las opciones de aquí.
- Las grabaciones y postales guardadas también tienen su propio botón Eliminar en el Pasaporte.
- En una clase: “Salir de la clase” en la página Mi clase desconecta este dispositivo. Para borrar lo que la clase ya tiene, pídeselo a tu docente: puede quitar a un estudiante o borrar toda la clase.

## Questions for counsel
1. Whether the "Our practices for student data" wording (COPPA, FERPA, Maryland Student Data Privacy Act) is appropriate to publish.
2. Whether Anthropic, Google (Gemini) and Cloudflare are "subprocessors" needing agreements, given the AI helpers send a
   learner's draft (Claude Haiku or Workers AI) or a typed question (Gemini, Claude Haiku or Workers AI) on a button press.
3. The 90-day question log of the Mr. Neft guide (questions with names, emails and phone numbers replaced; no IP address,
   no answer) and the 120-day deletion of unused classes and 30-day deletion of voice notes and shared recordings.
4. The Teacher Hub and WIDA Data Studio are served with no password on thelanguagepage.com (a decision of 2026-11-17).
5. Whether the Spanish text, which is machine-drafted and unreviewed (H-05), may be published as the Spanish privacy notice.
6. Whether anonymous per-activity counters (no identifier, 10-event reporting floor, 90-day daily retention) count as "data about
   students" for COPPA, FERPA or the Maryland Student Data Privacy Act, and whether the wording on the privacy pages is adequate.

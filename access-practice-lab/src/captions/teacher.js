// Live captions, teacher page. The teacher types a line (works everywhere) or, only where the browser reports that
// speech recognition runs on this device, speaks. Each line goes to the class's caption room as TEXT; students read
// it on their own device. Audio never leaves this computer, a line lives about 90 seconds on the server, and nothing
// is kept unless the teacher chooses "keep a transcript on this device" (held in memory, saved only by Download).
import {
  captionTeacherClient,
  newSegId,
  splitCaptionText,
} from "../../../shared/live-captions/client.js";
import { CAPTION_LIMITS } from "../../../shared/live-captions/contract.js";
import { crumbsHTML } from "../components.js";
import { FUNCTIONS, defaultBank } from "../level/utterances.js";
import { BASE, esc, html, raw, safeJson, toHtml } from "../util.js";
import {
  captionErrorText,
  flagsFor,
  onDeviceSpeech,
  parseGlossaryText,
  segmentsFromResults,
  speechControls,
} from "./logic.js";

const CLASSES_KEY = "accessPracticeLabClass:v1:teacher-classes";
const SITE_KEY = "accessPracticeLabClass:v1:site-key";

const savedClasses = () => {
  try {
    const list = safeJson(localStorage.getItem(CLASSES_KEY), []);
    return Array.isArray(list)
      ? list.filter((c) => c && typeof c.code === "string" && c.passcode)
      : [];
  } catch {
    return [];
  }
};
const siteKey = () => {
  try {
    return sessionStorage.getItem(SITE_KEY) || "";
  } catch {
    return "";
  }
};

export function renderTeacher(ctx, I) {
  return {
    title: I.S("Live captions (teacher)", "Subtítulos en vivo (docente)"),
    html: html`${crumbsHTML([
        [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
        [I.S("Live captions", "Subtítulos en vivo"), null],
      ])}
      <section class="cap-page" aria-labelledby="capTTitle">
        <h1 id="capTTitle" tabindex="-1">${I.T("Live captions", "Subtítulos en vivo")}</h1>
        <p class="fine">
          ${I.T("Type a line and students in your class room read it on their own device, at their own text size. Text only: no audio is recorded or sent, and each line disappears in about two minutes.", "Escriba una línea y los estudiantes de su clase la leen en su propio dispositivo, con su propio tamaño de letra. Solo texto: no se graba ni se envía audio, y cada línea desaparece en unos dos minutos.")}
        </p>
        <div id="capOff" hidden></div>
        <div id="capMain" data-nsr-ignore></div>
        <p class="fine">${I.T("Not an official WIDA test, score or placement.", "No es una prueba, puntuación ni ubicación oficial de WIDA.")}</p>
      </section>`,
  };
}

export function mountTeacher(
  root,
  I,
  { fetchImpl = (...a) => fetch(...a), env = globalThis, classes = savedClasses, pollMs = CAPTION_LIMITS.pollMs } = {},
) {
  const S = I.S;
  const main = root.querySelector("#capMain");
  const S_ = (en, es) => esc(S(en, es));
  const st = {
    cls: null, // { code, passcode }
    client: null,
    room: "none", // none | live | paused | ended
    sent: [],
    replies: [],
    since: 0,
    keep: false,
    transcript: [],
    speech: { ok: false, reason: "unchecked", on: false },
    msg: "",
    glossaryText: "",
  };
  let timer = null;
  let rec = null;
  let dead = false;

  const say = (msg) => {
    st.msg = msg;
    const el = main.querySelector("#capMsg");
    if (el) el.textContent = msg;
  };

  const SPEECH_NOTE = {
    unsupported: S(
      "This browser cannot turn speech into captions. Typing works everywhere.",
      "Este navegador no puede convertir la voz en subtítulos. Escribir funciona en todas partes.",
    ),
    "no-local-mode": S(
      "This browser's speech recognition may send audio to a server, so this site will not use it. Type your captions.",
      "El reconocimiento de voz de este navegador podría enviar audio a un servidor, así que este sitio no lo usa. Escriba sus subtítulos.",
    ),
    "no-local-pack": S(
      "This browser has no on-device English speech pack. Type your captions.",
      "Este navegador no tiene un paquete de voz en inglés en el dispositivo. Escriba sus subtítulos.",
    ),
    "pack-not-installed": S(
      "Your browser can download an on-device speech pack, but this site does not start that download. Type your captions.",
      "Su navegador puede descargar un paquete de voz en el dispositivo, pero este sitio no inicia esa descarga. Escriba sus subtítulos.",
    ),
    unchecked: S(
      "Speech to captions is optional. Checking asks your browser whether it can listen on this device, without sending audio anywhere.",
      "Pasar voz a subtítulos es opcional. La revisión le pregunta a su navegador si puede escuchar en este dispositivo, sin enviar audio a ningún lado.",
    ),
    checking: S(
      "Checking whether speech can run on this device…",
      "Revisando si la voz puede funcionar en este dispositivo…",
    ),
  };

  function picker() {
    const list = classes();
    const opts = list
      .map(
        (c) => `<option value="${esc(c.code)}">${esc(c.title || c.code)} (${esc(c.code)})</option>`,
      )
      .join("");
    return `<form id="capOpenForm" class="cap-card">
      <h2>${S_("Choose your class", "Elija su clase")}</h2>
      ${list.length ? `<label class="field">${S_("Your classes on this device", "Sus clases en este dispositivo")}<select id="capClassPick">${opts}</select></label><button type="submit" class="btn" data-use="saved">${S_("Use this class", "Usar esta clase")}</button><p class="fine">${S_("Or enter a class code and passcode:", "O escriba un código de clase y un código de acceso:")}</p>` : `<p class="fine">${S_("Enter your class code and its teacher passcode. You can see both in the class teacher view.", "Escriba el código de su clase y su código de acceso de docente. Puede verlos en la vista de clase del docente.")}</p>`}
      <label class="field">${S_("Class code", "Código de clase")}<input id="capCode" maxlength="6" autocomplete="off" autocapitalize="characters"></label>
      <label class="field">${S_("Teacher passcode", "Código de acceso del docente")}<input id="capPass" type="password" autocomplete="off"></label>
      <button type="submit" class="btn ghost" data-use="typed">${S_("Use this code", "Usar este código")}</button>
      <p class="fine">${S_("The passcode is kept in this tab only while the page is open.", "El código de acceso se guarda en esta pestaña solo mientras la página está abierta.")}</p>
    </form>`;
  }

  const quickLines = (fn, level) =>
    defaultBank
      .variants(fn, level)
      .filter((u) => u.slots.length === 0)
      .map(
        (u) =>
          `<button type="button" class="btn ghost small" data-quick="${esc(u.text)}">${esc(u.text)}</button>`,
      )
      .join("");

  const sentList = () =>
    st.sent
      .slice(-8)
      .map(
        (l) =>
          `<li class="${l.ok ? "" : "cap-bad"}">${esc(l.text)} <span class="fine">${l.ok ? S_("sent", "enviado") : S_("not sent", "no enviado")}</span></li>`,
      )
      .join("");
  const replyList = () =>
    st.replies.length
      ? st.replies
          .slice(-8)
          .map(
            (r) =>
              `<li><strong>${esc(r.alias || S("A student", "Un estudiante"))}:</strong> ${esc(r.text)}${r.original ? ` <q>${esc(r.original)}</q>` : ""}</li>`,
          )
          .join("")
      : `<li class="fine">${S_("No notes from students.", "No hay notas de estudiantes.")}</li>`;

  function paint() {
    if (!st.cls) {
      main.innerHTML = picker();
      return;
    }
    const keepLine = main.querySelector("#capLine")?.value ?? "";
    st.glossaryText = main.querySelector("#capGloss")?.value ?? st.glossaryText;
    const live = st.room === "live" || st.room === "paused";
    const speechNote = SPEECH_NOTE[st.speech.reason] || "";
    main.innerHTML = `<div class="cap-card">
      <p><strong>${S_("Class", "Clase")} ${esc(st.cls.code)}</strong> · <span id="capState" data-state="${st.room}">${esc({ none: S("Room closed", "Sala cerrada"), live: S("Room is live", "La sala está en vivo"), paused: S("Room is paused", "La sala está en pausa"), ended: S("Room ended", "La sala terminó") }[st.room])}</span></p>
      <div class="cap-actions">
        ${live ? "" : `<button type="button" class="btn" data-room="open">${S_("Start captions room", "Iniciar la sala de subtítulos")}</button>`}
        ${st.room === "live" ? `<button type="button" class="btn ghost" data-room="pause">${S_("Pause", "Pausar")}</button>` : ""}
        ${st.room === "paused" ? `<button type="button" class="btn" data-room="resume">${S_("Resume", "Reanudar")}</button>` : ""}
        ${live ? `<button type="button" class="btn ghost" data-room="end">${S_("Stop and clear", "Detener y borrar")}</button>` : ""}
        <button type="button" class="btn ghost" data-room="switch">${S_("Change class", "Cambiar de clase")}</button>
      </div>
      <p id="capMsg" role="status" aria-live="polite">${esc(st.msg)}</p>
    </div>
    <details class="cap-card"><summary>${S_("Words for this lesson (optional)", "Palabras de esta lección (opcional)")}</summary>
      <p class="fine">${S_("One per line: term | short meaning | español. Students who pick Spanish see the Spanish word only if you typed it. Up to 12 lines.", "Una por línea: término | significado corto | español. Los estudiantes que elijan español ven la palabra en español solo si usted la escribió. Hasta 12 líneas.")}</p>
      <label class="field">${S_("Word list", "Lista de palabras")}<textarea id="capGloss" rows="4" maxlength="1800">${esc(st.glossaryText)}</textarea></label>
      ${live ? `<button type="button" class="btn ghost" data-room="words">${S_("Update the words", "Actualizar las palabras")}</button>` : `<p class="fine">${S_("They are sent when you start the room.", "Se envían cuando inicia la sala.")}</p>`}
    </details>
    <form id="capSend" class="cap-card">
      <label class="field" for="capLine">${S_("Caption line", "Línea de subtítulo")}</label>
      <textarea id="capLine" rows="2" maxlength="${CAPTION_LIMITS.maxTextChars * 3}" ${live ? "" : "disabled"}></textarea>
      <p class="fine">${S_("Press Enter to send. Shift+Enter makes a new line. Long text is split into lines.", "Presione Enter para enviar. Mayús+Enter hace una línea nueva. El texto largo se divide en líneas.")}</p>
      <button type="submit" class="btn" ${live ? "" : "disabled"}>${S_("Send caption", "Enviar subtítulo")}</button>
      <details><summary>${S_("Quick lines", "Líneas rápidas")}</summary>
        <label class="field">${S_("Kind", "Tipo")}<select id="capQFn">${FUNCTIONS.map((f) => `<option>${f}</option>`).join("")}</select></label>
        <label class="field">${S_("Support level (a target for the line)", "Nivel de apoyo (una meta para la línea)")}<select id="capQLv">${[1, 2, 3, 4, 5, 6].map((n) => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <div id="capQuick" class="cap-actions">${quickLines("greet", 3)}</div>
      </details>
    </form>
    <div class="cap-card"><h2>${S_("Speech", "Voz")}</h2>
      ${st.speech.ok ? `<p class="fine">${S_("Your browser runs speech recognition on this device. No audio is sent anywhere. Check each line: recognition makes mistakes.", "Su navegador reconoce la voz en este dispositivo. No se envía audio a ningún lado. Revise cada línea: el reconocimiento comete errores.")}</p><button type="button" class="btn ghost" data-speech="toggle" aria-pressed="${st.speech.on}" ${live ? "" : "disabled"}>${st.speech.on ? S_("Stop listening", "Dejar de escuchar") : S_("Listen on this device", "Escuchar en este dispositivo")}</button>` : `<p class="fine" id="capSpeechNote">${esc(speechNote)}</p>${st.speech.reason === "unchecked" ? `<button type="button" class="btn ghost" data-speech="check">${S_("Check speech on this device", "Revisar la voz en este dispositivo")}</button>` : ""}`}
    </div>
    <div class="cap-card"><h2>${S_("Sent lines", "Líneas enviadas")}</h2><ul id="capSent">${sentList()}</ul>
      <label class="field-check"><input type="checkbox" id="capKeep" ${st.keep ? "checked" : ""}> ${S_("Keep a transcript on this device", "Guardar una transcripción en este dispositivo")}</label>
      <p class="fine">${S_("Off by default. It stays in this page's memory and is saved only if you press Download. It is never uploaded.", "Está desactivado por defecto. Queda en la memoria de esta página y solo se guarda si presiona Descargar. Nunca se sube.")}</p>
      <button type="button" class="btn ghost" data-act="download" ${st.keep && st.transcript.length ? "" : "disabled"}>${S_("Download transcript", "Descargar transcripción")}</button>
    </div>
    <div class="cap-card"><h2>${S_("Notes from students", "Notas de los estudiantes")}</h2><ul id="capReplies" aria-live="polite">${replyList()}</ul></div>`;
    const box = main.querySelector("#capLine");
    if (box) box.value = keepLine;
  }

  async function sendLine(text, source = "typed", conf = null) {
    const parts = splitCaptionText(text);
    if (!parts.length) {
      say(captionErrorText(S, { error: "empty-text" }));
      return false;
    }
    let all = true;
    for (const part of parts) {
      const res = await st.client.segment({
        segId: newSegId(),
        text: part,
        source,
        ...(conf != null ? { conf } : {}),
        flags: source === "typed" ? [] : flagsFor(part, conf),
      });
      st.sent.push({ text: part, ok: res.ok });
      if (res.ok && st.keep) st.transcript.push(part);
      if (!res.ok) {
        say(captionErrorText(S, res));
        all = false;
        break;
      }
    }
    const list = main.querySelector("#capSent");
    if (list) list.innerHTML = sentList();
    const dl = main.querySelector('[data-act="download"]');
    if (dl) dl.disabled = !(st.keep && st.transcript.length);
    if (all) say(S("Sent.", "Enviado."));
    return all;
  }

  async function refresh() {
    if (!st.client || dead) return;
    const res = await st.client.poll(st.since, 0);
    if (!res.ok || dead) return;
    const next = res.open ? res.room?.status || "live" : st.room === "ended" ? "ended" : "none";
    if (next !== st.room) {
      st.room = next;
      paint();
    }
    for (const seg of res.segments || []) {
      st.since = Math.max(st.since, seg.seq);
      if (seg.kind === "reply") st.replies.push(seg);
    }
    const el = main.querySelector("#capReplies");
    if (el) el.innerHTML = replyList();
  }

  async function startRoom() {
    const parsed = parseGlossaryText(main.querySelector("#capGloss")?.value ?? st.glossaryText);
    st.glossaryText = main.querySelector("#capGloss")?.value ?? st.glossaryText;
    const res = await st.client.open(parsed.glossary);
    if (!res.ok) return say(captionErrorText(S, res));
    st.room = "live";
    st.since = 0;
    st.replies = [];
    paint();
    say(
      parsed.rejected.length
        ? S(
            `Room started. Skipped ${parsed.rejected.length} word-list line(s) that did not fit.`,
            `Sala iniciada. Se omitieron ${parsed.rejected.length} línea(s) de la lista que no cabían.`,
          )
        : S(
            "Room started. Students in your class can open Live captions now.",
            "Sala iniciada. Los estudiantes de su clase ya pueden abrir los subtítulos en vivo.",
          ),
    );
  }

  async function control(change, done) {
    const res = await st.client.control(change);
    if (!res.ok) return say(captionErrorText(S, res));
    st.room = res.room?.status || st.room;
    if (change.status === "ended") stopSpeech();
    paint();
    say(done);
  }

  function stopSpeech() {
    st.speech.on = false;
    try {
      rec?.stop();
    } catch {}
    rec = null;
  }

  function startSpeech() {
    const SR = st.speech.SR;
    const r = new SR();
    r.lang = "en-US";
    // Refuse anything that did not accept on-device mode: a recognizer that ignored it may be sending audio away.
    try {
      r.processLocally = true;
    } catch {
      /* a read-only property means the browser will not run locally */
    }
    if (r.processLocally !== true) {
      st.speech = { ok: false, reason: "no-local-mode", on: false };
      paint();
      return;
    }
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (const seg of segmentsFromResults(e.results, e.resultIndex))
        sendLine(seg.text, "speech-local", seg.conf);
    };
    r.onend = () => {
      if (st.speech.on && st.room === "live" && !dead) {
        try {
          r.start();
        } catch {
          stopSpeech();
          paint();
        }
      }
    };
    r.onerror = (e) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed") {
        stopSpeech();
        paint();
        say(
          S(
            "The microphone was not allowed. Type your captions instead.",
            "No se permitió el micrófono. Escriba sus subtítulos.",
          ),
        );
      }
    };
    rec = r;
    st.speech.on = true;
    try {
      r.start();
    } catch {
      stopSpeech();
    }
    paint();
  }

  function download() {
    const blob = new Blob([`${st.transcript.join("\n")}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `captions-${st.cls.code}.txt`,
    });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function chooseClass(code, passcode) {
    const clean = String(code || "")
      .toUpperCase()
      .replace(/[^A-Z2-9]/g, "");
    if (clean.length !== 6 || !passcode) return say(captionErrorText(S, { error: "invalid-code" }));
    st.cls = { code: clean, passcode };
    st.client = captionTeacherClient({ fetchImpl, code: clean, passcode, siteKey });
    st.room = "none";
    st.since = 0;
    paint();
    refresh().then(
      () =>
        st.room !== "none" &&
        say(
          S("A room is already open for this class.", "Ya hay una sala abierta para esta clase."),
        ),
    );
  }

  const onSubmit = (e) => {
    e.preventDefault();
    if (e.target.id === "capOpenForm") {
      if (e.submitter?.dataset.use === "saved") {
        const c = classes().find((x) => x.code === main.querySelector("#capClassPick")?.value);
        if (c) chooseClass(c.code, c.passcode);
      } else
        chooseClass(main.querySelector("#capCode").value, main.querySelector("#capPass").value);
    } else if (e.target.id === "capSend") {
      const box = main.querySelector("#capLine");
      const text = box.value;
      sendLine(text).then((ok) => {
        if (ok) box.value = "";
        box.focus();
      });
    }
  };
  const onClick = (e) => {
    const t = e.target.closest?.("button");
    if (!t || !st.cls) return;
    if (t.dataset.room === "open") startRoom();
    else if (t.dataset.room === "pause")
      control(
        { status: "paused" },
        S(
          "Paused. Students see that captions are paused.",
          "En pausa. Los estudiantes ven que los subtítulos están en pausa.",
        ),
      );
    else if (t.dataset.room === "resume")
      control({ status: "live" }, S("Live again.", "En vivo de nuevo."));
    else if (t.dataset.room === "end")
      control(
        { status: "ended", clear: true },
        S(
          "Stopped. Every caption line was cleared.",
          "Detenido. Se borraron todas las líneas de subtítulos.",
        ),
      );
    else if (t.dataset.room === "switch") {
      stopSpeech();
      st.cls = null;
      st.client = null;
      paint();
    } else if (t.dataset.room === "words") {
      st.glossaryText = main.querySelector("#capGloss").value;
      const parsed = parseGlossaryText(st.glossaryText);
      control(
        { glossary: parsed.glossary },
        S("Word list updated.", "Lista de palabras actualizada."),
      );
    } else if (t.dataset.quick !== undefined) {
      const box = main.querySelector("#capLine");
      box.value = t.dataset.quick;
      box.focus();
    } else if (t.dataset.speech === "check") {
      st.speech = { ok: false, reason: "checking", on: false };
      paint();
      onDeviceSpeech(env).then((res) => {
        if (dead) return;
        st.speech = { ...res, on: false };
        paint();
      });
    } else if (t.dataset.speech === "toggle") {
      if (st.speech.on) {
        stopSpeech();
        paint();
      } else startSpeech();
    } else if (t.dataset.act === "download") download();
  };
  const onChange = (e) => {
    if (e.target.id === "capKeep") {
      st.keep = e.target.checked;
      if (!st.keep) st.transcript = [];
      paint();
    } else if (e.target.id === "capQFn" || e.target.id === "capQLv") {
      main.querySelector("#capQuick").innerHTML = quickLines(
        main.querySelector("#capQFn").value,
        Number(main.querySelector("#capQLv").value),
      );
    }
  };
  const onKey = (e) => {
    if (e.target.id === "capLine" && e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      main.querySelector("#capSend").requestSubmit();
    }
  };
  main.addEventListener("submit", onSubmit);
  main.addEventListener("click", onClick);
  main.addEventListener("change", onChange);
  main.addEventListener("keydown", onKey);

  // Only the cheap property check runs on load: asking the speech service itself can crash some browser builds.
  const controls = speechControls(env);
  if (!controls.ok) st.speech = { ...controls, on: false };
  paint();
  timer = setInterval(() => refresh(), pollMs);
  return () => {
    dead = true;
    clearInterval(timer);
    stopSpeech();
    main.removeEventListener("submit", onSubmit);
    main.removeEventListener("click", onClick);
    main.removeEventListener("change", onChange);
    main.removeEventListener("keydown", onKey);
  };
}

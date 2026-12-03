// biome-ignore-all lint/correctness/noUndeclaredVariables: core and play are joined into one function scope by homework-v4.mjs, so each file uses the other's names
// biome-ignore-all lint/correctness/noUnusedVariables: functions defined here are called from the sibling file in the same scope
/* Family Math Studio 4.0, part 2 of 2: Flip Pairs, the Calm minute, and the Family tab (weekly recap, calendar reminder).
   Shares one function scope with homework-v4.core.js (see scripts/lib/homework-v4.mjs). Nothing here is timed against the
   child: the only clock is the breathing guide, and it can be stopped at any moment. */

/* ---- Flip Pairs: match each word with what it means ------------------------------------------------------------- */
var pairs = { cards: [], open: [], found: 0, total: 0, lock: false };
function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
function wordCount(s) {
  return String(s || "")
    .trim()
    .split(/\s+/).length;
}
function faceText(c) {
  return pick(c.en, c.es);
}
function cardLabel(c, i) {
  var n = i + 1;
  if (c.matched)
    return pick("Card " + n + ", matched: ", "Tarjeta " + n + ", pareja: ") + faceText(c);
  if (c.up)
    return (
      pick(
        "Card " + n + (c.kind === "t" ? ", word: " : ", meaning: "),
        "Tarjeta " + n + (c.kind === "t" ? ", palabra: " : ", significado: "),
      ) + faceText(c)
    );
  return pick("Card " + n + ", face down", "Tarjeta " + n + ", boca abajo");
}
function drawBoard(el) {
  var board = el.querySelector(".hw-v4-board");
  board.innerHTML = pairs.cards
    .map(function (c, i) {
      return (
        '<button type="button" class="hw-v4-fc' +
        (c.up ? " is-up" : "") +
        (c.matched ? " is-match" : "") +
        (c.kind === "d" ? " is-def" : "") +
        '" data-v4-flip="' +
        i +
        '" aria-label="' +
        esc(cardLabel(c, i)) +
        '"' +
        (c.matched ? ' aria-disabled="true"' : "") +
        '><span class="fc-in"><span class="fc-b" aria-hidden="true">?</span><span class="fc-f" aria-hidden="true">' +
        bi(esc(c.en), esc(c.es)) +
        "</span></span></button>"
      );
    })
    .join("");
  var st = el.querySelector(".hw-v4-status");
  st.innerHTML = bi(
    "Pairs found: " + pairs.found + " of " + pairs.total,
    "Parejas encontradas: " + pairs.found + " de " + pairs.total,
  );
}
function newPairs(el) {
  var board = el.querySelector(".hw-v4-board");
  var msg = el.querySelector(".hw-v4-pairs-msg");
  msg.hidden = true;
  return vocabItems().then(function (items) {
    var ok = (items || []).filter(function (x) {
      return x && x.term && x.def && wordCount(x.def) <= 16 && x.term.length <= 30;
    });
    ok = shuffle(ok).slice(0, 6);
    if (ok.length < 3) {
      board.innerHTML = "";
      msg.hidden = false;
      msg.innerHTML = bi(
        "This lesson has too few words for a pairs game. Try the calm minute or open Words on the lesson page.",
        "Esta lección tiene pocas palabras para un juego de parejas. Prueba el minuto de calma o abre Palabras en la página de la lección.",
      );
      return;
    }
    var cards = [];
    ok.forEach(function (x, i) {
      cards.push({ pair: i, kind: "t", en: x.term, es: x.termEs || x.term });
      cards.push({ pair: i, kind: "d", en: x.def, es: x.defEs || x.def });
    });
    pairs = { cards: shuffle(cards), open: [], found: 0, total: ok.length, lock: false };
    drawBoard(el);
  });
}
function flipCard(i) {
  var el = PANELS.play;
  var c = pairs.cards[i];
  if (!c || pairs.lock || c.up || c.matched) return;
  c.up = true;
  pairs.open.push(i);
  drawBoard(el);
  var btn = el.querySelector('[data-v4-flip="' + i + '"]');
  if (btn) btn.focus();
  if (pairs.open.length < 2) return;
  var a = pairs.cards[pairs.open[0]];
  var b = pairs.cards[pairs.open[1]];
  pairs.lock = true;
  if (a.pair === b.pair) {
    window.setTimeout(
      function () {
        a.matched = b.matched = true;
        pairs.found++;
        pairs.open = [];
        pairs.lock = false;
        drawBoard(el);
        var again = el.querySelector('[data-v4-flip="' + i + '"]');
        if (again) {
          again.focus();
          burst(again, 10);
        }
        setMood("cheer", 1200);
        announce(
          "Match! " + a.en + " goes with its meaning.",
          "¡Pareja! " + a.es + " va con su significado.",
        );
        if (pairs.found === pairs.total) pairsWin(el);
      },
      reduced() ? 0 : 450,
    );
  } else {
    announce(
      "Not a match yet. They flip back so you can try again.",
      "Todavía no son pareja. Se voltean para que lo intentes otra vez.",
    );
    window.setTimeout(
      function () {
        a.up = b.up = false;
        pairs.open = [];
        pairs.lock = false;
        drawBoard(el);
        var back = el.querySelector('[data-v4-flip="' + i + '"]');
        if (back) back.focus();
      },
      reduced() ? 600 : 1100,
    );
  }
}
function pairsWin(el) {
  S.pairs[CFG.id] = 1;
  saveStore();
  var msg = el.querySelector(".hw-v4-pairs-msg");
  msg.hidden = false;
  msg.innerHTML =
    "<strong>" +
    bi("All pairs found!", "¡Encontraste todas las parejas!") +
    "</strong> " +
    bi(
      "You matched " + pairs.total + " words with their meanings.",
      "Uniste " + pairs.total + " palabras con sus significados.",
    ) +
    ' <button type="button" class="fm-btn fm-btn--primary" data-v4-again>' +
    bi("Play again", "Jugar otra vez") +
    "</button>";
  burst(el.querySelector(".hw-v4-board"), 30);
  setMood("cheer", 2200);
  announce("All pairs found!", "¡Encontraste todas las parejas!");
}
RENDER.play = function (el) {
  el.innerHTML =
    '<h3 class="hw-v4-h">' +
    bi("Flip Pairs", "Pares para voltear") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Flip two cards. Match each word with what it means. There is no timer and nothing is lost, so take your time.",
      "Voltea dos tarjetas. Une cada palabra con su significado. No hay reloj y no se pierde nada, así que tómate tu tiempo.",
    ) +
    "</p>" +
    '<p class="hw-v4-status" role="status"></p><div class="hw-v4-board" role="group" ' +
    labelAttrs("Flip Pairs cards", "Tarjetas de Pares para voltear") +
    '></div><p class="hw-v4-pairs-msg" role="status" hidden></p>' +
    '<p class="hw-v4-done-badge"' +
    (S.pairs[CFG.id] ? "" : " hidden") +
    ">" +
    bi(
      "You have matched all pairs for this lesson before.",
      "Ya uniste todas las parejas de esta lección antes.",
    ) +
    "</p>";
  newPairs(el);
};

/* ---- Calm minute: a breathing guide, five slow breaths ---------------------------------------------------------- */
var calm = { on: false, timer: null, cycles: 0 };
var PHASES = [
  ["in", 4000, "Breathe in slowly…", "Respira despacio…"],
  ["hold", 2000, "Hold gently…", "Sostén suavemente…"],
  ["out", 6000, "Breathe out, long and slow…", "Saca el aire, largo y lento…"],
];
function calmText(el, en, es) {
  el.querySelector(".hw-v4-breath").innerHTML = bi(esc(en), esc(es));
}
function calmStep(el, i) {
  if (!calm.on) return;
  var ph = PHASES[i % 3];
  if (i % 3 === 0) {
    calm.cycles++;
    if (calm.cycles > 5) return calmStop(el, true);
  }
  var orb = el.querySelector(".hw-v4-orb");
  orb.style.setProperty("--dur", ph[1] + "ms");
  orb.dataset.state = ph[0];
  calmText(el, ph[2], ph[3]);
  calm.timer = window.setTimeout(function () {
    calmStep(el, i + 1);
  }, ph[1]);
}
function calmStop(el, finished) {
  calm.on = false;
  window.clearTimeout(calm.timer);
  var orb = el && el.querySelector(".hw-v4-orb");
  if (orb) orb.dataset.state = "rest";
  if (el) {
    calmText(
      el,
      finished ? "Nice. Ready when you are." : "Paused. Start again whenever you like.",
      finished
        ? "Muy bien. Cuando quieras, seguimos."
        : "En pausa. Empieza otra vez cuando quieras.",
    );
    el.querySelector("[data-v4-calm]").innerHTML = bi("Start", "Empezar");
    if (finished) announce("Nice. Ready when you are.", "Muy bien. Cuando quieras, seguimos.");
  }
  setMood(baseMood());
}
RENDER.calm = function (el) {
  calm = { on: false, timer: null, cycles: 0 };
  el.innerHTML =
    '<h3 class="hw-v4-h">' +
    bi("Calm minute", "Minuto de calma") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Stuck or tired? Follow the glowing orb for five slow breaths. You can stop any time.",
      "¿Atascado o cansado? Sigue la esfera brillante durante cinco respiraciones lentas. Puedes parar cuando quieras.",
    ) +
    "</p>" +
    '<div class="hw-v4-orb" data-state="rest" aria-hidden="true"><i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i><i class="core"></i></div>' +
    '<p class="hw-v4-breath">' +
    bi("Press Start when you are ready.", "Toca Empezar cuando estés listo.") +
    "</p>" +
    '<p class="hw-v4-actions"><button type="button" class="fm-btn fm-btn--primary" data-v4-calm>' +
    bi("Start", "Empezar") +
    "</button></p>";
};
window.hwV4Pause = function () {
  if (calm.on) calmStop(PANELS.calm, false);
};

/* ---- Family tab: weekly recap, calendar reminder, forget-everything ---------------------------------------------- */
function weekRows() {
  var rows = [];
  for (var i = 6; i >= 0; i--) {
    var d = new Date();
    d.setDate(d.getDate() - i);
    var k = d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
    rows.push({ k: k, n: S.days[k] || 0, d: d });
  }
  return rows;
}
function dayName(d, style) {
  try {
    return d.toLocaleDateString(isEs() ? "es" : "en", { weekday: style });
  } catch (e) {
    return "";
  }
}
function recapText() {
  var rows = weekRows();
  var total = rows.reduce(function (a, r) {
    return a + r.n;
  }, 0);
  var active = rows.filter(function (r) {
    return r.n > 0;
  }).length;
  var since = rows[0].k;
  var cubes = S.trophies.filter(function (t) {
    return t.d >= since;
  }).length;
  return pick(
    "Family Math this week: " +
      total +
      " problems checked on " +
      active +
      " day" +
      (active === 1 ? "" : "s") +
      ", " +
      cubes +
      " trophy cube" +
      (cubes === 1 ? "" : "s") +
      " earned. Shared from EduWonderLab. No names are included.",
    "Matemáticas en familia esta semana: " +
      total +
      " problemas revisados en " +
      active +
      " día" +
      (active === 1 ? "" : "s") +
      ", " +
      cubes +
      " cubo" +
      (cubes === 1 ? "" : "s") +
      " trofeo ganado" +
      (cubes === 1 ? "" : "s") +
      ". Compartido desde EduWonderLab. No incluye nombres.",
  );
}
RENDER.family = function (el) {
  var rows = weekRows();
  var max = rows.reduce(function (a, r) {
    return Math.max(a, r.n);
  }, 1);
  var bars = rows
    .map(function (r) {
      return (
        '<li class="hw-v4-bar" style="--h:' +
        (r.n / max).toFixed(2) +
        '"><span class="col" aria-hidden="true"></span><span class="n">' +
        r.n +
        '</span><span class="d">' +
        esc(dayName(r.d, "narrow")) +
        '</span><span class="hw-sr-only">' +
        esc(dayName(r.d, "long") + ": " + r.n) +
        "</span></li>"
      );
    })
    .join("");
  var days = [0, 1, 2, 3, 4, 5, 6]
    .map(function (n) {
      var d = new Date(2024, 0, 7 + n);
      var on = S.remind.days.indexOf(n) >= 0;
      return (
        '<button type="button" class="hw-v4-day" data-v4-day="' +
        n +
        '" aria-pressed="' +
        on +
        '">' +
        esc(dayName(d, "short")) +
        "</button>"
      );
    })
    .join("");
  var times = "";
  for (var h = 15; h <= 20; h++) {
    [0, 30].forEach(function (m) {
      var v = p2(h) + ":" + p2(m);
      var label = (h > 12 ? h - 12 : h) + ":" + p2(m) + " " + (h >= 12 ? "PM" : "AM");
      times +=
        '<option value="' +
        v +
        '"' +
        (S.remind.time === v ? " selected" : "") +
        ">" +
        label +
        "</option>";
    });
  }
  el.innerHTML =
    '<h3 class="hw-v4-h">' +
    bi("This week on this device", "Esta semana en este dispositivo") +
    '</h3><ol class="hw-v4-week" aria-label="' +
    esc(pick("Problems checked each day this week", "Problemas revisados cada día esta semana")) +
    '">' +
    bars +
    "</ol>" +
    '<p class="hw-v4-note">' +
    esc(recapText()) +
    '</p><p class="hw-v4-actions"><button type="button" class="fm-btn" data-v4-copy>' +
    bi("Share or copy recap", "Compartir o copiar resumen") +
    "</button></p>" +
    '<h3 class="hw-v4-h">' +
    bi("Family math reminder", "Recordatorio de matemáticas en familia") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Pick the days and a time. We make a calendar reminder file for 10 minutes. It stays on your device and nothing is sent.",
      "Elijan los días y la hora. Hacemos un archivo de recordatorio de 10 minutos para su calendario. Se queda en su dispositivo y no se envía nada.",
    ) +
    "</p>" +
    '<div class="hw-v4-days" role="group" ' +
    labelAttrs("Days for the reminder", "Días del recordatorio") +
    ">" +
    days +
    '</div><label class="fm-field"><span class="fm-label">' +
    bi("Time", "Hora") +
    '</span><select class="fm-select" data-v4-time>' +
    times +
    "</select></label>" +
    '<p class="hw-v4-actions"><button type="button" class="fm-btn fm-btn--primary" data-v4-ics>' +
    bi("Download calendar reminder", "Descargar recordatorio de calendario") +
    '</button></p><p class="hw-v4-msg" role="status" data-v4-msg></p>' +
    '<h3 class="hw-v4-h">' +
    bi("Your data", "Sus datos") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Buddy, trophies and the weekly recap live only on this device.",
      "El compañero, los trofeos y el resumen semanal viven solo en este dispositivo.",
    ) +
    "</p>" +
    '<p class="hw-v4-actions" data-v4-forgetrow><button type="button" class="fm-btn" data-v4-forget>' +
    bi("Forget everything on this device", "Borrar todo en este dispositivo") +
    "</button></p>";
};
function msg(en, es) {
  var m = D.querySelector("[data-v4-msg]");
  if (m) m.innerHTML = bi(esc(en), esc(es));
  announce(en, es);
}
function icsEsc(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}
function icsFold(line) {
  var out = [];
  while (line.length > 74) {
    out.push(line.slice(0, 74));
    line = " " + line.slice(74);
  }
  out.push(line);
  return out.join("\r\n");
}
function icsUtc(d) {
  return (
    d.getUTCFullYear() +
    p2(d.getUTCMonth() + 1) +
    p2(d.getUTCDate()) +
    "T" +
    p2(d.getUTCHours()) +
    p2(d.getUTCMinutes()) +
    p2(d.getUTCSeconds()) +
    "Z"
  );
}
function downloadIcs() {
  var days = S.remind.days.slice().sort();
  if (!days.length) return msg("Pick at least one day first.", "Primero elijan al menos un día.");
  var hm = S.remind.time.split(":");
  var now = new Date();
  var start = null;
  for (var i = 0; i < 8 && !start; i++) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, +hm[0], +hm[1], 0);
    if (days.indexOf(d.getDay()) >= 0 && d > now) start = d;
  }
  var CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  var both = B.classList.contains("lang-mode-bilingual");
  var title = both
    ? "Family Math, 10 minutes / Matemáticas en familia, 10 minutos"
    : pick("Family Math, 10 minutes", "Matemáticas en familia, 10 minutos");
  var url = window.location.origin + "/curriculum/family-connections/weekly-sheet/";
  var ymd =
    start.getFullYear() +
    p2(start.getMonth() + 1) +
    p2(start.getDate()) +
    "T" +
    p2(start.getHours()) +
    p2(start.getMinutes()) +
    "00";
  var lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EduWonderLab//Family Math Studio 4.0//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:fm4-" + Date.now().toString(36) + "@eduwonderlab.com",
    "DTSTAMP:" + icsUtc(new Date()),
    "DTSTART:" + ymd,
    "DURATION:PT10M",
    "RRULE:FREQ=WEEKLY;BYDAY=" +
      days
        .map(function (n) {
          return CODES[n];
        })
        .join(","),
    "SUMMARY:" + icsEsc(title),
    "DESCRIPTION:" +
      icsEsc(
        (both
          ? "Open this week's practice. / Abran la práctica de esta semana. "
          : pick("Open this week's practice. ", "Abran la práctica de esta semana. ")) + url,
      ),
    "URL:" + url,
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + icsEsc(title),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  var blob = new Blob([lines.map(icsFold).join("\r\n") + "\r\n"], {
    type: "text/calendar;charset=utf-8",
  });
  var a = D.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "family-math-reminder.ics";
  B.appendChild(a);
  a.click();
  window.setTimeout(function () {
    URL.revokeObjectURL(a.href);
    if (a.parentNode) a.parentNode.removeChild(a);
  }, 1500);
  msg(
    "Reminder file downloaded. Open it to add it to your calendar.",
    "Archivo descargado. Ábranlo para agregarlo a su calendario.",
  );
}
function copyRecap() {
  var text = recapText();
  if (navigator.share) {
    navigator.share({ text: text }).catch(function () {
      /* the family closed the share sheet */
    });
    return;
  }
  var done = function () {
    msg("Recap copied.", "Resumen copiado.");
  };
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(done, function () {
      msg(
        "Copy is not available on this device.",
        "Copiar no está disponible en este dispositivo.",
      );
    });
  else
    msg("Copy is not available on this device.", "Copiar no está disponible en este dispositivo.");
}
function forgetAll() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (e) {
    /* nothing to remove */
  }
  S.buddy = { kind: "cubo", name: "" };
  S.trophies = [];
  S.days = {};
  S.lessons = {};
  S.pairs = {};
  S.remind = { days: [1, 2, 3, 4], time: "18:00" };
  updateShelfViews();
  RENDER.family(PANELS.family);
  Array.prototype.forEach.call(
    D.querySelectorAll(".hw-v4-card .hw-v4-trophy-count, [data-v4-trophy-count]"),
    function (n) {
      n.textContent = "0";
    },
  );
  msg("Everything was removed from this device.", "Se borró todo de este dispositivo.");
}

D.addEventListener("click", function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var f = t.closest("[data-v4-flip]");
  if (f) return flipCard(+f.getAttribute("data-v4-flip"));
  if (t.closest("[data-v4-again]")) return newPairs(PANELS.play);
  var c = t.closest("[data-v4-calm]");
  if (c) {
    var el = PANELS.calm;
    if (calm.on) return calmStop(el, false);
    calm.on = true;
    calm.cycles = 0;
    c.innerHTML = bi("Pause", "Pausa");
    setMood("calm");
    return calmStep(el, 0);
  }
  var day = t.closest("[data-v4-day]");
  if (day) {
    var n = +day.getAttribute("data-v4-day");
    var at = S.remind.days.indexOf(n);
    if (at >= 0) S.remind.days.splice(at, 1);
    else S.remind.days.push(n);
    saveStore();
    return day.setAttribute("aria-pressed", String(at < 0));
  }
  if (t.closest("[data-v4-ics]")) return downloadIcs();
  if (t.closest("[data-v4-copy]")) return copyRecap();
  if (t.closest("[data-v4-forget]")) {
    var row = D.querySelector("[data-v4-forgetrow]");
    row.innerHTML =
      '<span class="hw-v4-note">' +
      bi(
        "Remove buddy, trophies and recap from this device?",
        "¿Borrar compañero, trofeos y resumen de este dispositivo?",
      ) +
      '</span> <button type="button" class="fm-btn fm-btn--primary" data-v4-forget-yes>' +
      bi("Yes, remove", "Sí, borrar") +
      '</button> <button type="button" class="fm-btn" data-v4-forget-no>' +
      bi("Keep", "Conservar") +
      "</button>";
    return;
  }
  if (t.closest("[data-v4-forget-yes]")) return forgetAll();
  if (t.closest("[data-v4-forget-no]")) return RENDER.family(PANELS.family);
});
D.addEventListener("change", function (e) {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-v4-time")) {
    S.remind.time = e.target.value;
    saveStore();
  }
});

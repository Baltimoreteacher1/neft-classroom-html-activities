/* Family Math Studio: the mystery guess and tonight's twist.
 * 1. The story card that opens Discover asks for a gut guess before any math. The guess comes back beside the worked
 *    example ("were you close?") and again at Celebrate, where the family rates how close it was. Nothing is graded.
 * 2. Every lesson gets one family game format ("twist"), picked from the lesson id so neighboring lessons differ. The
 *    story card names it; the Celebrate stop holds the full card.
 * Everything it keeps is in this browser's localStorage under `ewl_spark_v1`; it never sends anything anywhere. */
var SPARK_KEY = "ewl_spark_v1";
var sparkCfg = null;
try {
  sparkCfg = JSON.parse(document.getElementById("hw_v4_cfg").textContent);
} catch {
  sparkCfg = null;
}

var TWISTS = [
  {
    icon: "🔄",
    en: "Switch roles",
    es: "Cambien de papel",
    bodyEn:
      "You are the teacher now. Your grown-up solves one practice problem out loud and makes one mistake on purpose. Can you catch it and explain the fix?",
    bodyEs:
      "Ahora tú eres el maestro o la maestra. Tu adulto resuelve un problema en voz alta y comete un error a propósito. ¿Puedes encontrarlo y explicar cómo arreglarlo?",
  },
  {
    icon: "🎯",
    en: "Closest guess wins",
    es: "Gana el más cercano",
    bodyEn:
      "Pick one practice problem. Everyone guesses the answer before solving. Solve it together. The closest guess picks the next problem.",
    bodyEs:
      "Elijan un problema de práctica. Cada persona adivina la respuesta antes de resolver. Resuélvanlo juntos. Quien quede más cerca elige el siguiente problema.",
  },
  {
    icon: "✍️",
    en: "Make your own",
    es: "Inventa tu problema",
    bodyEn:
      "Write a problem like tonight's, using people or things in your home. Your grown-up solves it, and you check the answer.",
    bodyEs:
      "Escribe un problema como los de hoy, con personas o cosas de tu casa. Tu adulto lo resuelve y tú revisas la respuesta.",
  },
  {
    icon: "🏠",
    en: "Math hunt",
    es: "Búsqueda matemática",
    bodyEn:
      "Find two places at home where tonight's math could help. Pick one and explain it to your grown-up.",
    bodyEs:
      "Encuentra dos lugares en tu casa donde las matemáticas de hoy podrían ayudar. Elige uno y explícaselo a tu adulto.",
  },
  {
    icon: "🧩",
    en: "Two ways",
    es: "Dos caminos",
    bodyEn:
      "Solve one problem two different ways. Which way was faster? Which way would you teach a friend?",
    bodyEs:
      "Resuelve un problema de dos maneras diferentes. ¿Cuál fue más rápida? ¿Cuál le enseñarías a un amigo?",
  },
  {
    icon: "😮",
    en: "Stump the grown-up",
    es: "Reta a tu adulto",
    bodyEn:
      "Pick the hardest problem you solved tonight. Your grown-up tries it. You can give hints, but not the answer.",
    bodyEs:
      "Elige el problema más difícil que resolviste hoy. Tu adulto lo intenta. Puedes dar pistas, pero no la respuesta.",
  },
  {
    icon: "🎤",
    en: "Explain it fast",
    es: "Explícalo rápido",
    bodyEn:
      "Explain how you solved one problem in a few sentences, in any language. Then say it again using tonight's math words.",
    bodyEs:
      "Explica en pocas oraciones cómo resolviste un problema, en el idioma que quieras. Luego dilo otra vez con las palabras de matemáticas de hoy.",
  },
  {
    icon: "🔢",
    en: "Change one number",
    es: "Cambia un número",
    bodyEn:
      "Take one problem and change one number. Predict first: will the answer get bigger or smaller? Solve it to find out.",
    bodyEs:
      "Toma un problema y cambia un número. Primero predice: ¿la respuesta será mayor o menor? Resuélvelo para saberlo.",
  },
];

var CLOSE = [
  {
    k: "spot",
    icon: "🎯",
    en: "Spot on",
    es: "¡Exacto!",
    sayEn: "Spot on! Your number sense is sharp.",
    sayEs: "¡Exacto! Tienes muy buen sentido numérico.",
  },
  {
    k: "close",
    icon: "👍",
    en: "Close",
    es: "Cerca",
    sayEn: "Close! Guessing first trains your brain to check answers.",
    sayEs: "¡Cerca! Adivinar primero entrena tu mente para revisar respuestas.",
  },
  {
    k: "off",
    icon: "🤔",
    en: "Way off",
    es: "Muy lejos",
    sayEn: "That is how guessing works. Now you know what to look for next time.",
    sayEs: "Así funciona adivinar. Ahora sabes qué buscar la próxima vez.",
  },
];

function sparkEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function sparkIco(e) {
  return '<span class="hw-spark-ico" aria-hidden="true">' + e + "</span>";
}
function sparkBi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}

/* Neighboring lessons (6-7, 6-8, 6-8-part2 ...) land on different twists; review and practice pages hash their id. */
function twistFor(id, unit) {
  var m = /^\d+-(\d+)(?:-part(\d+))?$/.exec(id);
  var n;
  if (m) {
    n = Number(m[1]) + (Number(m[2] || 1) - 1) * 3 + Number(unit || 0) * 5;
  } else {
    n = 0;
    for (var i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) >>> 0;
  }
  return TWISTS[n % TWISTS.length];
}

function sparkLoad() {
  try {
    var s = JSON.parse(window.localStorage.getItem(SPARK_KEY));
    if (s && typeof s === "object" && s.lessons && typeof s.lessons === "object") return s;
  } catch {
    /* storage blocked or empty: the page still works, the guess just is not kept */
  }
  return { lessons: {} };
}
var sparkStore = sparkLoad();
function sparkSave() {
  try {
    window.localStorage.setItem(SPARK_KEY, JSON.stringify(sparkStore));
  } catch {
    /* storage full or blocked: keep the in-memory copy for this visit */
  }
}

function initSpark() {
  var id = String(sparkCfg.id);
  var twist = twistFor(id, sparkCfg.unit);
  var mine = sparkStore.lessons[id] || {};
  sparkStore.lessons[id] = mine;
  var guessBoxes = [];
  var recalls = [];
  var mysteries = [];

  function guessHTML() {
    return mine.g ? "<b>" + sparkEsc(mine.g) + "</b>" : "";
  }

  function paint() {
    guessBoxes.forEach(function (box) {
      var form = box.querySelector("form");
      var locked = box.querySelector("[data-spark-locked]");
      form.hidden = Boolean(mine.g);
      locked.hidden = !mine.g;
      if (mine.g) {
        locked.querySelector("[data-spark-val]").innerHTML = guessHTML();
      }
    });
    recalls.forEach(function (el) {
      el.hidden = !mine.g;
      if (mine.g) el.querySelector("[data-spark-val]").innerHTML = guessHTML();
    });
    mysteries.forEach(function (el) {
      el.hidden = !mine.g;
      if (mine.g) el.querySelector("[data-spark-val]").innerHTML = guessHTML();
      el.querySelectorAll("[data-spark-close]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-spark-close") === mine.r));
      });
      var say = el.querySelector("[data-spark-say]");
      var pickd = CLOSE.filter(function (c) {
        return c.k === mine.r;
      })[0];
      say.innerHTML = pickd ? sparkBi(pickd.sayEn, pickd.sayEs) : "";
    });
    document.querySelectorAll("[data-spark-done]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(Boolean(mine.t)));
      b.innerHTML = mine.t
        ? sparkIco("🎉") + sparkBi("We did the twist!", "¡Hicimos el reto!")
        : sparkBi("We did it", "Lo hicimos");
    });
  }

  /* 1. the story card: guess first, then name tonight's twist */
  document.querySelectorAll(".fm-hook.hw-hook").forEach(function (hook, i) {
    if (hook.querySelector(".hw-spark-guess")) return;
    var inputId = "hw_spark_in_" + i;
    var box = document.createElement("div");
    box.className = "hw-spark-guess";
    box.innerHTML =
      '<form class="hw-spark-form" novalidate>' +
      '<label class="hw-spark-label" for="' +
      inputId +
      '">' +
      sparkIco("🔮") +
      sparkBi("Your guess, before any math", "Tu predicción, antes de calcular") +
      "</label>" +
      '<span class="hw-spark-row"><input class="hw-spark-in" id="' +
      inputId +
      '" type="text" maxlength="40" autocomplete="off" spellcheck="false">' +
      '<button type="submit" class="hw-spark-btn">' +
      sparkBi("Lock it in", "Guardar") +
      "</button></span>" +
      '<span class="hw-spark-hint">' +
      sparkBi(
        "A gut guess is fine. You will see how close you were.",
        "Basta con una corazonada. Luego verás qué tan cerca estuviste.",
      ) +
      "</span></form>" +
      '<p class="hw-spark-locked" data-spark-locked hidden>' +
      sparkIco("🔒") +
      sparkBi("Your guess: ", "Tu predicción: ") +
      '<span data-spark-val></span> <button type="button" class="hw-spark-link" data-spark-change>' +
      sparkBi("Change", "Cambiar") +
      "</button></p>" +
      '<p class="hw-spark-tease">' +
      sparkIco("🎁") +
      sparkBi(
        "Tonight's twist: <strong>" +
          sparkIco(twist.icon) +
          twist.en +
          "</strong>. It is waiting at Celebrate.",
        "El reto de hoy: <strong>" +
          sparkIco(twist.icon) +
          twist.es +
          "</strong>. Te espera en Celebrar.",
      ) +
      "</p>" +
      '<p class="hw-sr-only" aria-live="polite" data-spark-live></p>';
    hook.appendChild(box);
    var form = box.querySelector("form");
    var input = box.querySelector("input");
    var live = box.querySelector("[data-spark-live]");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = input.value.replace(/\s+/g, " ").trim().slice(0, 40);
      if (!v) {
        input.focus();
        return;
      }
      mine.g = v;
      mine.r = "";
      sparkSave();
      paint();
      live.textContent =
        document.documentElement.lang === "es"
          ? "Predicción guardada: " + v
          : "Guess locked in: " + v;
      box.querySelector("[data-spark-change]").focus();
    });
    box.querySelector("[data-spark-change]").addEventListener("click", function () {
      input.value = mine.g || "";
      mine.g = "";
      mine.r = "";
      sparkSave();
      paint();
      input.focus();
    });
    guessBoxes.push(box);
  });

  /* 2. the worked example: the guess comes back while the steps unfold */
  document.querySelectorAll("details.fp-example").forEach(function (det) {
    var summary = det.querySelector("summary");
    if (!summary || det.querySelector(".hw-spark-recall")) return;
    var p = document.createElement("p");
    p.className = "hw-spark-recall";
    p.hidden = true;
    p.innerHTML =
      sparkIco("🔮") +
      sparkBi("Your guess was ", "Tu predicción fue ") +
      "<span data-spark-val></span>. " +
      sparkBi("Follow the steps. Were you close?", "Sigue los pasos. ¿Estuviste cerca?");
    summary.after(p);
    recalls.push(p);
  });

  /* 3. Celebrate: the twist card and the mystery check */
  var note = document.querySelector("#hw_panel_done .hw-saved-note");
  if (note && !document.querySelector(".hw-spark-card")) {
    var card = document.createElement("section");
    card.className = "hw-spark-card";
    card.setAttribute("aria-labelledby", "hw_spark_title");
    card.innerHTML =
      '<p class="hw-spark-kicker">' +
      sparkIco("🎁") +
      sparkBi("Tonight's twist", "El reto de hoy") +
      "</p>" +
      '<h3 class="hw-spark-title" id="hw_spark_title">' +
      sparkIco(twist.icon) +
      sparkBi(twist.en, twist.es) +
      "</h3>" +
      '<p class="hw-spark-body">' +
      sparkBi(twist.bodyEn, twist.bodyEs) +
      "</p>" +
      '<button type="button" class="hw-spark-btn" data-spark-done aria-pressed="false"></button>' +
      '<div class="hw-spark-mystery" hidden>' +
      '<p class="hw-spark-mq" id="hw_spark_mq">' +
      sparkIco("🔮") +
      sparkBi("Your guess at the start: ", "Tu predicción al empezar: ") +
      "<span data-spark-val></span>. " +
      sparkBi("How close were you?", "¿Qué tan cerca estuviste?") +
      "</p>" +
      '<div class="hw-spark-choices" role="group" aria-labelledby="hw_spark_mq">' +
      CLOSE.map(function (c) {
        return (
          '<button type="button" class="hw-spark-chip" aria-pressed="false" data-spark-close="' +
          c.k +
          '">' +
          sparkIco(c.icon) +
          sparkBi(c.en, c.es) +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<p class="hw-spark-say" aria-live="polite" data-spark-say></p>' +
      "</div>";
    note.parentElement.after(card);
    mysteries.push(card.querySelector(".hw-spark-mystery"));
    card.querySelector("[data-spark-done]").addEventListener("click", function () {
      mine.t = mine.t ? 0 : 1;
      sparkSave();
      paint();
    });
    card.querySelectorAll("[data-spark-close]").forEach(function (b) {
      b.addEventListener("click", function () {
        mine.r = b.getAttribute("data-spark-close");
        sparkSave();
        paint();
      });
    });
  }
  paint();
}

if (sparkCfg && sparkCfg.id && !window.__hwSpark) {
  window.__hwSpark = true;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSpark, { once: true });
  } else {
    initSpark();
  }
}

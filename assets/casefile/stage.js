// Case File stage: draws a scene descriptor (scenes.mjs) as an accessible SVG explainer.
// Rules (docs/casefile/README.md): the transcript carries the full meaning; motion is decoration of that text;
// reduced motion shows steps without animation; audio only starts on a click; nothing here grades an answer.
import { BANDS, textOf, VIEW } from "./scenes.mjs";

const NS = "http://www.w3.org/2000/svg";
const FILL = {
  ink: "#18181c",
  navy: "#2c3e63",
  yellow: "#ecd628",
  red: "#b2181e",
  paper: "#f4f1e8",
};
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent?.appendChild(n);
  return n;
};
const h = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs))
    k === "text" ? (n.textContent = v) : n.setAttribute(k, v);
  kids.forEach((c) => n.appendChild(c));
  return n;
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const LABELS = {
  en: {
    watch: "Watch it",
    replay: "Watch again",
    next: "Next step",
    slow: "Slower",
    predict: "What comes next? Think, then tap.",
    show: "Show me",
    help: "How to help",
    read: "Read every step",
    cap: "Case file",
  },
  es: {
    watch: "Verlo",
    replay: "Verlo otra vez",
    next: "Siguiente paso",
    slow: "Más lento",
    predict: "¿Qué sigue? Piensen y toquen.",
    show: "Muéstrame",
    help: "Cómo ayudar",
    read: "Leer todos los pasos",
    cap: "Expediente",
  },
};

function drawItem(g, it, lang, band, animate) {
  const grp = el("g", { class: "cf-item" }, g);
  const txt = (v) => textOf(v)[lang === "es" ? 1 : 0];
  if (it.k === "dots") {
    const total = it.cols * it.rows;
    for (let i = it.from || 0; i < total; i++) {
      const cx = it.x + (i % it.cols) * it.gap,
        cy = it.y + (it.up ? -1 : 1) * Math.floor(i / it.cols) * it.gap;
      el(
        "circle",
        { cx, cy, r: 12, fill: FILL[it.fill], stroke: FILL.ink, "stroke-width": 2 },
        grp,
      );
    }
  } else if (it.k === "box") {
    el(
      "rect",
      {
        x: it.x,
        y: it.y,
        width: it.w,
        height: it.h,
        rx: band.radius,
        fill: FILL[it.fill],
        stroke: FILL.ink,
        "stroke-width": 2.5,
      },
      grp,
    );
    if (it.label)
      el(
        "text",
        {
          x: it.x + it.w / 2,
          y: it.y + it.h / 2 + 8,
          "text-anchor": "middle",
          "font-size": 22,
          "font-weight": 700,
          fill: it.fill === "navy" ? "#fff" : FILL.ink,
        },
        grp,
      ).textContent = it.label;
  } else if (it.k === "ransom") {
    [...String(it.text)].forEach((ch, i) => {
      const tx = it.x + i * 30,
        tilt = ((i * 37) % 9) - 4;
      const tile = el("g", { transform: `translate(${tx} ${it.y}) rotate(${tilt})` }, grp);
      const dark = i % 3 === 1;
      el(
        "rect",
        {
          x: -3,
          y: -30,
          width: 28,
          height: 38,
          fill:
            it.red && i % 2 ? FILL.red : dark ? FILL.ink : i % 3 === 2 ? FILL.yellow : FILL.paper,
          stroke: FILL.ink,
          "stroke-width": 1.5,
        },
        tile,
      );
      el(
        "text",
        {
          x: 11,
          y: 0,
          "text-anchor": "middle",
          "font-size": 28,
          "font-weight": 800,
          "font-family": "'Playfair Display',Georgia,serif",
          fill: dark || (it.red && i % 2) ? "#fff" : FILL.ink,
        },
        tile,
      ).textContent = ch;
    });
  } else if (it.k === "text") {
    el(
      "text",
      {
        x: it.x,
        y: it.y,
        "font-size": it.size || 22,
        "font-style": it.italic ? "italic" : "normal",
        "font-family": "'Playfair Display',Georgia,serif",
        fill: FILL.ink,
      },
      grp,
    ).textContent = txt(it.text);
  } else if (it.k === "poly") {
    el(
      "polygon",
      {
        points: it.pts.map((q) => q.join(",")).join(" "),
        fill: FILL[it.fill],
        stroke: FILL.ink,
        "stroke-width": 2.5,
        "stroke-linejoin": "round",
      },
      grp,
    );
  } else if (it.k === "ring") {
    el(
      "ellipse",
      {
        cx: it.x,
        cy: it.y,
        rx: it.rx,
        ry: it.ry,
        fill: "none",
        stroke: FILL.red,
        "stroke-width": 5,
        "stroke-linecap": "round",
        "stroke-dasharray": "1400",
        "stroke-dashoffset": animate ? 1400 : 0,
        class: "cf-draw",
      },
      grp,
    );
  } else if (it.k === "arrow") {
    el(
      "line",
      {
        x1: it.x1,
        y1: it.y1,
        x2: it.x2,
        y2: it.y2,
        stroke: FILL.red,
        "stroke-width": 5,
        "stroke-linecap": "round",
        "stroke-dasharray": "12 9",
        "marker-end": "url(#cf-head)",
      },
      grp,
    );
  }
  return grp;
}

export function mountCaseFile(host, scene, opts = {}) {
  const band = BANDS[scene.band] || BANDS["6-8"];
  let lang = opts.lang || (document.documentElement.lang === "es" ? "es" : "en");
  let predicted = false,
    step = -1,
    timer = 0,
    playing = false,
    slow = false,
    audio = null;
  const L = () => LABELS[lang];

  host.classList.add("cf-card");
  host.dataset.band = band.id;
  host.textContent = "";
  const cap = h("p", { class: "cf-caption", "aria-live": "polite" });
  const svg = el("svg", { viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, role: "img", class: "cf-stage" });
  const title = el("title", {}, svg);
  const defs = el("defs", {}, svg);
  el(
    "path",
    { d: "M0,0 L10,5 L0,10 z", fill: FILL.red },
    el(
      "marker",
      {
        id: `cf-head-${scene.id}`,
        markerWidth: 10,
        markerHeight: 10,
        refX: 8,
        refY: 5,
        orient: "auto",
      },
      defs,
    ),
  );
  el("rect", { width: VIEW.w, height: VIEW.h, fill: band.wall }, svg);
  const layer = el("g", {}, svg);
  const tag = h("span", { class: "cf-tag", hidden: "" });
  const btnPlay = h("button", { type: "button", class: "cf-btn cf-primary" });
  const btnNext = h("button", { type: "button", class: "cf-btn", hidden: "" });
  const btnSlow = h("button", { type: "button", class: "cf-btn", "aria-pressed": "false" });
  const stepsList = h("ol", { class: "cf-steps" });
  const all = h("details", { class: "cf-all" }, [h("summary"), stepsList]);
  const help = h("p", { class: "cf-help" });
  const head = h("div", { class: "cf-head" }, [h("span", { class: "cf-fig", text: "FIG." }), tag]);
  host.append(
    head,
    svg,
    cap,
    h("div", { class: "cf-bar" }, [btnPlay, btnNext, btnSlow]),
    all,
    help,
  );

  const say = (i) => scene.steps[i].say[lang];
  const label = () => {
    btnPlay.textContent = step < 0 ? L().watch : L().replay;
    btnNext.textContent = L().next;
    btnSlow.textContent = L().slow;
    all.firstChild.textContent = L().read;
    help.textContent = `${L().help}: ${scene.help[lang]}`;
    head.firstChild.textContent = L().cap;
    title.textContent = scene.steps.map((_, i) => say(i)).join(" ");
    stepsList.replaceChildren(...scene.steps.map((_, i) => h("li", { text: say(i) })));
  };
  const clear = () => {
    layer.replaceChildren();
    step = -1;
    predicted = false;
    cap.textContent = "";
    tag.hidden = true;
  };

  function reveal(i, animate) {
    step = i;
    const st = scene.steps[i];
    cap.textContent = say(i);
    tag.hidden = !st.tag;
    if (st.tag) tag.textContent = st.tag[lang];
    st.items?.forEach((it, n) => {
      const g = drawItem(layer, it, lang, band, animate);
      g.querySelectorAll("line").forEach((ln) =>
        ln.setAttribute("marker-end", `url(#cf-head-${scene.id})`),
      );
      if (animate) {
        g.animate(
          [
            { transform: "scale(1.12)", opacity: 0 },
            { transform: "scale(0.98)", opacity: 1, offset: 0.6 },
            { transform: "scale(1)", opacity: 1 },
          ],
          {
            duration: 380 * band.pace,
            delay: n * 90,
            fill: "backwards",
            easing: "cubic-bezier(.2,.7,.1,1)",
          },
        );
        g.querySelectorAll(".cf-draw").forEach((p) =>
          p.animate([{ strokeDashoffset: 1400 }, { strokeDashoffset: 0 }], {
            duration: 900,
            delay: n * 90,
            fill: "forwards",
          }),
        );
      }
    });
  }

  // Before Watch is pressed the stage shows the opening picture, so the card is never an empty wall.
  const poster = () => {
    reveal(0, false);
    step = -1;
  };

  function stop() {
    clearTimeout(timer);
    playing = false;
    audio?.pause();
  }
  function pacing(i) {
    return Math.max(2200, say(i).length * 62) * (slow ? 1.5 : 1);
  }
  // Narration drives the pace when a clip exists; the timer is the fallback (no clip, blocked, or no audio).
  function speak(i, done) {
    let fired = false;
    const once = () => (fired ? 0 : ((fired = true), done()));
    if (!opts.audioBase) return false;
    try {
      audio = new Audio(`${opts.audioBase}/${scene.id}.${lang}.${i}.mp3`);
      audio.playbackRate = slow ? 0.8 : 1;
      audio.onended = once;
      setTimeout(once, Math.max(15000, pacing(i) * 3)); // a stalled clip never holds the sequence
      audio.onerror = () => setTimeout(once, pacing(i));
      audio.play().catch(() => setTimeout(once, pacing(i)));
      return true;
    } catch {
      return false;
    }
  }
  function advance() {
    if (!playing) return;
    const next = step + 1;
    if (next >= scene.steps.length) return stop();
    if (opts.predict && !predicted && next === scene.steps.length - 1) {
      predicted = true;
      playing = false;
      cap.textContent = L().predict;
      btnNext.textContent = L().show;
      btnNext.hidden = false;
      return;
    }
    reveal(next, true);
    const gap = () => {
      clearTimeout(timer);
      timer = setTimeout(advance, 700 * (slow ? 1.5 : 1));
    };
    if (!speak(next, gap)) timer = setTimeout(advance, pacing(next));
  }
  function play() {
    stop();
    clear();
    label();
    if (reduced()) {
      btnNext.hidden = false;
      btnNext.textContent = L().next;
      step = -1;
      return nextStep();
    }
    playing = true;
    btnNext.hidden = true;
    advance();
  }
  function nextStep() {
    const n = step + 1;
    if (n >= scene.steps.length) {
      btnNext.hidden = true;
      return;
    }
    reveal(n, !reduced());
    if (!reduced()) speak(n, () => {});
    if (n === scene.steps.length - 1) btnNext.hidden = true;
  }
  btnPlay.addEventListener("click", play);
  btnNext.addEventListener("click", () => {
    if (reduced()) nextStep();
    else {
      btnNext.hidden = true;
      playing = true;
      advance();
    }
  });
  btnSlow.addEventListener("click", () => {
    slow = !slow;
    btnSlow.setAttribute("aria-pressed", String(slow));
  });

  const watchLang = new MutationObserver(() => {
    const nl = document.documentElement.lang === "es" ? "es" : "en";
    if (nl === lang) return;
    lang = nl;
    const at = step;
    stop();
    clear();
    label();
    if (at < 0) poster();
    for (let i = 0; i <= at; i++) reveal(i, false);
  });
  watchLang.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  label();
  poster();
  // The finished picture is the static alternative: the transcript above already states every step.
  return {
    play,
    stop,
    destroy() {
      stop();
      watchLang.disconnect();
      host.textContent = "";
    },
    get step() {
      return step;
    },
  };
}

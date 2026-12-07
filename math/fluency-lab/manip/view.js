// One SVG view for every manipulative. It draws a model's scene and turns pointer, touch and keyboard input into
// the model's moves, so each manipulative only describes WHAT is on the mat:
//   drag a piece onto another zone            -> {type:"move", from, to}
//   tap (or Enter on) a zone, then another     -> the same move; the first zone stays picked for repeated moves
//   drag a slider marker, tap a mark, arrows   -> {type:"slide", id, value}
//   tap or Enter on a piece of a strip          -> {type:"toggle", id}
// Nothing here knows any mathematics.

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const NS = "http://www.w3.org/2000/svg";

function tokenShape(it) {
  const tone = `mv-tone-${it.tone}`;
  const r = it.r;
  let body;
  if (it.shape === "square" || it.shape === "cube")
    body = `<rect x="${it.x - r}" y="${it.y - r}" width="${2 * r}" height="${2 * r}" rx="3"/>`;
  else if (it.shape === "rod")
    body = `<rect x="${it.x - 5}" y="${it.y - r}" width="10" height="${2 * r}" rx="2"/><path class="mv-grain" d="${Array.from({ length: 9 }, (_, i) => `M${it.x - 5} ${it.y - r + ((i + 1) * 2 * r) / 10}h10`).join("")}"/>`;
  else if (it.shape === "flat")
    body = `<rect x="${it.x - r}" y="${it.y - r}" width="${2 * r}" height="${2 * r}" rx="2"/><path class="mv-grain" d="${Array.from({ length: 9 }, (_, i) => `M${it.x - r} ${it.y - r + ((i + 1) * r) / 5}h${2 * r}M${it.x - r + ((i + 1) * r) / 5} ${it.y - r}v${2 * r}`).join("")}"/>`;
  else body = `<circle cx="${it.x}" cy="${it.y}" r="${r}"/>`;
  const text = it.text
    ? `<text x="${it.x}" y="${it.y + 4}" class="mv-token-text">${esc(it.text)}</text>`
    : "";
  return `<g class="mv-token ${tone}" data-from="${esc(it.zone)}" aria-hidden="true">${body}${text}</g>`;
}

function item(it, picked) {
  switch (it.kind) {
    case "zone": {
      const shape =
        it.shape === "circle"
          ? `<ellipse cx="${it.x + it.w / 2}" cy="${it.y + it.h / 2}" rx="${it.w / 2}" ry="${it.h / 2}"/>`
          : `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="10"/>`;
      return `<g class="mv-zone${it.style === "frame" ? " mv-zone-frame" : ""}${picked === it.id ? " is-picked" : ""}" role="button" tabindex="0" data-zone="${esc(it.id)}" aria-pressed="${picked === it.id}" aria-label="${esc(it.label)}">${shape}</g>`;
    }
    case "token":
      return tokenShape(it);
    case "cell":
      return `<rect class="mv-cell${it.shade ? " is-shaded" : ""}${it.pattern ? " is-hatched" : ""}" x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" aria-hidden="true"/>`;
    case "text":
      return `<text class="mv-text" x="${it.x}" y="${it.y}" font-size="${it.size}" text-anchor="${it.anchor}" aria-hidden="true">${esc(it.text)}</text>`;
    case "line":
      return `<line class="mv-line${it.dash ? " is-dashed" : ""}${it.heavy ? " is-heavy" : ""}" x1="${it.x1}" y1="${it.y1}" x2="${it.x2}" y2="${it.y2}" aria-hidden="true"/>`;
    case "toggle":
      return `<g class="mv-toggle${it.pressed ? " is-on" : ""}" role="button" tabindex="0" data-toggle="${esc(it.id)}" aria-pressed="${it.pressed}" aria-label="${esc(it.label)}"><rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}"/>${it.pressed ? `<path class="mv-check" d="M${it.x + it.w / 2 - 6} ${it.y + it.h / 2}l5 5 8-10"/>` : ""}</g>`;
    case "slider": {
      const at = it.points.find((pt) => pt.value === it.value) ?? it.points[0];
      const marks = it.points
        .map(
          (pt) =>
            `<circle class="mv-mark" cx="${pt.x}" cy="${pt.y}" r="17" data-slide="${esc(it.id)}" data-value="${pt.value}"/>`,
        )
        .join("");
      const values = it.points.map((pt) => pt.value);
      return `<g aria-hidden="true">${marks}</g><g class="mv-slider" role="slider" tabindex="0" data-slider="${esc(it.id)}" aria-label="${esc(it.label)}" aria-valuemin="${Math.min(...values)}" aria-valuemax="${Math.max(...values)}" aria-valuenow="${it.value}" aria-valuetext="${esc(it.valueText)}"><g class="mv-knob" transform="translate(${at.x} ${at.y})"><circle r="15"/><path d="M-6 -2l6 9 6-9z"/></g></g>`;
    }
    default:
      return "";
  }
}

export function mountView(host, { dispatch, onPick }) {
  let scene = null;
  let picked = null;
  let drag = null;

  const svg = () => host.querySelector("svg");
  const toSvg = (event) => {
    const el = svg();
    const pt = el.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    return pt.matrixTransform(el.getScreenCTM().inverse());
  };
  const zoneAt = ({ x, y }) =>
    scene.items.find(
      (it) => it.kind === "zone" && x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h,
    )?.id ?? null;
  const zoneLabel = (id) =>
    scene.items.find((it) => it.kind === "zone" && it.id === id)?.label ?? id;
  const setPicked = (id) => {
    picked = id;
    onPick?.(id ? zoneLabel(id) : null);
    render(scene);
  };

  // A zone tap: the first picks a source, the next moves one piece there. The source stays picked so a learner
  // can keep moving pieces with one tap each; tapping it again (or Escape) lets go.
  function tapZone(id) {
    if (!picked) return setPicked(id);
    if (picked === id) return setPicked(null);
    dispatch({ type: "move", from: picked, to: id });
  }

  function render(next) {
    scene = next;
    const focusKey = document.activeElement?.closest?.("[data-zone],[data-slider],[data-toggle]");
    const key =
      focusKey && host.contains(focusKey)
        ? ["zone", "slider", "toggle"]
            .map((k) => focusKey.dataset[k] && `[data-${k}="${CSS.escape(focusKey.dataset[k])}"]`)
            .find(Boolean)
        : null;
    if (picked && !scene.items.some((it) => it.kind === "zone" && it.id === picked)) picked = null;
    const order = { zone: 0, cell: 1, line: 2, text: 3, toggle: 4, token: 5, slider: 6 };
    const items = [...scene.items].sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9));
    host.innerHTML = `<svg xmlns="${NS}" viewBox="0 0 ${scene.w} ${scene.h}" class="mv-svg" focusable="false"><defs><pattern id="mv-stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="mv-stripe-bg"/><rect width="3" height="6" class="mv-stripe-fg"/></pattern></defs>${items.map((it) => item(it, picked)).join("")}</svg>`;
    if (key) host.querySelector(key)?.focus({ preventScroll: true });
  }

  function slideBy(el, delta, jump) {
    const it = scene.items.find((x) => x.kind === "slider" && x.id === el.dataset.slider);
    const values = it.points.map((pt) => pt.value);
    let i = values.indexOf(it.value);
    i =
      jump === "start"
        ? 0
        : jump === "end"
          ? values.length - 1
          : Math.max(0, Math.min(values.length - 1, i + delta));
    if (values[i] !== it.value) dispatch({ type: "slide", id: it.id, value: values[i] });
  }

  host.addEventListener("keydown", (event) => {
    const zoneEl = event.target.closest("[data-zone]");
    const toggleEl = event.target.closest("[data-toggle]");
    const sliderEl = event.target.closest("[data-slider]");
    if (event.key === "Escape" && picked) {
      event.preventDefault();
      setPicked(null);
      return;
    }
    if ((zoneEl || toggleEl) && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (zoneEl) tapZone(zoneEl.dataset.zone);
      else dispatch({ type: "toggle", id: toggleEl.dataset.toggle });
      return;
    }
    if (sliderEl) {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (step) slideBy(sliderEl, step);
      else if (event.key === "Home") slideBy(sliderEl, 0, "start");
      else if (event.key === "End") slideBy(sliderEl, 0, "end");
      else return;
      event.preventDefault();
    }
  });

  host.addEventListener("pointerdown", (event) => {
    if (!scene || event.button > 0) return;
    const tokenEl = event.target.closest(".mv-token");
    const knob = event.target.closest(".mv-slider");
    if (!tokenEl && !knob) return;
    event.preventDefault();
    const start = toSvg(event);
    drag = { tokenEl, knob, start, moved: false, id: event.pointerId };
    (tokenEl ?? knob).setPointerCapture?.(event.pointerId);
    (tokenEl ?? knob).classList.add("is-dragging");
  });
  host.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const at = toSvg(event);
    const dx = at.x - drag.start.x;
    const dy = at.y - drag.start.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    const el = drag.tokenEl ?? drag.knob.querySelector(".mv-knob");
    if (drag.tokenEl) el.setAttribute("transform", `translate(${dx} ${dy})`);
    else {
      const it = scene.items.find((x) => x.kind === "slider" && x.id === drag.knob.dataset.slider);
      const near = it.points.reduce((best, pt) =>
        Math.hypot(pt.x - at.x, pt.y - at.y) < Math.hypot(best.x - at.x, best.y - at.y) ? pt : best,
      );
      drag.value = near.value;
      el.setAttribute("transform", `translate(${near.x} ${near.y})`);
    }
  });
  const endDrag = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { tokenEl, knob, moved, value } = drag;
    drag = null;
    if (knob) {
      const id = knob.dataset.slider;
      const it = scene.items.find((x) => x.kind === "slider" && x.id === id);
      if (value !== undefined && value !== it.value) dispatch({ type: "slide", id, value });
      else render(scene);
      return;
    }
    const from = tokenEl.dataset.from;
    const to = moved && event.type === "pointerup" ? zoneAt(toSvg(event)) : null;
    if (to && to !== from) {
      picked = null;
      dispatch({ type: "move", from, to });
    } else if (!moved) tapZone(from);
    else render(scene);
  };
  host.addEventListener("pointerup", endDrag);
  host.addEventListener("pointercancel", endDrag);

  host.addEventListener("click", (event) => {
    const mark = event.target.closest("[data-slide]");
    if (mark)
      return dispatch({ type: "slide", id: mark.dataset.slide, value: Number(mark.dataset.value) });
    const toggleEl = event.target.closest("[data-toggle]");
    if (toggleEl) return dispatch({ type: "toggle", id: toggleEl.dataset.toggle });
    const zoneEl = event.target.closest("[data-zone]");
    // A click that ends a token drag or tap is already handled by pointerup; only bare zone clicks land here.
    if (zoneEl && !event.target.closest(".mv-token") && event.detail !== -1)
      tapZone(zoneEl.dataset.zone);
  });

  return {
    render,
    clearPick: () => {
      picked = null;
    },
  };
}

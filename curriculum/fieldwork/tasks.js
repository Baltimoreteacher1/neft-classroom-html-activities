export const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const btn = (act, text, i = "", cls = "") =>
  `<button data-act="${act}" data-i="${i}" class="${cls}">${esc(text)}</button>`;
export const speech = (t) =>
  `${btn("speak", "Listen")}<details class="transcript"><summary>Read transcript</summary>${esc(t)}</details>`;
export function answer(s, draft) {
  if (["order", "listen"].includes(s.kind))
    return draft
      .split(",")
      .filter(Boolean)
      .map((i) => s.parts.split("|")[+i])
      .join(" ");
  if (["mix", "plot"].includes(s.kind)) return draft || "0 0";
  return draft;
}
export function widget(s, r) {
  const p = s.parts.split("|"),
    d = r.draft,
    k = s.kind;
  let html = `<p><b>${k === "listen" ? "Listen or read. Put the stops in travel order." : esc(s.prompt)}</b></p>`;
  if (k === "listen") html += speech(s.prompt);
  if (k === "order" || k === "listen") {
    html += `<output>${esc(answer(s, d) || "Pick a tile to begin.")}</output>`;
    html +=
      p.map((x, i) => (d.split(",").includes(String(i)) ? "" : btn("tile", x, i))).join("") +
      btn("undo", "Undo");
  } else if (k === "choice") {
    html += p
      .map(
        (x, i) =>
          `<button data-act="pick" data-i="${i}" aria-pressed="${d === x}">${esc(x)}</button>`,
      )
      .join("");
  } else if (k === "mix" || k === "plot") {
    const [a, b] = (d || "0 0").split(" ").map(Number);
    html += p
      .map(
        (x, i) =>
          `<div class="row">${btn("minus", "− " + x, i)}<b>${i ? b : a}</b>${btn("plus", "+ " + x, i)}</div>`,
      )
      .join("");
    html +=
      k === "mix"
        ? `<output>${esc(p[0])} × ${a} · ${esc(p[1])} × ${b} · Total ${a + b}</output>`
        : `<div class="blocks" style="grid-template-columns:repeat(${a || 1},1fr);max-width:${a * 32}px">${"<i></i>".repeat(a * b)}</div><output>${a} m × ${b} m</output>`;
  } else if (k === "point" || k === "graph") {
    const start = k === "graph" ? 0 : -3;
    html +=
      '<p>Choose a square. Read x across and y up. Use arrow keys within the grid.</p><div class="grid" role="group" aria-label="Coordinate grid">';
    for (let y = start + 6; y >= start; y--)
      for (let x = start; x <= start + 6; x++) {
        const v = x + " " + y;
        html += `<button class="${x * y === 0 ? "axis" : ""}" aria-label="x ${x}, y ${y}" data-act="point" data-i="${v}" aria-pressed="${d === v}" tabindex="${v === (d || "0 0") ? 0 : -1}">${d === v ? "●" : y === 0 ? x : x === 0 ? y : "·"}</button>`;
      }
    html +=
      "</div><output>" +
      esc(d ? "(" + d.replace(" ", ", ") + ")" : "No point selected") +
      "</output>";
  } else if (k === "write") {
    html +=
      "<label>" +
      esc(p[0]) +
      '<textarea id="draft" maxlength="500">' +
      esc(d) +
      "</textarea></label><p>Check the key words and their order here. Ask a reader to check your meaning.</p>";
  } else {
    html += `<label>${k === "balance" ? "Box mass in kg" : esc(p[0])}<input id="draft" type="number" inputmode="numeric" min="0" max="99" value="${esc(d)}"></label>`;
    if (k === "balance")
      html +=
        '<label>Slide to change the mass<input id="mass" type="range" min="0" max="' +
        Math.min(99, +p[1] + 6) +
        '" value="' +
        esc(d || 0) +
        '"></label><output id="scale">' +
        scale(p, d) +
        "</output>";
  }
  return html;
}
export function scale(p, d) {
  const n = Number(d) + Number(p[0]);
  return d === ""
    ? "Set a mass to test the scale."
    : `${n} kg on the left · ${p[1]} kg on the right · ${n === +p[1] ? "Level" : n > +p[1] ? "Left side down" : "Right side down"}`;
}

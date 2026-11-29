// Grades 3 to 5 investigation models: an array of rows, a fraction bar that is repartitioned, and common-unit fraction bars.
import { add, frac, fracText, toNumber } from "./engine.js";
import { lcm } from "../family/fm2/rational.js";
import { C, action, box, noun, partName, pick, refuse, text } from "./model-kit.js";

// Grade 3 · rows × columns: a row is a whole group of `cols`; a lone object adds exactly one. --------------------------
export const array = {
  kind: "array",
  init: ({ rows, cols }) => ({ rows, cols, extra: 0 }),
  actions: () => [
    action("row+", "Add a row", "Añadir una fila"),
    action("row-", "Take a row away", "Quitar una fila"),
    action("one+", "Add 1 object", "Añadir 1 objeto"),
    action("one-", "Take 1 object away", "Quitar 1 objeto"),
  ],
  act(s, id) {
    if (id === "row+")
      return s.rows >= 5
        ? refuse("This array holds at most 5 rows.", "Esta matriz tiene como máximo 5 filas.")
        : { state: { ...s, rows: s.rows + 1 } };
    if (id === "row-")
      return s.rows <= 0
        ? refuse("There are no rows to take away.", "No hay filas que quitar.")
        : { state: { ...s, rows: s.rows - 1 } };
    if (id === "one+")
      return s.extra >= s.cols - 1
        ? refuse(
            `One more loose object would make a full row of ${s.cols}. Use Add a row.`,
            `Un objeto suelto más completaría una fila de ${s.cols}. Usa Añadir una fila.`,
          )
        : { state: { ...s, extra: s.extra + 1 } };
    if (id === "one-")
      return s.extra <= 0
        ? refuse(
            "There is no loose object to take away.",
            "No hay ningún objeto suelto que quitar.",
          )
        : { state: { ...s, extra: s.extra - 1 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang, setting }) {
    const dot = 22;
    let body = "";
    for (let r = 0; r < s.rows; r += 1)
      for (let c = 0; c < s.cols; c += 1)
        body += `<circle cx="${20 + c * dot * 1.5}" cy="${20 + r * dot * 1.3}" r="${dot / 2 - 1}" fill="${C.b}"/>`;
    for (let e = 0; e < s.extra; e += 1)
      body += `<circle cx="${20 + e * dot * 1.5}" cy="${20 + s.rows * dot * 1.3}" r="${dot / 2 - 1}" fill="#fff" stroke="${C.a}" stroke-width="3"/>`;
    const product = s.rows * s.cols;
    const total = product + s.extra;
    body +=
      text(270, 60, `${s.rows} × ${s.cols}`, { size: 20 }) +
      text(270, 90, `= ${product}`, { size: 20, fill: C.c });
    const things = noun(setting, total, lang);
    const line = pick(
      lang,
      `${s.rows} ${s.rows === 1 ? "row" : "rows"} of ${s.cols} = ${product} ${noun(setting, product, lang)} (${s.rows} × ${s.cols}). Adding a row adds ${s.cols}. Adding one object adds 1.${s.extra ? ` With ${s.extra} loose, the total is ${total} ${things}, but ${s.extra} loose ${s.extra === 1 ? "object is" : "objects are"} not a full row.` : ""}`,
      `${s.rows} ${s.rows === 1 ? "fila" : "filas"} de ${s.cols} = ${product} ${noun(setting, product, lang)} (${s.rows} × ${s.cols}). Añadir una fila suma ${s.cols}. Añadir un objeto suma 1.${s.extra ? ` Con ${s.extra} sueltos, el total es ${total} ${things}, pero ${s.extra} ${s.extra === 1 ? "objeto suelto no es" : "objetos sueltos no son"} una fila completa.` : ""}`,
    );
    return {
      svg: box(340, 160, body),
      text: line,
      facts: { rows: s.rows, cols: s.cols, product, extra: s.extra, total, nextRow: (s.rows + 1) * s.cols },
    };
  },
};

// Grade 4 · same whole, more and smaller equal parts: the shaded amount does not change. -------------------------------
export const fracbar = {
  kind: "fracbar",
  init: ({ num, den }) => ({ num, den, split: 1 }),
  actions: () => [
    action(
      "split",
      "Cut every part into more equal parts",
      "Cortar cada parte en más partes iguales",
    ),
    action("merge", "Put the parts back together", "Volver a juntar las partes"),
  ],
  act(s, id, params) {
    const max = params.maxSplit ?? 3;
    if (id === "split")
      return s.split >= max
        ? refuse(
            `Cutting more would make pieces too small to see. The most this model shows is ${s.den * max} parts.`,
            `Cortar más haría piezas demasiado pequeñas. Este modelo muestra como máximo ${s.den * max} partes.`,
          )
        : { state: { ...s, split: s.split + 1 } };
    if (id === "merge")
      return s.split <= 1
        ? refuse(
            "The whole is already in its first parts.",
            "El entero ya está en sus partes iniciales.",
          )
        : { state: { ...s, split: s.split - 1 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang }) {
    const parts = s.den * s.split;
    const shaded = s.num * s.split;
    const W = 300;
    let body = `<rect x="20" y="20" width="${W}" height="60" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`;
    for (let i = 0; i < parts; i += 1) {
      const x = 20 + (W * i) / parts;
      if (i < shaded)
        body += `<rect x="${x}" y="20" width="${W / parts}" height="60" fill="#eaf0fd"/>`;
      body += `<line x1="${x}" y1="20" x2="${x}" y2="80" stroke="${i % s.split === 0 ? C.ink : C.line}" stroke-width="${i % s.split === 0 ? 3 : 1.5}"/>`;
    }
    body += `<rect x="20" y="20" width="${W}" height="60" fill="none" stroke="${C.ink}" stroke-width="3"/>`;
    body += text(170, 112, `${shaded}/${parts} = ${s.num}/${s.den}`, { size: 20, fill: C.b });
    const line = pick(
      lang,
      `The same whole is cut into ${parts} equal parts. ${shaded} of the ${parts} ${parts === 1 ? "part is" : "parts are"} shaded, so ${shaded}/${parts} names the same amount as ${s.num}/${s.den}.`,
      `El mismo entero está cortado en ${parts} partes iguales. ${shaded} de las ${parts} partes están sombreadas, así que ${shaded}/${parts} nombra la misma cantidad que ${s.num}/${s.den}.`,
    );
    return {
      svg: box(340, 130, body),
      text: line,
      facts: { parts, shaded, same: shaded * s.den === s.num * parts, factor: s.split },
    };
  },
};

// Grade 5 · adding fractions: pieces must be the same size (a common unit) before they can be counted together. ---------
export const fracadd = {
  kind: "fracadd",
  init: ({ a, b }) => ({ a, b, stage: 0, naive: false }),
  actions: (s) => [
    action(
      "common",
      "Cut both into the same size pieces",
      "Cortar ambos en piezas del mismo tamaño",
    ),
    action("combine", "Slide the pieces together", "Juntar las piezas"),
    s.naive
      ? action(
          "naive",
          "Hide the tops-and-bottoms test",
          "Ocultar la prueba de sumar arriba y abajo",
        )
      : action(
          "naive",
          "Test: add the tops and add the bottoms",
          "Probar: sumar los de arriba y los de abajo",
        ),
    action("undo", "Undo", "Deshacer"),
  ],
  act(s, id) {
    if (id === "common")
      return s.stage >= 1
        ? refuse("The pieces are already the same size.", "Las piezas ya son del mismo tamaño.")
        : { state: { ...s, stage: 1 } };
    if (id === "combine") {
      if (s.stage < 1)
        return refuse(
          "The two amounts are cut into different size pieces. Cut both into the same size first.",
          "Las dos cantidades están en piezas de distinto tamaño. Primero córtalas en piezas del mismo tamaño.",
        );
      return s.stage >= 2
        ? refuse("The pieces are already together.", "Las piezas ya están juntas.")
        : { state: { ...s, stage: 2 } };
    }
    if (id === "naive") return { state: { ...s, naive: !s.naive } };
    if (id === "undo")
      return s.stage <= 0
        ? refuse("There is nothing to undo.", "No hay nada que deshacer.")
        : { state: { ...s, stage: s.stage - 1 } };
    return refuse(
      "That move is not part of this model.",
      "Ese movimiento no es parte de este modelo.",
    );
  },
  view(s, { lang }) {
    const A = frac(s.a[0], s.a[1]);
    const B = frac(s.b[0], s.b[1]);
    const unit = lcm(A.d, B.d);
    const au = (A.n * unit) / A.d;
    const bu = (B.n * unit) / B.d;
    const sum = add(A, B);
    const naive = frac(A.n + B.n, A.d + B.d);
    const W = 300;
    const bar = (y, parts, from, count, fill, stroke) => {
      let g = `<rect x="20" y="${y}" width="${W}" height="34" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`;
      for (let i = 0; i < parts; i += 1) {
        const x = 20 + (W * i) / parts;
        if (i >= from && i < from + count)
          g += `<rect x="${x}" y="${y}" width="${W / parts}" height="34" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
        else g += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 34}" stroke="${C.line}"/>`;
      }
      return g;
    };
    const parts = s.stage >= 1 ? unit : null;
    let body = "";
    body +=
      bar(14, parts ?? A.d, 0, parts ? au : A.n, "#eaf0fd", C.b) +
      text(330, 38, parts ? `${au}/${unit}` : fracText(A), { size: 14, anchor: "end", fill: C.b });
    body +=
      bar(58, parts ?? B.d, 0, parts ? bu : B.n, "#fdf0ea", C.a) +
      text(330, 82, parts ? `${bu}/${unit}` : fracText(B), { size: 14, anchor: "end", fill: C.a });
    if (s.stage >= 2)
      body +=
        bar(102, unit, 0, au + bu, "#e6f4f1", C.c) +
        text(330, 126, fracText(sum), { size: 14, anchor: "end", fill: C.c });
    if (s.naive)
      body += text(170, 160, `${A.n}+${B.n} / ${A.d}+${B.d} = ${fracText(naive)} ?`, {
        size: 15,
        fill: C.a,
      });
    const stageText =
      s.stage === 0
        ? pick(
            lang,
            `${fracText(A)} and ${fracText(B)} of the same whole are cut into different size pieces (${partName(A.d, "en")} and ${partName(B.d, "en")}), so they cannot be counted together yet.`,
            `${fracText(A)} y ${fracText(B)} del mismo entero están en piezas de distinto tamaño (${partName(A.d, "es")} y ${partName(B.d, "es")}), así que todavía no se pueden contar juntas.`,
          )
        : s.stage === 1
          ? pick(
              lang,
              `Both are now cut into ${partName(unit, "en")}: ${fracText(A)} = ${au}/${unit} and ${fracText(B)} = ${bu}/${unit}. The pieces match, so they can be counted together.`,
              `Ambos están ahora en ${partName(unit, "es")}: ${fracText(A)} = ${au}/${unit} y ${fracText(B)} = ${bu}/${unit}. Las piezas coinciden, así que se pueden contar juntas.`,
            )
          : pick(
              lang,
              `${au}/${unit} + ${bu}/${unit} = ${au + bu}/${unit}${sum.d !== unit ? ` = ${fracText(sum)}` : ""}. The pieces keep their size. Only the number of pieces adds.`,
              `${au}/${unit} + ${bu}/${unit} = ${au + bu}/${unit}${sum.d !== unit ? ` = ${fracText(sum)}` : ""}. Las piezas conservan su tamaño. Solo se suma el número de piezas.`,
            );
    const big = toNumber(A) >= toNumber(B) ? A : B;
    const naiveText = s.naive
      ? pick(
          lang,
          ` Adding tops and bottoms gives ${fracText(naive)}. That is less than ${fracText(big)}, but a sum of ${fracText(A)} and ${fracText(B)} must be at least as big as ${fracText(big)}. So that method is wrong.`,
          ` Sumar arriba y abajo da ${fracText(naive)}. Eso es menos que ${fracText(big)}, pero una suma de ${fracText(A)} y ${fracText(B)} debe ser al menos tan grande como ${fracText(big)}. Por eso ese método es incorrecto.`,
        )
      : "";
    return {
      svg: box(340, 170, body),
      text: stageText + naiveText,
      facts: { unit, au, bu, sum: fracText(sum), naive: fracText(naive), stage: s.stage },
    };
  },
};

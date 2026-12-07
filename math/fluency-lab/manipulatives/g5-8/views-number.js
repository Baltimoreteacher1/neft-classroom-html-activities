// SVG views for the number and proportion models. Each view only draws model state; the words a drawing shows
// are also in the model's explain() text, which mountManipulative() prints beside it.
import { L, R, fmt, fmtDec, q, say } from "./model-kit.js";
import { decimalPlaceValue, doubleNumberLine, ratioTable } from "./models-number.js";
import { esc, track } from "./svg-kit.js";

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
const txt = (x, y, s, cls = "mv-label", anchor = "middle") =>
  `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${esc(s)}</text>`;

export const decimalPlaceValueView = {
  render(p, s, lang) {
    const cols = decimalPlaceValue.places;
    const short = ["100", "10", "1", "0.1", "0.01", "0.001"];
    let body = "";
    const handles = [];
    cols.forEach((pl, i) => {
      const x = 10 + i * 58;
      const n = s[pl.key];
      body += `<rect class="mv-col${i === 2 ? " mv-col-ones" : ""}" x="${x}" y="22" width="52" height="200" data-tap='{"${pl.key}":${(n + 1) % 10}}'/>`;
      for (let k = 0; k < n; k += 1)
        body += `<rect class="mv-block mv-q${(i % 3) + 1}" x="${x + 8}" y="${200 - k * 19}" width="36" height="16" rx="3" pointer-events="none"/>`;
      body += txt(x + 26, 240, short[i], "mv-tick");
      body += txt(x + 26, 16, String(n), "mv-label mv-strong");
      handles.push({
        x: x + 26,
        y: 214 - n * 19,
        keyY: pl.key,
        label: L(`${pl.en} blocks`, `bloques de ${pl.es}`),
        map: (X, Y) => ({ [pl.key]: clampN((214 - Y) / 19, 0, 9) }),
      });
    });
    body += `<circle class="mv-decimal-point" cx="${10 + 3 * 58 - 3}" cy="236" r="4"/>`;
    body += txt(
      180,
      258,
      say(
        L(
          `Value: ${fmtDec(decimalPlaceValue.builtValue(s))}`,
          `Valor: ${fmtDec(decimalPlaceValue.builtValue(s))}`,
        ),
        lang,
      ),
      "mv-label mv-strong",
    );
    return { viewBox: "0 0 360 266", body, handles };
  },
};

export const fractionOpsView = {
  render(p, s, lang) {
    if (p.op === "×") {
      const x0 = 50;
      const y0 = 20;
      const S = 240;
      const cw = S / s.cols;
      const rh = S / s.rows;
      let body = `<rect class="mv-frame" x="${x0}" y="${y0}" width="${S}" height="${S}"/>`;
      for (let c = 0; c < s.cols; c += 1)
        for (let r = 0; r < s.rows; r += 1) {
          const inC = c < s.colsShaded;
          const inR = r < s.rowsShaded;
          const cls = inC && inR ? "mv-both" : inC ? "mv-q1-soft" : inR ? "mv-q2-soft" : "mv-empty";
          body += `<rect class="mv-cell ${cls}" x="${x0 + c * cw}" y="${y0 + r * rh}" width="${cw}" height="${rh}" data-tap='{"colsShaded":${c + 1},"rowsShaded":${r + 1}}'/>`;
          if (inR)
            body += `<rect x="${x0 + c * cw}" y="${y0 + r * rh}" width="${cw}" height="${rh}" fill="url(#mv-hatch)" pointer-events="none"/>`;
        }
      body += txt(
        x0 + S / 2,
        y0 + S + 22,
        say(
          L(
            `${s.colsShaded}/${s.cols} of the columns`,
            `${s.colsShaded}/${s.cols} de las columnas`,
          ),
          lang,
        ),
      );
      body += `<text class="mv-label" x="${x0 - 10}" y="${y0 + S / 2}" text-anchor="middle" transform="rotate(-90 ${x0 - 10} ${y0 + S / 2})">${esc(say(L(`${s.rowsShaded}/${s.rows} of the rows`, `${s.rowsShaded}/${s.rows} de las filas`), lang))}</text>`;
      const handles = [
        {
          x: x0 + s.colsShaded * cw,
          y: y0 + S + 6,
          keyX: "colsShaded",
          label: L("Shaded columns edge", "Borde de columnas sombreadas"),
          map: (X) => ({ colsShaded: clampN((X - x0) / cw, 0, s.cols) }),
        },
        {
          x: x0 + S + 6,
          y: y0 + s.rowsShaded * rh,
          keyY: "rowsShaded",
          invertY: true,
          label: L("Shaded rows edge", "Borde de filas sombreadas"),
          map: (X, Y) => ({ rowsShaded: clampN((Y - y0) / rh, 0, s.rows) }),
        },
      ];
      return { viewBox: "0 0 320 290", body, handles };
    }
    const whole = q(p.a, p.b);
    const wholes = Math.max(1, Math.ceil(R.toNumber(whole)));
    const x0 = 20;
    const W = 300 / wholes;
    const pw = W / s.cut;
    let body = "";
    for (let w = 0; w < wholes; w += 1) {
      for (let k = 0; k < s.cut; k += 1) {
        const start = R.add(q(w), q(k, s.cut));
        const shaded = R.cmp(start, whole) < 0;
        body += `<rect class="mv-cell ${shaded ? "mv-q3-soft" : "mv-empty"}" x="${x0 + w * W + k * pw}" y="70" width="${pw}" height="44" data-tap='{"group":${k + 1}}'/>`;
      }
      body += `<rect class="mv-frame" x="${x0 + w * W}" y="70" width="${W}" height="44"/>`;
      body += txt(
        x0 + w * W + W / 2,
        134,
        say(L(`whole ${w + 1}`, `entero ${w + 1}`), lang),
        "mv-tick",
      );
    }
    const end = x0 + R.toNumber(whole) * W;
    body += `<line class="mv-mark" x1="${end}" y1="60" x2="${end}" y2="124"/>`;
    const totalPieces = R.toNumber(whole) * s.cut;
    for (let g = 0; (g + 1) * s.group <= totalPieces + 1e-9 && g < 40; g += 1) {
      const gx = x0 + g * s.group * pw;
      body += `<path class="mv-bracket${g % 2 ? " alt" : ""}" d="M${gx + 2} 60 v-10 h${s.group * pw - 4} v10"/>`;
      if (s.group * pw > 14) body += txt(gx + (s.group * pw) / 2, 44, String(g + 1), "mv-tick");
    }
    body += txt(
      170,
      166,
      say(
        L(
          `Groups of ${s.group} piece${s.group === 1 ? "" : "s"}`,
          `Grupos de ${s.group} parte${s.group === 1 ? "" : "s"}`,
        ),
        lang,
      ),
    );
    const handles = [
      {
        x: x0 + s.group * pw,
        y: 92,
        keyX: "group",
        label: L("End of one group", "Final de un grupo"),
        map: (X) => ({ group: clampN((X - x0) / pw, 1, 12) }),
      },
    ];
    return { viewBox: "0 0 340 180", body, handles };
  },
};

export const ratioTableView = {
  render(p, s, lang) {
    const c = ratioTable.contexts[p.ctx];
    const cols = [
      [p.a, p.b],
      [p.a * s.scale, p.b * s.scale],
      [p.a * p.k, "?"],
    ];
    let body = "";
    const heads = [L("Start", "Inicio"), L(`× ${s.scale}`, `× ${s.scale}`), L("Goal", "Meta")];
    cols.forEach((col, i) => {
      const x = 120 + i * 72;
      body += txt(x + 32, 18, say(heads[i], lang), "mv-tick");
      col.forEach((v, r) => {
        const match = i === 1 && col[0] === p.a * p.k;
        body += `<rect class="mv-cell ${i === 1 ? (match ? "mv-both" : "mv-q2-soft") : "mv-empty"}" x="${x}" y="${26 + r * 44}" width="64" height="40"/>`;
        body += txt(x + 32, 52 + r * 44, String(v), "mv-label mv-strong");
      });
    });
    body += txt(110, 52, say(c.a, lang), "mv-label", "end");
    body += txt(110, 96, say(c.b, lang), "mv-label", "end");
    const t = track({
      x0: 30,
      x1: 330,
      y: 150,
      min: 1,
      max: 12,
      value: s.scale,
      key: "scale",
      label: L("Scale factor", "Factor de escala"),
    });
    return { viewBox: "0 0 360 184", body: body + t.body, handles: [t.handle] };
  },
};

export const doubleNumberLineView = {
  render(p, s, lang) {
    const maxItems = 12;
    const X = (v) => 30 + (v / maxItems) * 300;
    let body = `<line class="mv-axis-line" x1="30" y1="60" x2="330" y2="60"/><line class="mv-axis-line" x1="30" y1="130" x2="330" y2="130"/>`;
    body += txt(30, 22, say(L("notebooks", "cuadernos"), lang), "mv-tick", "start");
    body += txt(30, 166, say(L("cost ($)", "costo ($)"), lang), "mv-tick", "start");
    for (const m of doubleNumberLine.marks(p, s)) {
      const x = X(R.toNumber(m.items));
      if (x > 331) break;
      body += `<line class="mv-mark" x1="${x}" y1="52" x2="${x}" y2="138"/>`;
      body += txt(x, 46, fmt(m.items), "mv-tick");
      body += txt(x, 152, fmtDec(m.cost), "mv-tick");
    }
    body += `<g class="mv-goal"><line class="mv-goal-line" x1="${X(p.c)}" y1="40" x2="${X(p.c)}" y2="150"/>${txt(X(p.c), 34, `${p.c}?`, "mv-label mv-strong")}</g>`;
    for (let i = 1; i <= maxItems; i += 1)
      body += `<rect class="mv-tap-hit" x="${X(i) - 10}" y="62" width="20" height="60" data-tap='{"count":${i}}'/>`;
    const handles = [
      {
        x: X(s.count),
        y: 96,
        keyX: "count",
        label: L("Items shown", "Artículos mostrados"),
        map: (px) => ({ count: clampN(((px - 30) / 300) * maxItems, 1, 12) }),
      },
    ];
    return { viewBox: "0 0 360 176", body, handles };
  },
};

export const tapeDiagramView = {
  render(p, s, lang) {
    const u = 44;
    let body = "";
    const row = (y, n, key, cls, name) => {
      body += txt(64, y + 25, say(name, lang), "mv-label", "end");
      for (let i = 0; i < 6; i += 1) {
        const on = i < n;
        body += `<rect class="mv-cell ${on ? cls : "mv-ghost"}" x="${72 + i * u}" y="${y}" width="${u}" height="38" data-tap='{"${key}":${i + 1}}'/>`;
        if (on) body += txt(72 + i * u + u / 2, y + 25, String(s.unit), "mv-label mv-strong");
      }
      return {
        x: 72 + n * u,
        y: y + 19,
        keyX: key,
        label: L(`End of the ${name.en} tape`, `Final de la cinta ${name.es}`),
        map: (X) => ({ [key]: clampN((X - 72) / u, 1, 6) }),
      };
    };
    const h1 = row(20, s.aUnits, "aUnits", "mv-q1-soft", L("red", "roja"));
    const h2 = row(74, s.bUnits, "bUnits", "mv-q2-soft", L("blue", "azul"));
    body += `<rect x="72" y="74" width="${s.bUnits * u}" height="38" fill="url(#mv-hatch)" pointer-events="none"/>`;
    const tot = (s.aUnits + s.bUnits) * s.unit;
    body += txt(
      200,
      140,
      say(
        L(
          `Model total: ${tot}   ·   Total in the problem: ${p.total}`,
          `Total del modelo: ${tot}   ·   Total del problema: ${p.total}`,
        ),
        lang,
      ),
      "mv-label mv-strong",
    );
    return { viewBox: "0 0 350 156", body, handles: [h1, h2] };
  },
};

export const percentGridView = {
  render(p, s, lang) {
    const c = 24;
    let body = "";
    for (let i = 0; i < 100; i += 1) {
      const x = 12 + (i % 10) * c;
      const y = 12 + Math.floor(i / 10) * c;
      const on = i < s.shaded;
      body += `<rect class="mv-cell ${on ? "mv-q3-soft" : "mv-empty"}" x="${x}" y="${y}" width="${c}" height="${c}" data-tap='{"shaded":${i + 1 === s.shaded ? i : i + 1}}'/>`;
      if (on)
        body += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="url(#mv-dots)" pointer-events="none"/>`;
    }
    const last = Math.max(0, s.shaded - 1);
    const hx = 12 + (last % 10) * c + c / 2;
    const hy = 12 + Math.floor(last / 10) * c + c / 2;
    body += txt(
      132,
      270,
      say(L(`${s.shaded}% shaded`, `${s.shaded}% sombreado`), lang),
      "mv-label mv-strong",
    );
    const handles = [
      {
        x: s.shaded ? hx : 12,
        y: s.shaded ? hy : 12,
        keyX: "shaded",
        keyY: "shaded",
        invertY: true,
        label: L("Shaded squares", "Cuadros sombreados"),
        map: (X, Y) => ({
          shaded: clampN(Math.floor((Y - 12) / c) * 10 + Math.floor((X - 12) / c) + 1, 0, 100),
        }),
      },
    ];
    return { viewBox: "0 0 264 280", body, handles };
  },
};

export const unitRateView = {
  render(p, s, lang) {
    const costA = R.toNumber(R.mul(q(s.items), q(p.ua, 4)));
    const costB = R.toNumber(R.mul(q(s.items), q(p.ub, 4)));
    const max = 24 * 3;
    const W = (v) => (v / max) * 240;
    let body = "";
    [
      ["A", costA, "mv-q1-soft"],
      ["B", costB, "mv-q2-soft"],
    ].forEach(([name, cost, cls], i) => {
      const y = 20 + i * 50;
      body += txt(40, y + 24, say(L(`Store ${name}`, `Tienda ${name}`), lang), "mv-label", "end");
      body += `<rect class="mv-cell ${cls}" x="50" y="${y}" width="${Math.max(2, W(cost))}" height="34"/>`;
      if (i === 1)
        body += `<rect x="50" y="${y}" width="${Math.max(2, W(cost))}" height="34" fill="url(#mv-hatch)"/>`;
      body += txt(
        56 + W(cost),
        y + 23,
        `$${fmtDec(R.mul(q(s.items), q(name === "A" ? p.ua : p.ub, 4)))}`,
        "mv-label mv-strong",
        "start",
      );
    });
    body += txt(
      180,
      128,
      say(
        L(
          `Cost of ${s.items} pen${s.items === 1 ? "" : "s"} at each store`,
          `Costo de ${s.items} bolígrafo${s.items === 1 ? "" : "s"} en cada tienda`,
        ),
        lang,
      ),
      "mv-tick",
    );
    const t = track({
      x0: 30,
      x1: 330,
      y: 156,
      min: 1,
      max: 24,
      value: s.items,
      key: "items",
      label: L("Number of pens", "Número de bolígrafos"),
      labelEvery: 4,
    });
    return {
      viewBox: "0 0 360 190",
      body: body + t.body,
      handles: [t.handle],
    };
  },
};

export const signedNumbersView = {
  render(p, s) {
    const X = (v) => 20 + ((v + 20) / 40) * 320;
    let body = `<line class="mv-axis-line" x1="20" y1="80" x2="340" y2="80"/>`;
    for (let v = -20; v <= 20; v += 1) {
      const major = v % 5 === 0;
      body += `<g class="mv-tap" data-tap='{"pos":${v}}'><rect class="mv-tap-hit" x="${X(v) - 4}" y="60" width="8" height="44"/><line class="mv-track-tick" x1="${X(v)}" y1="${major ? 70 : 75}" x2="${X(v)}" y2="${major ? 90 : 85}"/></g>`;
      if (major) body += txt(X(v), 106, v < 0 ? `−${-v}` : String(v), "mv-tick");
    }
    body += `<rect class="mv-start" x="${X(p.a) - 5}" y="66" width="10" height="28" rx="2"/>`;
    if (s.pos !== p.a) {
      const y = 50;
      body += `<path class="mv-hop" d="M${X(p.a)} 66 Q ${(X(p.a) + X(s.pos)) / 2} ${y - 20} ${X(s.pos)} 66" marker-end=""/>`;
      body += txt(
        (X(p.a) + X(s.pos)) / 2,
        y - 14,
        `${s.pos - p.a > 0 ? "+" : "−"}${Math.abs(s.pos - p.a)}`,
        "mv-label mv-strong",
      );
    }
    const handles = [
      {
        x: X(s.pos),
        y: 80,
        keyX: "pos",
        label: L("Marker", "Marcador"),
        map: (px) => ({ pos: clampN(((px - 20) / 320) * 40 - 20, -20, 20) }),
      },
    ];
    return { viewBox: "0 0 360 120", body, handles };
  },
};

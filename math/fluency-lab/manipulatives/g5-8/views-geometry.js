// SVG views for the geometry models. Tapping a plane moves its handle there; handles drag and take arrow keys.
import { L, say } from "./model-kit.js";
import { areaVolume, transformPoint, transformations } from "./models-geometry.js";
import { esc, grid, plane } from "./svg-kit.js";

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
const txt = (x, y, s, cls = "mv-label", anchor = "middle") =>
  `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${esc(s)}</text>`;
const sgn = (n) => (n < 0 ? `−${-n}` : String(n));
const planeHit = (P, i) =>
  `<rect class="mv-plane-hit" data-plane="${i}" x="${P.pad}" y="${P.pad}" width="${P.w - 2 * P.pad}" height="${P.h - 2 * P.pad}"/>`;

export const coordinatePlaneView = {
  render(p, s) {
    const P = plane({ xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
    let body = grid(P) + planeHit(P, 0);
    if (p.mode === "read") {
      body += `<rect class="mv-target" x="${P.sx(p.x) - 6}" y="${P.sy(p.y) - 6}" width="12" height="12" transform="rotate(45 ${P.sx(p.x)} ${P.sy(p.y)})"/>`;
      body += txt(P.sx(p.x) + 12, P.sy(p.y) - 10, "P", "mv-label mv-strong", "start");
    }
    body += `<line class="mv-guide" x1="${P.sx(s.x)}" y1="${P.sy(0)}" x2="${P.sx(s.x)}" y2="${P.sy(s.y)}"/><line class="mv-guide" x1="${P.sx(0)}" y1="${P.sy(s.y)}" x2="${P.sx(s.x)}" y2="${P.sy(s.y)}"/>`;
    body += txt(
      P.sx(s.x),
      P.sy(s.y) + (s.y >= 0 ? -16 : 26),
      `(${sgn(s.x)}, ${sgn(s.y)})`,
      "mv-label mv-strong",
    );
    const handles = [
      {
        x: P.sx(s.x),
        y: P.sy(s.y),
        keyX: "x",
        keyY: "y",
        label: p.mode === "read" ? L("Probe point", "Punto sonda") : L("Point", "Punto"),
        map: (X, Y) => ({ x: clampN(P.ix(X), -10, 10), y: clampN(P.iy(Y), -10, 10) }),
      },
    ];
    return { viewBox: "0 0 320 320", body, handles };
  },
};

function cube(x, y, u) {
  const d = u * 0.5;
  return `<polygon class="mv-cube-front" points="${x},${y} ${x + u},${y} ${x + u},${y - u} ${x},${y - u}"/><polygon class="mv-cube-top" points="${x},${y - u} ${x + u},${y - u} ${x + u + d},${y - u - d} ${x + d},${y - u - d}"/><polygon class="mv-cube-side" points="${x + u},${y} ${x + u + d},${y - d} ${x + u + d},${y - u - d} ${x + u},${y - u}"/>`;
}

export const areaVolumeView = {
  render(p, s, lang) {
    if (p.mode === "prism") {
      const u = 20;
      const x0 = 30;
      const y0 = 250;
      let body = "";
      for (let j = s.rows - 1; j >= 0; j -= 1)
        for (let k = 0; k < s.layers; k += 1)
          for (let i = 0; i < s.cols; i += 1)
            body += cube(x0 + i * u + j * u * 0.5, y0 - k * u - j * u * 0.5, u);
      const ox = (i, j, k) => [x0 + i * u + j * u * 0.5, y0 - k * u - j * u * 0.5];
      const [ax, ay] = ox(0, 0, 0);
      const [bx] = ox(p.l, 0, 0);
      const [, cy] = ox(0, 0, p.h);
      body += `<rect class="mv-outline" x="${ax}" y="${cy}" width="${bx - ax}" height="${ay - cy}"/>`;
      body += txt(
        170,
        276,
        say(
          L(
            `Box: ${p.l} long, ${p.w} wide, ${p.h} tall (dashed front)`,
            `Caja: ${p.l} de largo, ${p.w} de ancho, ${p.h} de alto (frente punteado)`,
          ),
          lang,
        ),
        "mv-tick",
      );
      const [hx, hy] = ox(s.cols, 0, Math.max(s.layers, 0));
      const handles = [
        {
          x: hx,
          y: y0 + 10,
          keyX: "cols",
          label: L("Cubes in a row", "Cubos en una fila"),
          map: (X) => ({ cols: clampN((X - x0) / u, 1, 8) }),
        },
        {
          x: x0 - 12,
          y: hy,
          keyY: "layers",
          label: L("Layers", "Capas"),
          map: (X, Y) => ({ layers: clampN((y0 - Y) / u, 0, 8) }),
        },
      ];
      return { viewBox: "0 0 340 290", body, handles };
    }
    const u = Math.min(28, 300 / p.W, 230 / p.H);
    const x0 = 20;
    const y0 = 20;
    const X = (x) => x0 + x * u;
    const Y = (y) => y0 + y * u;
    const shape = `${X(0)},${Y(0)} ${X(p.W - p.cw)},${Y(0)} ${X(p.W - p.cw)},${Y(p.ch)} ${X(p.W)},${Y(p.ch)} ${X(p.W)},${Y(p.H)} ${X(0)},${Y(p.H)}`;
    let body = "";
    for (let x = 0; x <= p.W; x += 1)
      body += `<line class="mv-grid" x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(p.H)}"/>`;
    for (let y = 0; y <= p.H; y += 1)
      body += `<line class="mv-grid" x1="${X(0)}" y1="${Y(y)}" x2="${X(p.W)}" y2="${Y(y)}"/>`;
    body += `<polygon class="mv-shape" points="${shape}" data-tap='{"cut":${(s.cut + 1) % 3}}'/>`;
    areaVolume.pieces(p, s).forEach((pc, i) => {
      body += `<rect class="mv-piece${i ? " alt" : ""}" x="${X(pc.x)}" y="${Y(pc.y)}" width="${pc.w * u}" height="${pc.h * u}" pointer-events="none"/>`;
      body += txt(
        X(pc.x + pc.w / 2),
        Y(pc.y + pc.h / 2) + 5,
        `${pc.w} × ${pc.h}`,
        "mv-label mv-strong",
      );
    });
    body += txt(X(p.W / 2), Y(p.H) + 20, `${p.W}`, "mv-tick");
    body += txt(X(0) - 8, Y(p.H / 2), `${p.H}`, "mv-tick", "end");
    body += txt(
      170,
      Y(p.H) + 40,
      say(L("Tap the shape to change the cut.", "Toca la figura para cambiar el corte."), lang),
      "mv-tick",
    );
    return { viewBox: `0 0 340 ${Math.ceil(Y(p.H) + 52)}`, body, handles: [] };
  },
};

const triPath = (P, pts) => pts.map(([x, y]) => `${P.sx(x)},${P.sy(y)}`).join(" ");
export const transformationsView = {
  render(p, s) {
    const P = plane({ xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
    const img = transformations.image(p, s);
    let body = grid(P) + planeHit(P, 0);
    body += `<polygon class="mv-pre" points="${triPath(P, p.tri)}"/>`;
    p.tri.forEach(([x, y], i) => {
      body += txt(P.sx(x) - 8, P.sy(y) + 14, "ABC"[i], "mv-tick");
    });
    body += `<polygon class="mv-image" points="${triPath(P, img)}"/><polygon points="${triPath(P, img)}" fill="url(#mv-hatch)" pointer-events="none"/>`;
    img.forEach(([x, y], i) => {
      body += txt(P.sx(x) + 10, P.sy(y) - 8, `${"ABC"[i]}′`, "mv-label mv-strong", "start");
    });
    const base = transformPoint(p.tri[0], { ...s, dx: 0, dy: 0 });
    const handles = [
      {
        x: P.sx(img[0][0]),
        y: P.sy(img[0][1]),
        keyX: "dx",
        keyY: "dy",
        label: L("Image point A′ (slides the image)", "Punto imagen A′ (desliza la imagen)"),
        map: (X, Y) => ({
          dx: clampN(P.ix(X), -10, 10) - base[0],
          dy: clampN(P.iy(Y), -10, 10) - base[1],
        }),
      },
    ];
    return { viewBox: "0 0 320 320", body, handles };
  },
};

export const similarityView = {
  render(p, s, lang) {
    const k = s.halves / 2;
    const goalW = (p.kn / p.kd) * p.s1;
    const u = Math.min(
      16,
      300 / (Math.max(goalW, 4 * p.s1) + p.s1 + 2),
      200 / (4 * Math.max(p.s1, p.s2)),
    );
    const x0 = 14;
    const yb = 230;
    let body = `<rect class="mv-pre" x="${x0}" y="${yb - p.s2 * u}" width="${p.s1 * u}" height="${p.s2 * u}"/>`;
    body += txt(x0 + (p.s1 * u) / 2, yb + 16, `${p.s1}`, "mv-tick");
    const cx = x0 + p.s1 * u + 18;
    body += `<rect class="mv-image" x="${cx}" y="${yb - p.s2 * k * u}" width="${p.s1 * k * u}" height="${p.s2 * k * u}"/>`;
    body += `<line class="mv-goal-line" x1="${cx + goalW * u}" y1="20" x2="${cx + goalW * u}" y2="${yb + 4}"/>`;
    body += txt(
      cx + goalW * u,
      16,
      say(L(`copy width ${goalW}`, `ancho de la copia ${goalW}`), lang),
      "mv-tick",
    );
    const handles = [
      {
        x: cx + p.s1 * k * u,
        y: yb - p.s2 * k * u,
        keyX: "halves",
        label: L("Copy corner (scale factor)", "Esquina de la copia (factor de escala)"),
        map: (X) => ({ halves: clampN((2 * (X - cx)) / (p.s1 * u), 1, 8) }),
      },
    ];
    return { viewBox: "0 0 340 250", body, handles };
  },
};

export const pythagoreanView = {
  render(p, s, lang) {
    const u = Math.min(16, 100 / Math.max(s.a, s.b, 6));
    const ox = 120;
    const oy = 200;
    const A = [ox, oy];
    const Bp = [ox + s.a * u, oy];
    const C = [ox, oy - s.b * u];
    const poly = (pts, cls) =>
      `<polygon class="${cls}" points="${pts.map((v) => v.join(",")).join(" ")}"/>`;
    let body = "";
    body += poly([A, Bp, [Bp[0], oy + s.a * u], [ox, oy + s.a * u]], "mv-sq mv-q1-soft");
    body += poly([A, C, [ox - s.b * u, C[1]], [ox - s.b * u, oy]], "mv-sq mv-q2-soft");
    const vx = Bp[0] - C[0];
    const vy = Bp[1] - C[1];
    body += poly(
      [
        C,
        Bp,
        [Bp[0] + vy, Bp[1] - vx],
        [C[0] + vy, C[1] - vx],
      ],
      "mv-sq mv-q3-soft",
    );
    body += poly([A, Bp, C], "mv-tri");
    body += `<rect class="mv-right-angle" x="${ox}" y="${oy - 10}" width="10" height="10"/>`;
    body += txt(
      ox + (s.a * u) / 2,
      oy + (s.a * u) / 2 + 5,
      String(s.a * s.a),
      "mv-label mv-strong",
    );
    body += txt(
      ox - (s.b * u) / 2,
      oy - (s.b * u) / 2 + 5,
      String(s.b * s.b),
      "mv-label mv-strong",
    );
    body += txt(
      ox + vx / 2 + vy / 2 + 6,
      C[1] + vy / 2 - vx / 2 + 5,
      String(s.a * s.a + s.b * s.b),
      "mv-label mv-strong",
    );
    body += txt(
      170,
      330,
      say(L(`legs ${s.a} and ${s.b}`, `catetos ${s.a} y ${s.b}`), lang),
      "mv-tick",
    );
    const handles = [
      {
        x: Bp[0],
        y: oy,
        keyX: "a",
        label: L("Leg a end", "Final del cateto a"),
        map: (X) => ({ a: clampN((X - ox) / u, 1, 15) }),
      },
      {
        x: ox,
        y: C[1],
        keyY: "b",
        label: L("Leg b end", "Final del cateto b"),
        map: (X, Y) => ({ b: clampN((oy - Y) / u, 1, 15) }),
      },
    ];
    return { viewBox: "0 0 340 340", body, handles };
  },
};

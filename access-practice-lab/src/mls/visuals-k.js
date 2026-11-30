// Math Literacy Studio: the Kindergarten picture kinds, installed into the one renderVisual registry by visuals.js.
// Same contract as visuals.js: pure, deterministic, palette colors only, text >= 12 units, meaning never carried by color alone
// (every token is a different SHAPE as well as a different color, and crossed-out items carry an X).
//
//  pictures   { rows:[{ label?, items:[token..] }], summary:"count"|"order" = "count" }
//             token = "[small-|big-]circle|square|triangle|star|heart[-out]" or "?" (a dashed box with a question mark).
//             1-4 rows, 1-12 items a row. "order" speaks the items left to right (patterns); "count" speaks how many of each.
//  position   { ref:"box"|"table"|"chair"|"tree"|"house", items:[{ obj:"ball"|"cat"|"bird"|"bear"|"car"|"star", where, side? }] }
//             where = "above"|"below"|"next to"|"beside"|"in front of"|"behind"; side = "left"|"right" for next to / beside.
//             1-3 items, each in a different place. "in front of" and "behind" need a box, tree or house, which can hide part of
//             what is behind it; a table or chair cannot show that honestly.
//  attribute  { attr:"length"|"height"|"weight", items:[{ label, size }] }   exactly 2 items, size > 0 (only the order matters:
//             no number is drawn). Lengths start at one line; heights stand on one floor; weights sit on a pan balance.
//  solid      { name:"cube"|"cone"|"cylinder"|"sphere", labels=false }

const SHAPES = ["circle", "square", "triangle", "star", "heart"];
const OBJS = ["ball", "cat", "bird", "bear", "car", "star"];
const REFS = ["box", "table", "chair", "tree", "house"];
/** References a picture can hide something behind (a table or chair cannot show "behind" honestly). */
const SOLID_REFS = ["box", "tree", "house"];
const WHERE = ["above", "below", "next to", "beside", "in front of", "behind"];
const SOLIDS = {
  cube: "a cube: a solid shape with 6 square faces",
  cone: "a cone: a solid shape with one flat circle at the bottom and a point at the top",
  cylinder: "a cylinder: a solid shape with a flat circle at each end and a curved side",
  sphere: "a sphere: a solid round shape like a ball, with no flat faces",
};

/** Install the Kindergarten kinds. `h` holds the drawing helpers of visuals.js so the two files draw one way. */
export function installKindergartenKinds(KINDS, h) {
  const { P, R, L, C, PATH, POLY, T, fail, show, list, plural, cap, shapeStyle } = h;

  /* ---------- pictures */
  const FILL = {
    circle: P.teal,
    square: P.amber,
    triangle: P.coral,
    star: P.blue,
    heart: P.coralL,
  };
  const parseTok = (t) => {
    if (t === "?") return { q: true };
    const m = /^(?:(small|big)-)?(circle|square|triangle|star|heart)(-out)?$/.exec(String(t));
    if (!m)
      fail(
        `item must be a shape token like "circle", "small-square", "star-out" or "?", got ${show(t)}`,
      );
    return { size: m[1] || "", shape: m[2], out: !!m[3] };
  };
  const drawTok = (tk, cx, cy, cell) => {
    if (tk.q)
      return (
        R(cx - cell * 0.38, cy - cell * 0.38, cell * 0.76, cell * 0.76, {
          fill: "#FFFFFF",
          stroke: P.navy,
          "stroke-width": 2,
          "stroke-dasharray": "5 4",
          rx: 4,
        }) + T(cx, cy, "?", { size: 20, bold: true, fill: P.navy })
      );
    const k = tk.size === "small" ? 0.24 : tk.size === "big" ? 0.42 : 0.34;
    const r = cell * k;
    const sty = shapeStyle(FILL[tk.shape], { "stroke-width": 2 });
    let s;
    if (tk.shape === "circle") s = C(cx, cy, r, sty);
    else if (tk.shape === "square") s = R(cx - r, cy - r, 2 * r, 2 * r, sty);
    else if (tk.shape === "triangle")
      s = POLY(
        [
          [cx, cy - r * 1.1],
          [cx + r * 1.15, cy + r * 0.9],
          [cx - r * 1.15, cy + r * 0.9],
        ],
        sty,
      );
    else if (tk.shape === "star") {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r * 1.2 : r * 0.52;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push([cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)]);
      }
      s = POLY(pts, sty);
    } else
      s = PATH(
        `M ${cx} ${cy + r} C ${cx - r * 1.6} ${cy - r * 0.1} ${cx - r * 0.7} ${cy - r * 1.3} ${cx} ${cy - r * 0.45} C ${cx + r * 0.7} ${cy - r * 1.3} ${cx + r * 1.6} ${cy - r * 0.1} ${cx} ${cy + r} Z`,
        sty,
      );
    if (tk.out)
      s +=
        L(cx - r * 1.2, cy - r * 1.2, cx + r * 1.2, cy + r * 1.2, {
          stroke: P.ink,
          "stroke-width": 3,
        }) +
        L(cx + r * 1.2, cy - r * 1.2, cx - r * 1.2, cy + r * 1.2, {
          stroke: P.ink,
          "stroke-width": 3,
        });
    return s;
  };
  const tokName = (tk, n = 1) =>
    tk.q ? "a box with a question mark" : `${tk.size ? `${tk.size} ` : ""}${plural(n, tk.shape)}`;
  KINDS.pictures = (a) => {
    if (!Array.isArray(a.rows) || a.rows.length < 1 || a.rows.length > 4)
      fail("rows must be an array of 1 to 4 rows");
    const mode = a.summary ?? "count";
    if (mode !== "count" && mode !== "order")
      fail(`summary must be "count" or "order", got ${show(mode)}`);
    const rows = a.rows.map((r, i) => {
      if (!r || !Array.isArray(r.items) || r.items.length < 1 || r.items.length > 12)
        fail(`row ${i + 1} needs 1 to 12 items`);
      return { label: r.label ? String(r.label) : "", items: r.items.map(parseTok) };
    });
    const labelW = rows.some((r) => r.label)
      ? Math.max(...rows.map((r) => r.label.length)) * 9 + 24
      : 0;
    const cell = 48;
    const pad = 14;
    const maxN = Math.max(...rows.map((r) => r.items.length));
    const W = pad * 2 + labelW + maxN * cell;
    const H = pad * 2 + rows.length * cell + (rows.length - 1) * 10;
    let body = "";
    const sentences = [];
    rows.forEach((r, ri) => {
      const y = pad + ri * (cell + 10) + cell / 2;
      if (rows.length > 1)
        body += R(pad + labelW - 4, y - cell / 2 + 2, maxN * cell + 8, cell - 4, {
          fill: P.paper,
          stroke: P.grid,
          "stroke-width": 1,
          rx: 6,
        });
      if (r.label)
        body += T(pad, y, r.label, { size: 15, anchor: "start", bold: true, fill: P.navy });
      r.items.forEach((tk, i) => {
        body += drawTok(tk, pad + labelW + i * cell + cell / 2, y, cell);
      });
      let said;
      if (mode === "order")
        said = r.items
          .map((tk) =>
            tk.q
              ? "a box with a question mark"
              : `${tk.size ? `${tk.size} ` : ""}${tk.shape}${tk.out ? " crossed out" : ""}`,
          )
          .join(", ");
      else {
        const groups = new Map();
        for (const tk of r.items) {
          const k = tk.q ? "?" : `${tk.size}|${tk.shape}|${tk.out}`;
          groups.set(k, { tk, n: (groups.get(k)?.n || 0) + 1 });
        }
        said = list(
          [...groups.values()].map(({ tk, n }) =>
            tk.q ? tokName(tk) : `${n} ${tokName(tk, n)}${tk.out ? " crossed out" : ""}`,
          ),
        );
      }
      sentences.push(
        `${r.label ? `${r.label}: ` : rows.length > 1 ? `Row ${ri + 1}: ` : ""}${said}.`,
      );
    });
    const total = rows.reduce((s, r) => s + r.items.length, 0);
    return {
      W,
      H,
      body,
      alt: rows.length === 1 ? `A row of ${total} pictures` : `${rows.length} rows of pictures`,
      summary: cap(sentences.join(" ")),
    };
  };

  /* ---------- position */
  const drawRef = (ref, x, y) => {
    // (x, y) is the centre of the reference object; it is 140 wide and about 110 tall
    if (ref === "box")
      return (
        R(x - 70, y - 50, 140, 100, shapeStyle(P.amberL, { "stroke-width": 3 })) +
        L(x - 70, y - 30, x + 70, y - 30, { "stroke-width": 2 })
      );
    if (ref === "table")
      return (
        R(x - 80, y - 40, 160, 16, shapeStyle(P.amberM, { "stroke-width": 3 })) +
        R(x - 70, y - 24, 12, 80, shapeStyle(P.amberM, { "stroke-width": 2 })) +
        R(x + 58, y - 24, 12, 80, shapeStyle(P.amberM, { "stroke-width": 2 }))
      );
    if (ref === "chair")
      return (
        R(x - 40, y - 60, 12, 120, shapeStyle(P.blueL, { "stroke-width": 2 })) +
        R(x - 40, y, 90, 14, shapeStyle(P.blueL, { "stroke-width": 3 })) +
        R(x + 38, y + 14, 12, 46, shapeStyle(P.blueL, { "stroke-width": 2 }))
      );
    if (ref === "tree")
      return (
        R(x - 12, y, 24, 60, shapeStyle(P.amberM, { "stroke-width": 2 })) +
        C(x, y - 20, 50, shapeStyle(P.tealM, { "stroke-width": 3 }))
      );
    return (
      R(x - 60, y - 20, 120, 80, shapeStyle(P.coralL, { "stroke-width": 3 })) +
      POLY(
        [
          [x - 74, y - 20],
          [x, y - 70],
          [x + 74, y - 20],
        ],
        shapeStyle(P.coralM, { "stroke-width": 3 }),
      ) +
      R(x - 14, y + 20, 28, 40, shapeStyle(P.white, { "stroke-width": 2 }))
    );
  };
  const drawObj = (obj, x, y) => {
    const s = 22;
    if (obj === "ball")
      return (
        C(x, y, s, shapeStyle(P.coral)) +
        PATH(`M ${x - s} ${y} Q ${x} ${y - 12} ${x + s} ${y}`, {
          fill: "none",
          stroke: P.white,
          "stroke-width": 4,
        })
      );
    if (obj === "cat")
      return (
        POLY(
          [
            [x - 18, y - 10],
            [x - 14, y - 30],
            [x - 4, y - 16],
          ],
          shapeStyle(P.amber),
        ) +
        POLY(
          [
            [x + 18, y - 10],
            [x + 14, y - 30],
            [x + 4, y - 16],
          ],
          shapeStyle(P.amber),
        ) +
        C(x, y, 20, shapeStyle(P.amber)) +
        C(x - 7, y - 3, 2.5, { fill: P.ink }) +
        C(x + 7, y - 3, 2.5, { fill: P.ink })
      );
    if (obj === "bird")
      return (
        PATH(
          `M ${x - 22} ${y} Q ${x} ${y - 24} ${x + 18} ${y - 4} L ${x + 28} ${y - 2} L ${x + 18} ${y + 4} Q ${x} ${y + 18} ${x - 22} ${y} Z`,
          shapeStyle(P.blue),
        ) + C(x + 10, y - 6, 2.5, { fill: P.white })
      );
    if (obj === "bear")
      return (
        C(x - 15, y - 18, 8, shapeStyle(P.amberM)) +
        C(x + 15, y - 18, 8, shapeStyle(P.amberM)) +
        C(x, y, 21, shapeStyle(P.amberM)) +
        C(x, y + 6, 7, shapeStyle(P.amberL, { "stroke-width": 1.5 }))
      );
    if (obj === "car")
      return (
        R(x - 28, y - 6, 56, 18, shapeStyle(P.teal, { rx: 5 })) +
        R(x - 14, y - 20, 28, 16, shapeStyle(P.tealL, { rx: 4 })) +
        C(x - 16, y + 14, 7, shapeStyle(P.navy)) +
        C(x + 16, y + 14, 7, shapeStyle(P.navy))
      );
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? s * 1.1 : s * 0.48;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([x + rr * Math.cos(ang), y + rr * Math.sin(ang)]);
    }
    return POLY(pts, shapeStyle(P.amber));
  };
  KINDS.position = (a) => {
    const ref = a.ref;
    if (!REFS.includes(ref)) fail(`ref must be one of ${REFS.join(", ")}; got ${show(ref)}`);
    if (!Array.isArray(a.items) || a.items.length < 1 || a.items.length > 3)
      fail("items must hold 1 to 3 objects");
    const W = 420;
    const H = 330;
    const x = 210;
    const y = 165;
    const spots = new Set();
    let back = "";
    let front = "";
    const said = [];
    for (const it of a.items) {
      if (!OBJS.includes(it?.obj))
        fail(`obj must be one of ${OBJS.join(", ")}; got ${show(it?.obj)}`);
      if (!WHERE.includes(it.where))
        fail(`where must be one of ${WHERE.join(", ")}; got ${show(it.where)}`);
      const side = it.where === "next to" || it.where === "beside" ? (it.side ?? "right") : "";
      if (side && side !== "left" && side !== "right")
        fail(`side must be left or right, got ${show(side)}`);
      if ((it.where === "behind" || it.where === "in front of") && !SOLID_REFS.includes(ref))
        fail(`"${it.where}" needs a reference that hides what is behind it (${SOLID_REFS.join(", ")}); got ${ref}`);
      const key = side ? `side-${side}` : it.where;
      if (spots.has(key)) fail(`two objects are in the same place (${it.where})`);
      spots.add(key);
      const at = {
        above: [x, y - 120],
        below: [x, ref === "table" || ref === "chair" ? y + 52 : y + 118],
        "in front of": [x + 36, y + 40],
        behind: ref === "box" ? [x + 34, y - 60] : [x + 44, y - 46],
      }[it.where] || [side === "left" ? x - 150 : x + 150, y + 30];
      const pic =
        drawObj(it.obj, at[0], at[1]) +
        T(at[0], at[1] + 34, it.obj, { size: 13, fill: P.ink, halo: true });
      if (it.where === "behind") back += drawObj(it.obj, at[0], at[1]);
      else front += pic;
      said.push(`a ${it.obj} is ${it.where} the ${ref}${side ? ` on the ${side}` : ""}`);
    }
    const body =
      back +
      drawRef(ref, x, y) +
      T(x - 46, y + 76, ref, { size: 13, fill: P.ink, halo: true }) +
      front;
    return {
      W,
      H,
      body,
      alt: `A ${ref} with ${list(a.items.map((i) => `a ${i.obj}`))}`,
      summary: `${cap(list(said))}.`,
    };
  };

  /* ---------- attribute */
  const ATTR = {
    length: ["longer", "shorter", "the same length as"],
    height: ["taller", "shorter", "the same height as"],
    weight: ["heavier", "lighter", "the same weight as"],
  };
  KINDS.attribute = (a) => {
    const attr = a.attr;
    if (!ATTR[attr]) fail(`attr must be length, height or weight; got ${show(attr)}`);
    if (!Array.isArray(a.items) || a.items.length !== 2) fail("items must hold exactly 2 things");
    const items = a.items.map((it, i) => {
      const size = Number(it?.size);
      if (!(size > 0) || !Number.isFinite(size)) fail(`item ${i + 1} needs a positive size`);
      if (!it.label) fail(`item ${i + 1} needs a label`);
      return { label: String(it.label), size };
    });
    const max = Math.max(items[0].size, items[1].size);
    const fills = [P.teal, P.amber];
    const pats = [P.tealL, P.amberL];
    let body = "";
    let W;
    let H;
    if (attr === "length") {
      W = 460;
      H = 160;
      const x0 = 120;
      body += L(x0, 14, x0, H - 14, {
        stroke: P.navy,
        "stroke-width": 2,
        "stroke-dasharray": "6 4",
      });
      items.forEach((it, i) => {
        const y = 46 + i * 66;
        const w = (it.size / max) * 300;
        body += T(x0 - 12, y, it.label, { size: 15, anchor: "end", bold: true, fill: P.navy });
        body += R(
          x0,
          y - 14,
          w,
          28,
          shapeStyle(i ? pats[i] : fills[i], { rx: 6, "stroke-width": 2.5 }),
        );
        if (i)
          for (let k = 14; k < w - 6; k += 14)
            body += L(x0 + k, y - 12, x0 + k, y + 12, { stroke: P.amber, "stroke-width": 2 });
      });
    } else if (attr === "height") {
      W = 360;
      H = 300;
      const floor = 250;
      body += L(30, floor, W - 30, floor, { stroke: P.navy, "stroke-width": 3 });
      items.forEach((it, i) => {
        const x = 110 + i * 140;
        const h0 = (it.size / max) * 200;
        body += R(
          x - 30,
          floor - h0,
          60,
          h0,
          shapeStyle(i ? pats[i] : fills[i], { rx: 4, "stroke-width": 2.5 }),
        );
        if (i)
          for (let k = 14; k < h0 - 6; k += 14)
            body += L(x - 28, floor - k, x + 28, floor - k, { stroke: P.amber, "stroke-width": 2 });
        body += T(x, floor + 24, it.label, { size: 15, bold: true, fill: P.navy });
      });
    } else {
      W = 460;
      H = 260;
      const c = Math.sign(items[1].size - items[0].size); // right heavier -> right side down
      const al = (c * 9 * Math.PI) / 180;
      const cx = 230;
      const py = 80;
      const half = 150;
      const lx = cx - half * Math.cos(al);
      const ly = py - half * Math.sin(al);
      const rx = cx + half * Math.cos(al);
      const ry = py + half * Math.sin(al);
      body +=
        POLY(
          [
            [cx, py],
            [cx - 34, 230],
            [cx + 34, 230],
          ],
          shapeStyle(P.navyL, { "stroke-width": 3 }),
        ) + R(cx - 90, 230, 180, 12, shapeStyle(P.navy, { rx: 4 }));
      body += L(lx, ly, rx, ry, { stroke: P.navy, "stroke-width": 5 });
      [
        [lx, ly],
        [rx, ry],
      ].forEach(([ex, ey], i) => {
        const pan = ey + 60;
        body +=
          L(ex, ey, ex - 50, pan, { "stroke-width": 2 }) +
          L(ex, ey, ex + 50, pan, { "stroke-width": 2 });
        body += PATH(
          `M ${ex - 56} ${pan} Q ${ex} ${pan + 26} ${ex + 56} ${pan} Z`,
          shapeStyle("#FFFFFF", { "stroke-width": 3 }),
        );
        const r = 12 + (items[i].size / max) * 12;
        body += C(ex, pan - r + 2, r, shapeStyle(i ? pats[i] : fills[i], { "stroke-width": 2.5 }));
        body += T(ex, pan + 36, items[i].label, { size: 15, bold: true, fill: P.navy, halo: true });
      });
      body += C(cx, py, 6, { fill: P.navy });
    }
    const [A, B] = items;
    const words = ATTR[attr];
    const rel =
      A.size === B.size
        ? words[2]
        : A.size > B.size
          ? attr === "length"
            ? "longer than"
            : attr === "height"
              ? "taller than"
              : "heavier than"
          : attr === "weight"
            ? "lighter than"
            : "shorter than";
    const how =
      attr === "length"
        ? "Both start at the same line."
        : attr === "height"
          ? "Both stand on the same floor."
          : A.size === B.size
            ? "The balance is level."
            : `The balance tips down on the side of the ${A.size > B.size ? A.label : B.label}.`;
    return {
      W,
      H,
      body,
      alt: `${cap(attr)}: ${A.label} and ${B.label}`,
      summary: `${how} The ${A.label} is ${rel} the ${B.label}.`,
    };
  };

  /* ---------- solid */
  KINDS.solid = (a) => {
    const name = a.name;
    if (!SOLIDS[name])
      fail(`name must be one of ${Object.keys(SOLIDS).join(", ")}; got ${show(name)}`);
    const labels = !!a.labels;
    const W = 240;
    const H = labels ? 240 : 210;
    const cx = 120;
    const sty = (f) => shapeStyle(f, { "stroke-width": 3 });
    let body;
    if (name === "cube")
      body =
        R(50, 70, 110, 110, sty(P.tealL)) +
        POLY(
          [
            [50, 70],
            [90, 34],
            [200, 34],
            [160, 70],
          ],
          sty(P.tealM),
        ) +
        POLY(
          [
            [160, 70],
            [200, 34],
            [200, 144],
            [160, 180],
          ],
          sty(P.teal),
        );
    else if (name === "cone")
      body =
        POLY(
          [
            [cx, 24],
            [cx + 70, 160],
            [cx - 70, 160],
          ],
          sty(P.amberL),
        ) + PATH(`M ${cx - 70} 160 A 70 20 0 0 0 ${cx + 70} 160`, sty(P.amberM));
    else if (name === "cylinder")
      body =
        R(cx - 60, 50, 120, 120, { fill: P.blueL, stroke: "none" }) +
        L(cx - 60, 50, cx - 60, 170, { "stroke-width": 3 }) +
        L(cx + 60, 50, cx + 60, 170, { "stroke-width": 3 }) +
        PATH(`M ${cx - 60} 170 A 60 16 0 0 0 ${cx + 60} 170`, sty(P.blueL)) +
        el2(cx, 50);
    else
      body =
        C(cx, 105, 78, sty(P.coralL)) +
        PATH(`M ${cx - 78} 105 A 78 22 0 0 0 ${cx + 78} 105`, {
          fill: "none",
          stroke: P.navy,
          "stroke-width": 2,
          "stroke-dasharray": "6 5",
        });
    if (labels) body += T(cx, 218, name, { size: 19, bold: true, fill: P.navy });
    return { W, H, body, alt: `A ${name}`, summary: `${cap(SOLIDS[name])}.` };
    function el2(x, y) {
      return PATH(
        `M ${x - 60} ${y} A 60 16 0 0 1 ${x + 60} ${y} A 60 16 0 0 1 ${x - 60} ${y} Z`,
        sty(P.blueM),
      );
    }
  };
}
export const K_SHAPE_TOKENS = SHAPES;
export const K_POSITION = { OBJS, REFS, WHERE, SOLID_REFS };

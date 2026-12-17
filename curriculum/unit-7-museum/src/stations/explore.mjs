// Explore stations: move things freely and watch the relationship update. Nothing here is scored.
import { announce, btn, h } from "../dom.mjs";
import { text } from "../i18n/i18n.mjs";
import { abs, add, cmp, eq, neg, q, sign, sub, toNum } from "../math/rational.mjs";
import { dot, line, m, mark, plane, pt, val } from "../problems/kit.mjs";
import { quadrantOf } from "../problems/l5.mjs";
import { createLine } from "./line.mjs";
import { createPlane } from "./plane.mjs";

const chips = (label, list, get, set) => {
  const row = h("div", { class: "chips", role: "group", "aria-label": text(label) }, h("span", { class: "chips-label", msg: label }));
  const all = list.map(([id, msg]) => btn(msg, () => {
    set(id);
    paint();
  }, "chip", { "data-id": id }));
  const paint = () => all.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === String(get()))));
  row.append(...all);
  paint();
  return row;
};
const fact = (msg) => h("p", { class: "fact", msg });

/** Shared frame: options on top, the model, then live facts about it. */
function frame(ctx, intro, build) {
  const facts = h("div", { class: "facts" });
  const model = h("div", { class: "model" });
  const options = h("div", { class: "explore-options" });
  const say = (...list) => {
    facts.replaceChildren(...list.map(fact));
    announce(list.map((x) => text(x)).join(" "));
  };
  build({ options, model, say, scene: ctx.scene });
  return h("section", { class: "explore" }, h("p", { class: "lead", msg: intro }), options, model, h("h3", { class: "facts-head", msg: "explore.facts" }), facts);
}

function lineBoard({ model, scene, vertical, spec, start, onMove }) {
  let w;
  const board = {
    mount(nextSpec, value) {
      const was = board.spec;
      board.spec = nextSpec;
      w = createLine(nextSpec, { vertical, editable: true, value, onChange: (v) => onMove(v) });
      model.replaceChildren(w.el);
      if (was) w.zoomFrom(was);
      scene.pick((x) => w.near(x));
    },
    marks(marks, beams = [], value = w.value()) {
      w.marks(marks, beams);
      scene.show({ ...board.spec, marks, beams }, vertical);
      scene.cursor(value);
    },
    put: (v) => w.set(v, { quiet: true }),
    value: () => w.value(),
  };
  board.mount(spec, start);
  return board;
}

const explorers = {
  "7-1"(ctx) {
    let kind = "temp";
    return frame(ctx, "ex1.intro", ({ options, model, say, scene }) => {
      const spec = line(-10, 10, q(1), { label: 2 });
      const update = (v) => {
        const n = Math.abs(v[0]);
        const s = n === 0 ? m(`ex1.zero.${kind}`) : m(`ctx.${kind}.${v[0] < 0 ? "neg" : "pos"}`, { n });
        board.marks(n ? [mark(neg(v), "twin")] : []);
        say(m("ex1.means", { a: val(v), s }), n ? m("l1.opposite.why", { a: val(v), b: val(neg(v)), n }) : m("ex1.self"));
      };
      const board = lineBoard({ model, scene, vertical: true, spec, start: q(-4), onMove: update });
      options.append(chips("ex1.context", ["temp", "elev", "money", "yards"].map((k) => [k, `ex1.${k}`]), () => kind, (k) => {
        kind = k;
        update(board.value());
      }), btn("ex1.flip", () => {
        board.put(neg(board.value()));
        update(board.value());
      }, "btn quiet"));
      update(q(-4));
    });
  },
  "7-2"(ctx) {
    let d = 4;
    let span = 6;
    return frame(ctx, "ex2.intro", ({ options, model, say, scene }) => {
      const spec = (v) => {
        const mid = Math.round(toNum(v));
        const half = span / 2;
        const lo = span === 6 ? -3 : Math.max(-3, Math.min(3 - span, span === 1 ? Math.floor(toNum(v)) : mid - half));
        return line(lo, lo + span, q(1, d));
      };
      const update = (v) => {
        const { min, max } = board.spec;
        const o = neg(v);
        const visible = toNum(o) >= min && toNum(o) <= max && v[0];
        board.marks(visible ? [mark(o, "twin")] : []);
        const name = v[1] === 1 ? m("ex2.whole", { a: val(v) }) : [2, 4, 5, 10].includes(v[1]) ? m("ex2.names", { a: val(v, "mix"), b: val(v, "dec") }) : m("ex2.name", { a: val(v, "mix") });
        say(name, v[1] === 1 ? m("ex2.parts", { d }) : m("l2.between.fact", { a: val(v, "mix"), b: val(q(Math.floor(toNum(v)))), c: val(q(Math.ceil(toNum(v)))) }), m("ex2.opp", { a: val(v, "mix"), b: val(o, "mix") }));
      };
      const board = lineBoard({ model, scene, vertical: false, spec: spec(q(-7, 4)), start: q(-7, 4), onMove: update });
      const remount = () => {
        const v = board.value() ?? q(0);
        const near = q(Math.round(toNum(v) * d), d);
        board.mount(spec(near), near);
        update(near);
      };
      const zoomIn = btn("ex2.in", () => zoom(-1), "btn quiet");
      const zoomOut = btn("ex2.out", () => zoom(1), "btn quiet");
      const SPANS = [1, 2, 4, 6];
      const zoom = (by) => {
        span = SPANS[Math.max(0, Math.min(3, SPANS.indexOf(span) + by))];
        zoomIn.disabled = span === 1;
        zoomOut.disabled = span === 6;
        remount();
      };
      zoomOut.disabled = true;
      options.append(chips("ex2.split", [[2, "ex2.halves"], [3, "ex2.thirds"], [4, "ex2.fourths"], [10, "ex2.tenths"]], () => d, (n) => {
        d = Number(n);
        remount();
      }), h("div", { class: "chips" }, zoomIn, zoomOut));
      update(q(-7, 4));
    });
  },
  "7-3"(ctx) {
    const at = { a: q(-7), b: q(4) };
    let who = "a";
    return frame(ctx, "ex3.intro", ({ options, model, say, scene }) => {
      const update = (v) => {
        at[who] = v;
        const other = who === "a" ? "b" : "a";
        board.marks([mark(at[other], "twin")], [at.a, at.b]);
        const { a, b } = at;
        const c = cmp(a, b);
        const f = cmp(abs(a), abs(b));
        say(m("ex3.abs", { a: val(a), x: val(abs(a)), b: val(b), y: val(abs(b)) }), m(c < 0 ? "ex3.less" : c > 0 ? "ex3.more" : "ex3.equal", { a: val(a), b: val(b) }), m(f > 0 ? "ex3.far" : f < 0 ? "ex3.near" : "ex3.tie", { a: val(a), b: val(b) }),
          a[0] < 0 ? m("ex3.debt", { a: val(a), x: val(abs(a)) }) : m("ex3.balance", { a: val(a) }));
      };
      const board = lineBoard({ model, scene, vertical: false, spec: line(-10, 10, q(1), { label: 2 }), start: at.a, onMove: update });
      options.append(chips("ex.move", [["a", "ex3.a"], ["b", "ex3.b"]], () => who, (k) => {
        who = k;
        board.put(at[k]);
        update(at[k]);
      }));
      update(at.a);
    });
  },
  "7-4"(ctx) {
    const at = { a: q(-5), b: q(-3, 2), c: q(2) };
    let who = "a";
    return frame(ctx, "ex4.intro", ({ options, model, say, scene }) => {
      const update = (v) => {
        at[who] = v;
        board.marks(Object.keys(at).filter((k) => k !== who).map((k) => mark(at[k], k === "c" ? "twin" : "given")));
        const s = Object.values(at).sort(cmp);
        const sym = (x, y) => (eq(x, y) ? "=" : "<");
        say(m("ex4.chain", { a: val(s[0]), b: val(s[1]), c: val(s[2]), x: sym(s[0], s[1]), y: sym(s[1], s[2]) }), m("ex4.read"));
      };
      const board = lineBoard({ model, scene, vertical: true, spec: line(-10, 10, q(1), { label: 2, snap: q(1, 2) }), start: at.a, onMove: update });
      options.append(chips("ex.move", [["a", "ex4.a"], ["b", "ex4.b"], ["c", "ex4.c"]], () => who, (k) => {
        who = k;
        board.put(at[k]);
        update(at[k]);
      }));
      update(at.a);
    });
  },
  "7-5"(ctx) {
    return planeFrame(ctx, "ex5.intro", { max: 5, snap: q(1, 2), start: [q(-5, 2), q(3)], quads: true }, (p) => ({
      view: { path: p }, facts: [m("ex5.walk", walk(p)), where(p), m("ex5.signs", { x: signWord(p[0]), y: signWord(p[1]) })],
    }));
  },
  "7-6"(ctx) {
    const at = { a: [q(-4), q(2)], b: [q(3), q(2)] };
    let who = "b";
    let dir = "h";
    const lock = () => {
      const i = dir === "h" ? 1 : 0;
      const other = who === "a" ? "b" : "a";
      at[other] = at[other].map((v, k) => (k === i ? at[who][i] : v));
    };
    let api;
    const view = planeFrame(ctx, "ex6.intro", { max: 6, snap: q(1), start: at.b }, (p) => {
      at[who] = p;
      lock();
      const i = dir === "h" ? 0 : 1;
      const [u, v] = [at.a[i], at.b[i]];
      const d = abs(sub(u, v));
      const across = sign(u) * sign(v) < 0;
      const [big, small] = cmp(abs(u), abs(v)) >= 0 ? [abs(u), abs(v)] : [abs(v), abs(u)];
      const zero = dir === "h" ? [q(0), at.a[1]] : [at.a[0], q(0)];
      const segs = across ? [{ a: at.a, b: zero, kind: "path" }, { a: zero, b: at.b, kind: "path2" }] : [{ a: at.a, b: at.b, kind: "path" }];
      return {
        view: { points: [dot(at.a, "given", m("pt.A")), dot(at.b, "given", m("pt.B"))], segs },
        facts: [m("ex6.points", { a: pt(at.a), b: pt(at.b) }), m(across ? "l6.across.why" : "l6.same.why", { a: val(u), b: val(v), x: val(abs(u)), y: val(abs(v)), d: val(d), big: val(big), small: val(small) })],
      };
    }, ({ options, refresh, put }) => {
      api = { refresh, put };
      options.append(chips("ex.move", [["a", "ex6.a"], ["b", "ex6.b"]], () => who, (k) => {
        who = k;
        api.put(at[k]);
        api.refresh();
      }), chips("ex6.path", [["h", "ex6.h"], ["v", "ex6.v"]], () => dir, (k) => {
        dir = k;
        api.refresh();
      }));
    });
    return view;
  },
  "7-7"(ctx) {
    const A = [q(-4), q(3)];
    return planeFrame(ctx, "ex7.intro", { max: 6, snap: q(1), start: [q(3), q(-1)] }, (p) => {
      const pts = [A, [p[0], A[1]], p, [A[0], p[1]]];
      const w = abs(sub(p[0], A[0]));
      const hh = abs(sub(p[1], A[1]));
      const flat = !w[0] || !hh[0];
      return {
        view: { points: pts.map((v, i) => dot(v, "given", m(`pt.${"ABCD"[i]}`))), polys: flat ? [] : [{ pts, kind: "shape" }] },
        facts: flat ? [m("ex7.flat")] : [m("ex7.sides", { w: val(w), h: val(hh) }), m("ex7.perimeter", { p: val(add(add(w, hh), add(w, hh))) }), m("ex7.area", { w: val(w), h: val(hh), a: val(q(w[0] * hh[0])) })],
      };
    });
  },
  "7-8"(ctx) {
    const found = [];
    return planeFrame(ctx, "ex8.intro", { max: 6, snap: q(1), start: [q(-4), q(-3)], quads: true }, (p) => {
      if (!found.some((f) => eq(f[0], p[0]) && eq(f[1], p[1]))) found.push(p);
      if (found.length > 6) found.shift();
      return { view: { points: found.map((f) => dot(f, "given")), path: p }, facts: [m("ex8.at", { p: pt(p) }), where(p), m("ex5.walk", walk(p))] };
    });
  },
  "7-9"(ctx) {
    let axis = "x";
    let shown = null; // the point whose reflection has been revealed
    let api;
    return planeFrame(ctx, "ex9.intro", { max: 6, snap: q(1), start: [q(-3), q(2)] }, (p) => {
      const fx = [p[0], neg(p[1])], fy = [neg(p[0]), p[1]], fb = [neg(p[0]), neg(p[1])];
      const image = { x: fx, y: fy, xy: fb }[axis];
      const turned = `${axis} ${text({ k: "expr.pt", p: { p: { pt: p } } }, "en")}`;
      if (shown !== turned) {
        shown = null;
        api?.ask(() => {
          shown = turned;
          api.refresh();
        });
        return { view: { mirror: axis }, facts: [m("ex9.predict")] };
      }
      api?.ask(null);
      const points = axis === "xy" ? [dot(fx, "ghost"), dot(fb, "twin")] : [dot(image, "twin")];
      return { view: { points, mirror: axis, segs: axis === "xy" ? [{ a: p, b: fx, kind: "sky" }, { a: fx, b: fb, kind: "sky" }] : [{ a: p, b: image, kind: "sky" }] }, facts: axis === "xy" ? [m("l9.double.why", { p: pt(p), m: pt(fx), q: pt(fb) })] : [m(`l9.why.${axis}`, { p: pt(p), q: pt(image) }), m("ex9.same", { n: val(abs(axis === "x" ? p[1] : p[0])) })] };
    }, ({ options, refresh }) => {
      const show = btn("ex9.show", () => reveal?.(), "btn primary");
      let reveal = null;
      api = { refresh, ask: (fn) => {
        reveal = fn;
        show.disabled = !fn;
      } };
      options.append(chips("ex9.mirror", [["x", "opt.mirror.x"], ["y", "opt.mirror.y"], ["xy", "opt.mirror.both"]], () => axis, (k) => {
        axis = k;
        api.refresh();
      }), show);
    });
  },
};

const signWord = (v) => m(sign(v) < 0 ? "sign.neg" : sign(v) > 0 ? "sign.pos" : "sign.zero");
const walk = (p) => ({ p: pt(p), a: val(abs(p[0])), h: m(sign(p[0]) < 0 ? "dir.left" : "dir.right"), b: val(abs(p[1])), v: m(sign(p[1]) < 0 ? "dir.down" : "dir.up") });
function where(p) {
  const k = quadrantOf(p);
  if (k) return m("ex5.quad", { quad: m(`quad.${k}`) });
  return m(p[0][0] ? "ex5.onx" : p[1][0] ? "ex5.ony" : "ex5.origin");
}

function planeFrame(ctx, intro, { max, snap, start, quads = false }, read, extra) {
  return frame(ctx, intro, ({ options, model, say, scene }) => {
    const spec = plane(max, { snap });
    const refresh = () => {
      const p = w.value() ?? start;
      const { view, facts } = read(p);
      if (quads) view.lit = quadrantOf(p) || 0;
      w.draw(view);
      scene.show({ ...spec, ...view });
      scene.cursor(w.value());
      say(...facts);
    };
    const w = createPlane(spec, { editable: true, value: start, quads, onChange: refresh });
    model.append(w.el);
    scene.pick((x, y) => w.near(x, y));
    extra?.({ options, refresh, put: (p) => w.set(p, { quiet: true }) });
    refresh();
  });
}

export const createExplore = (lesson, ctx) => explorers[lesson](ctx);

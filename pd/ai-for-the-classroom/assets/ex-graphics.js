/* The Intelligence Explosion: in-box graphics (inline SVG / one canvas) and small helpers.
   Every graphic is drawn 1:1 (viewBox = width x height) so text set with class dc-label is a true 32 px.
   Palette is the district palette only. Final state of every graphic is complete without animation. */
(function () {
  const E = window.Engine;
  const X = (window.EX = {});
  const C = {
    bl: "#2575a9",
    nv: "#0e2841",
    gd: "#fdb71b",
    ho: "#42c1ea",
    mg: "#fe595c",
    gr: "#31724f",
    cr: "#ffedce",
    sk: "#dcebf7",
    ln: "#c9d4de",
    sl: "#343e47",
  };
  X.C = C;
  const forcePlay = /[?&]play\b/.test(location.search);
  /* Automation (checks, exports), reduced motion and instant jumps go straight to the final state. Add ?play to the
     URL to watch the animations anyway. */
  X.quick = (api) =>
    !forcePlay &&
    (E.reduced ||
      navigator.webdriver ||
      !!(api && api.el.classList.contains("instant")));
  X.sleep = E.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  X.tween = E.tween = (ms, fn, ez = E.ease.io3) =>
    new Promise((res) => {
      const t0 = performance.now();
      const f = (n) => {
        const p = Math.min(1, (n - t0) / ms);
        fn(ez(p));
        p < 1 ? requestAnimationFrame(f) : res();
      };
      requestAnimationFrame(f);
    });
  X.fmt = (v, o = {}) =>
    (o.pre || "") +
    v.toLocaleString("en-US", {
      minimumFractionDigits: o.dec || 0,
      maximumFractionDigits: o.dec || 0,
    }) +
    (o.suf || "");
  X.count = (el, to, o = {}) => {
    cancelAnimationFrame(el._cf);
    if (o.quick) {
      el.textContent = X.fmt(to, o);
      return;
    }
    const from = o.from || 0,
      dur = (o.dur || 1.4) * 1000,
      t0 = performance.now();
    const f = (n) => {
      const p = Math.min(1, (n - t0) / dur);
      el.textContent = X.fmt(from + (to - from) * E.ease.out5(p), o);
      if (p < 1) el._cf = requestAnimationFrame(f);
    };
    el._cf = requestAnimationFrame(f);
  };
  /* count-up numbers: <span data-xc="280" data-suf="×">280×</span>. Counts when its reveal step arrives. */
  X.counters = (api, s, entering) => {
    api.$$("[data-xc]").forEach((el) => {
      const gate = el.closest("[data-at]"),
        at = gate ? +gate.dataset.at : 0;
      const o = {
        pre: el.dataset.pre,
        suf: el.dataset.suf,
        dec: +(el.dataset.dec || 0),
        dur: +(el.dataset.dur || 1.4),
        quick: X.quick(api),
      };
      if (at === s || (entering && at <= s && !gate))
        X.count(el, +el.dataset.xc, o);
      else X.count(el, +el.dataset.xc, { ...o, quick: true });
    });
  };

  const svg = (w, h, label, inner, cls = "") =>
    `<svg class="ex-svg ${cls.includes("ex-small") ? "" : "ex-big"} ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
  X.svg = svg;
  const T = (x, y, t, o = {}) =>
    `<text class="dc-label ${o.c || ""}" x="${x}" y="${y}"${o.a ? ` text-anchor="${o.a}"` : ""}>${t}</text>`;
  const line = (x1, y1, x2, y2, st, w = 3, extra = "") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st}" stroke-width="${w}" ${extra}/>`;
  const pts = (arr) =>
    arr.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");

  /* ---------- your intuition is a straight line ---------- */
  X.linear = () =>
    svg(
      1600,
      380,
      "A chart with a straight dashed line rising steadily from Today to Tomorrow. Your intuition extends the recent past in a straight line.",
      line(80, 330, 1560, 330, C.sl) +
        line(80, 30, 80, 330, C.sl) +
        `<g class="ex-wipe">${line(80, 310, 1480, 110, C.bl, 9, 'stroke-dasharray="28 18" stroke-linecap="round"')}</g>` +
        `<circle class="ex-travel" cx="1480" cy="110" r="22" fill="${C.gd}" stroke="${C.nv}" stroke-width="5" style="--tx:-1400px;--ty:200px"/>` +
        T(80, 374, "Today") +
        T(1500, 66, "Tomorrow", { a: "end" }),
    );

  /* ---------- the bend: linear scale vs log scale ---------- */
  const BX0 = 110,
    BX1 = 830,
    BY0 = 70,
    BY1 = 470,
    LIN = 625,
    LOGMAX = Math.log10(9765625);
  const bendY = (v, m) =>
    (1 - m) * (BY1 - (v / LIN) * (BY1 - BY0)) +
    m * (BY1 - (Math.log10(v) / LOGMAX) * (BY1 - BY0));
  X.bend = (id, withEnd) => {
    const lin = [0, 200, 400, 600]
      .map(
        (v) =>
          line(
            BX0,
            BY1 - (v / LIN) * 400,
            BX1,
            BY1 - (v / LIN) * 400,
            C.ln,
            2,
          ) + T(BX0 - 12, BY1 - (v / LIN) * 400 + 11, v, { a: "end" }),
      )
      .join("");
    const lg = [
      [0, "1"],
      [2, "100"],
      [4, "10K"],
      [6, "1M"],
    ]
      .map(
        ([k, t]) =>
          line(
            BX0,
            BY1 - (k / LOGMAX) * 400,
            BX1,
            BY1 - (k / LOGMAX) * 400,
            C.ln,
            2,
          ) + T(BX0 - 12, BY1 - (k / LOGMAX) * 400 + 11, t, { a: "end" }),
      )
      .join("");
    return svg(
      860,
      570,
      "A chart of 5 times growth per year against a straight dashed line, over ten years. On a linear scale the 5 times curve starts under the straight line, crosses it and shoots off the top of the page. On a log scale the same curve is a straight line and the dashed line flattens.",
      `<defs><clipPath id="bc-${id}"><rect x="${BX0}" y="${BY0 - 4}" width="${BX1 - BX0 + 10}" height="${BY1 - BY0 + 8}"/></clipPath></defs>` +
        `<g class="b-lin">${lin}</g><g class="b-log" style="opacity:0">${lg}</g>` +
        line(BX0, BY1, BX1 + 10, BY1, C.sl) +
        line(BX0, BY0 - 10, BX0, BY1, C.sl) +
        [0, 5].map((t) => T(BX0 + t * 72, 515, t, { a: "middle" })).join("") +
        T(BX1, 515, "10 years", { a: "end" }) +
        `<g clip-path="url(#bc-${id})"><polyline class="b-str" fill="none" stroke="${C.nv}" stroke-width="6" stroke-dasharray="20 14" stroke-linejoin="round"/>` +
        `<polyline class="b-exp" fill="none" stroke="${C.bl}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/></g>` +
        line(520, 386, 590, 386, C.bl, 10) + T(604, 398, "5× a year") + line(520, 436, 590, 436, C.nv, 6, 'stroke-dasharray="20 14"') + T(604, 448, "straight line") +
        (withEnd
          ? `<g class="b-end" style="opacity:0"><circle cx="${BX1}" cy="${BY0}" r="16" fill="${C.gd}" stroke="${C.nv}" stroke-width="5"/>${T(BX1 - 26, BY0 + 11, "×9,765,625", { a: "end" })}</g>`
          : ""),
    );
  };
  X.bendCtl = (el) => {
    const q = (s) => el.querySelector(s);
    let mix = 0;
    const ctl = {
      set(m) {
        mix = m;
        const e = [],
          s = [];
        for (let i = 0; i <= 100; i++) {
          const t = i / 10;
          e.push([BX0 + t * 72, bendY(Math.pow(5, t), m)]);
          s.push([BX0 + t * 72, bendY(1 + 62.4 * t, m)]);
        }
        q(".b-exp").setAttribute("points", pts(e));
        q(".b-str").setAttribute("points", pts(s));
        q(".b-lin").style.opacity = 1 - m;
        q(".b-log").style.opacity = m;
        const end = q(".b-end");
        if (end) end.style.opacity = m;
      },
      to(m, ms) {
        const from = mix;
        return X.tween(ms, (p) => ctl.set(from + (m - from) * p), E.ease.io2);
      },
    };
    ctl.set(0);
    return ctl;
  };

  /* ---------- the penny that doubles ---------- */
  X.pennyChart = () => {
    let bars = "";
    for (let i = 0; i < 30; i++) {
      const h = Math.max(5, (Math.pow(2, i) / Math.pow(2, 29)) * 340);
      bars += `<rect class="pb" data-d="${i + 1}" x="${i * 24}" y="${344 - h}" width="20" height="${h}"/>`;
    }
    return svg(
      720, 420, "A bar chart of a penny doubling every day for 30 days. The bars are tiny for weeks, and the last few bars tower over everything before them. Day 29 is half the height of Day 30.",
      bars +
        line(0, 346, 720, 346, C.sl) + T(0, 396, "Day 1") + T(226, 396, "Day 10", { a: "middle" }) + T(466, 396, "Day 20", { a: "middle" }) + T(720, 396, "Day 30", { a: "end" }),
    );
  };
  X.pennySet = (el, d) =>
    el.querySelectorAll(".pb").forEach((b) => {
      const k = +b.dataset.d;
      b.classList.toggle("on", k < d);
      b.classList.toggle("cur", k === d);
    });

  /* ---------- the staircase: each step is one doubling ---------- */
  const STAIR = [
    [0, "2019: 2 seconds"],
    [7, "2023: 4 minutes"],
    [11, "2025: about an hour"],
    [14, "early 2026: a workday"],
    [18, "a week"],
    [20, "a month"],
  ];
  X.stairs = (h, legend, caption, n = 21) => { const SX = 40, SW = Math.floor(780 / n),
      base = h - (legend ? 100 : 46),
      hmax = base - 46,
      unit = (hmax - 16) / (n - 1);
    const top = (i) => base - (16 + unit * i);
    let r = "";
    for (let i = 0; i < n; i++) r += `<rect class="st hid" data-i="${i}" x="${SX + i * SW}" y="${top(i)}" width="${SW}" height="${base - top(i)}"/>`;
    const lab = STAIR.filter((l) => l[0] < n).map(([i, t]) =>
      i === 0
        ? T(SX, base + 40, t, { c: "st-l" }).replace(
            "<text",
            `<text data-i="0"`,
          )
        : T(SX + (i + 1) * SW, top(i) - 14, t, { a: "end", c: "st-l" }).replace(
            "<text",
            `<text data-i="${i}"`,
          ),
    ).join("");
    const leg = legend
      ? `<rect x="40" y="${h - 36}" width="40" height="26" fill="${C.bl}"/>${T(94, h - 12, "Measured")}` +
        `<rect x="300" y="${h - 36}" width="40" height="26" fill="none" stroke="${C.nv}" stroke-width="3" stroke-dasharray="8 6"/>${T(354, h - 12, "Projection")}`
      : "";
    return svg(
      860,
      h,
      "A staircase that rises to the right. Each step is a doubling of the length of task an AI can finish on its own: 2 seconds in 2019, 4 minutes in 2023, about an hour in 2025, a workday in early 2026. A week and a month are projections.",
      r +
        line(SX, base, SX + n * SW, base, C.sl) +
        lab +
        leg +
        (caption ? T(SX, 34, caption) : ""),
      "ex-stairs ex-small", );
  };
  X.stairsSet = (el, solid, reveal) => {
    el.querySelectorAll(".st").forEach((r) => {
      const i = +r.dataset.i;
      r.setAttribute(
        "class",
        "st " +
          (i === solid
            ? "now"
            : i < solid
              ? "solid"
              : i < reveal
                ? "ghost"
                : "hid"),
      );
    });
    el.querySelectorAll(".st-l").forEach((t) => {
      const i = +t.dataset.i;
      t.style.opacity = i < reveal ? 1 : 0;
    });
  };

  /* ---------- the feedback loop ---------- */
  const LCX = 430,
    LCY = 330, LR = 225,
    NODES = ["chips", "models", "code", "research", "ideas"];
  const lpt = (a, r) => [LCX + r * Math.cos(a), LCY + r * Math.sin(a)];
  const rad = (d) => (d * Math.PI) / 180;
  X.loop = (spiralAt) => {
    let arcs = "",
      nodes = "";
    for (let i = 0; i < 5; i++) {
      const a0 = rad(-90 + 72 * i + 15),
        a1 = rad(-90 + 72 * (i + 1) - 15);
      const p0 = lpt(a0, LR),
        p1 = lpt(a1, LR),
        t = [-Math.sin(a1), Math.cos(a1)],
        n = [Math.cos(a1), Math.sin(a1)];
      const tip = [p1[0] + t[0] * 18, p1[1] + t[1] * 18],
        b1 = [p1[0] - t[0] * 2 + n[0] * 15, p1[1] - t[1] * 2 + n[1] * 15],
        b2 = [p1[0] - t[0] * 2 - n[0] * 15, p1[1] - t[1] * 2 - n[1] * 15];
      arcs += `<g class="lp-seg" data-i="${i}"><path d="M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${LR} ${LR} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}" fill="none" stroke-width="9" stroke-linecap="round"/><polygon points="${pts([tip, b1, b2])}"/></g>`;
      const a = rad(-90 + 72 * i),
        p = lpt(a, LR),
        l = lpt(a, LR + 62),
        c = Math.cos(a);
      nodes +=
        `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="36" fill="#fff" stroke="${C.nv}" stroke-width="6"/>` +
        T(
          l[0].toFixed(1),
          (l[1] + (Math.sin(a) < -0.5 ? 0 : 12)).toFixed(1),
          NODES[i],
          {
            a: c > 0.3 ? "start" : c < -0.3 ? "end" : "middle",
          },
        );
    }
    const sp = [];
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      sp.push(lpt(rad(-90) + u * Math.PI * 5, 140 - u * 114));
    }
    const spiral = `<g ${spiralAt != null ? `data-at="${spiralAt}"` : ""}><polyline points="${pts(sp)}" fill="none" stroke="${C.nv}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${LCX}" cy="${LCY}" r="16" fill="${C.gd}" stroke="${C.nv}" stroke-width="4"/></g>`; return svg( 860, 660,
      "A ring of five steps that feed each other: chips, models, code, research and ideas, with arrows going around. Inside the ring a spiral winds inward, showing that every lap is shorter than the last.",
      arcs +
        nodes +
        spiral +
        `<circle class="lp-dot" r="14" fill="${C.gd}" stroke="${C.nv}" stroke-width="4" cx="${LCX}" cy="${LCY - LR}"/>`,
      "ex-loop",
    );
  };
  X.loopSet = (el, on) =>
    el
      .querySelectorAll(".lp-seg")
      .forEach((g) => g.classList.toggle("on", on.includes(+g.dataset.i)));
  X.orbit = (api, svgEl, until) => {
    const dot = svgEl.querySelector(".lp-dot");
    if (!dot) return;
    cancelAnimationFrame(svgEl._orb);
    const at = (a) => {
      const p = lpt(a, LR);
      dot.setAttribute("cx", p[0]);
      dot.setAttribute("cy", p[1]);
    };
    if (X.quick(api)) return at(rad(-54));
    let a = rad(-90),
      v = 0.9,
      last = performance.now();
    const f = (n) => {
      const dt = Math.min(0.05, (n - last) / 1000);
      last = n;
      v = Math.min(3.4, v + dt * 0.25);
      a += v * dt;
      at(a);
      if (api.el.classList.contains("active"))
        svgEl._orb = requestAnimationFrame(f);
    };
    svgEl._orb = requestAnimationFrame(f);
  };

  /* ---------- one copy, a thousand copies, a million copies ---------- */
  X.swarmCanvas = () =>
    `<canvas class="ex-canvas" width="860" height="560" style="width:860px;height:560px" role="img" aria-label="A field of dots standing for copies of a model: first one dot, then a thousand dots in a grid, then a dense field standing for a million. Illustrative, not a measurement."></canvas>`;
  X.swarmDraw = (cv, n) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = 860 * dpr; cv.height = 560 * dpr;
    const c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, 860, 560);
    if (n === 1) {
      c.fillStyle = C.bl;
      c.strokeStyle = C.nv;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(430, 280, 34, 0, 6.2832);
      c.fill();
      c.stroke();
    } else if (n === 1000) {
      c.fillStyle = C.bl;
      for (let y = 0; y < 25; y++)
        for (let x = 0; x < 40; x++) {
          c.beginPath();
          c.arc(430 - 39 * 10 + x * 20, 280 - 24 * 10 + y * 20, 7, 0, 6.2832);
          c.fill();
        }
    } else {
      const r = E.rng(11),
        col = [C.bl, C.ho, C.nv];
      for (let i = 0; i < 36000; i++) {
        c.fillStyle = col[i % 3];
        c.fillRect(8 + r() * 844, 8 + r() * 544, 3, 3);
      }
    }
  };

  /* ---------- a century, compressed ---------- */
  const EV = [
    [1928, "penicillin", "a"],
    [1947, "transistor", "b"],
    [1953, "DNA", "a"],
    [1969, "Moon", "b"],
    [1983, "internet", "a"],
    [1991, "web", "b"],
    [2003, "genome", "a"],
    [2012, "deep learning", "b"],
    [2022, "ChatGPT", "a"],
  ];
  X.century = () => {
    const px = (y) => 40 + (y - 1925) * 15.05;
    const AX = 160;
    let g = line(40, AX, 1560, AX, C.sl, 4);
    EV.forEach(([y, t, side], i) => {
      const x = px(y);
      const a = i === 0 ? "start" : "middle",
        tx = i === 0 ? 40 : x;
      g += `<circle cx="${x}" cy="${AX}" r="10" fill="${C.bl}"/>`;
      if (side === "a")
        g +=
          line(x, AX - 10, x, AX - 34, C.bl, 3) +
          T(tx, 72, t, { a }) + T(tx, 116, y, { a, c: "ex-yr" });
      else
        g +=
          line(x, AX + 10, x, AX + 34, C.bl, 3) +
          T(tx, 226, t, { a }) + T(tx, 270, y, { a, c: "ex-yr" });
    });
    const bars =
      `<g data-at="1"><rect x="40" y="316" width="1520" height="60" fill="${C.nv}"/>${T(60, 357, "50 to 100 years, at the old pace", { c: "ex-w" })}` +
      `<rect x="40" y="394" width="152" height="60" fill="${C.bl}"/>${T(212, 435, "5 to 10 years, if the argument is right")}</g>`;
    return svg(
      1600, 470, "A timeline from 1925 to 2026 of landmark discoveries: penicillin 1928, transistor 1947, DNA 1953, Moon 1969, internet 1983, web 1991, genome 2003, deep learning 2012, ChatGPT 2022. Below it, a long bar for 50 to 100 years at the old pace beside a short bar for 5 to 10 years, if the argument is right.",
      g + bars,
    );
  };

  /* ---------- Bloom's two standard deviations ---------- */
  X.bells = () => {
    const px = (z) => 40 + (z + 3.2) * 85.7,
      py = (z, m) => 290 - Math.exp(-0.5 * (z - m) * (z - m)) * 200;
    const curve = (m) => {
      const a = [];
      for (let z = -3.2; z <= 5.2; z += 0.1) a.push([px(z), py(z, m)]);
      return a;
    };
    const area = (m) => pts([[px(-3.2), 290], ...curve(m), [px(5.2), 290]]);
    return svg(
      800,
      410,
      "Two bell curves on one axis. The curve for students tutored one-to-one sits about two standard deviations to the right of the curve for classroom peers.",
      `<polygon points="${area(0)}" fill="${C.sk}" stroke="${C.bl}" stroke-width="5"/>` +
        `<polygon points="${area(2)}" fill="${C.gd}" fill-opacity=".55" stroke="${C.nv}" stroke-width="5"/>` +
        line(40, 290, 760, 290, C.sl, 4) +
        line(px(0), 90, px(0), 290, C.bl, 3, 'stroke-dasharray="10 8"') +
        line(px(2), 90, px(2), 290, C.nv, 3, 'stroke-dasharray="10 8"') +
        line(px(0), 250, px(2), 250, C.nv, 5) +
        T(px(2), 54, "tutored one-to-one", { a: "middle" }) +
        T(px(0), 336, "classroom peers", { a: "middle" }) +
        T(px(1), 386, "about two standard deviations", { a: "middle" }),
    );
  };

  /* ---------- Tuesday sunrise (decorative flat icon) ---------- */
  X.sun = () => {
    let rays = "";
    for (let i = 0; i < 9; i++) {
      const a = rad(-180 + i * 22.5),
        p = [230 + 118 * Math.cos(a), 290 + 118 * Math.sin(a)],
        q = [230 + 160 * Math.cos(a), 290 + 160 * Math.sin(a)];
      rays += line(
        p[0].toFixed(1),
        p[1].toFixed(1),
        q[0].toFixed(1),
        q[1].toFixed(1),
        C.gd,
        14,
        'stroke-linecap="round"',
      );
    }
    return `<svg class="ex-svg" width="530" height="392" viewBox="0 0 460 340" aria-hidden="true"><path d="M130 290 A100 100 0 0 1 330 290 Z" fill="${C.gd}"/>${rays}${line(30, 290, 430, 290, C.nv, 8, 'stroke-linecap="round"')}</svg>`;
  };

  /* ---------- the horizon: map contours that stop at a black disc ---------- */
  X.horizon = () => {
    const cx = 500,
      cy = 150;
    let g = "";
    for (let k = 0; k < 7; k++) {
      const R = 80 + k * 10.5,
        ring = [];
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * Math.PI * 2,
          w = 1 + 0.07 * Math.sin(3 * t + k) + 0.05 * Math.sin(5 * t + 2 * k);
        ring.push([cx + 3.1 * R * w * Math.cos(t), cy + R * w * Math.sin(t)]);
      }
      g += `<polyline points="${pts(ring)}" fill="none" stroke="${C.ho}" stroke-width="3" opacity="${(0.35 + k * 0.1).toFixed(2)}"${k < 3 ? ' stroke-dasharray="10 12"' : ""}/>`;
    }
    return svg(
      1000,
      300,
      "A black disc ringed in gold at the center of map contour lines. The contour lines fade and break up as they near the disc: past the horizon, the maps stop.",
      g +
        `<circle cx="${cx}" cy="${cy}" r="52" fill="#000" stroke="${C.gd}" stroke-width="9"/>`,
    );
  };

  /* ---------- the date is a debate, the direction is the story ---------- */
  X.direction = () =>
    svg(
      1600, 330, "A line rising to the right: the direction. Two vertical markers on it are the two dates people argue about: the AI 2027 scenario, and a later date that critics prefer.",
      `<line x1="40" y1="270" x2="1520" y2="50" stroke="${C.bl}" stroke-width="12" stroke-linecap="round"/>` + `<polygon points="1560,44 1512,28 1522,74" fill="${C.bl}"/>` + line(560, 90, 560, 290, C.nv, 4, 'stroke-dasharray="12 10"') + line(1060, 90, 1060, 290, C.nv, 4, 'stroke-dasharray="12 10"') + `<circle cx="560" cy="193" r="14" fill="${C.gd}" stroke="${C.nv}" stroke-width="4"/><circle cx="1060" cy="119" r="14" fill="${C.gd}" stroke="${C.nv}" stroke-width="4"/>` + line(572, 276, 1048, 276, C.nv, 5) + T(560, 76, "AI 2027", { a: "middle" }) + T(1060, 76, "critics: later", { a: "middle" }) + T(810, 326, "the date: debated", { a: "middle" }) + T(40, 326, "the direction: up", { a: "start" }),
    );
})();

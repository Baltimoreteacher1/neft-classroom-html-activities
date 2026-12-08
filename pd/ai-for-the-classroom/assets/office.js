/* The self-editing "default slide", built as a City Schools template slide: a real h1, a real bullet list and an SVG
   line chart that edit themselves (fake cursor, selection box, typing) over the reveal steps. Needs ex-graphics.js. */
(function () {
  const E = window.Engine,
    DC = window.DC,
    X = window.EX,
    { lerp, ease } = E;
  const base = {
    title: "AI in Education: A 50-Year Outlook",
    bullets: [
      "Introduction",
      "Benefits and challenges",
      "Best practices",
      "Next steps",
    ],
    k: 0,
    axis: ["2020", "2030", "2040", "2050", "2060", "2070"],
    legend: "Series 1",
    ctitle: "AI Progress (Projected)",
  };
  const OST = [base];
  [
    {
      title: "AI in Education: A 10-Year Outlook",
      k: 0.35,
      axis: ["2020", "2022", "2024", "2026", "2028", "2030"],
    },
    {
      bullets: [
        "Introduction",
        "Benefits and challenges (arriving monthly)",
        "Best practices (expire quickly)",
        "Next steps",
      ],
      k: 0.7,
      axis: ["2020", "2021", "2022", "2023", "2024", "2025"],
    },
    {
      title: "AI in Education: A 2-Year Outlook",
      legend: "Our forecasts",
      k: 1,
      axis: ["2020", "2021", "2022", "2023", "2024", "2025"],
      shake: true,
    },
    {
      bullets: [
        "Introduction",
        "Benefits and challenges (arriving monthly)",
        "Best practices (expire quickly)",
        "Hold on.",
      ],
    },
  ].forEach((o) =>
    OST.push(Object.assign({}, OST[OST.length - 1], o, { shake: !!o.shake })),
  );
  const rev = {
    k: 1,
    axis: ["2020", "2021", "2022", "2023", "2024", "2025"],
    legend: "What happened",
    ctitle: "AI Progress (Revised)",
  };
  const FST = [
    OST[4],
    {
      ...rev,
      title: "AI for the Classroom",
      bullets: ["You are here", "Judgment", "Verification", "Monday morning"],
    },
    {
      ...rev,
      title: "AI for the Classroom",
      bullets: ["Teach one thing Monday.", "", "", ""],
    },
    { ...rev, title: "Your move.", bullets: ["", "", "", ""], blank: true },
  ];
  E.officeStates = { OST, FST };

  /* title colors: before the colon (or all but the last word) black, the rest blue */
  const splitAt = (s) => {
    const c = s.indexOf(":");
    if (c >= 0) return c + 1;
    const i = s.trim().lastIndexOf(" ");
    return i < 0 ? s.length : i + 1;
  };
  const putTitle = (el, s, target) => {
    let k = splitAt(target == null ? s : target);
    while (s[k] === " ") k++;
    el.textContent = "";
    el.append(s.slice(0, k));
    if (s.length > k) {
      const em = document.createElement("em");
      em.textContent = s.slice(k);
      el.append(em);
    }
  };

  const PLOT = { x0: 100, x1: 780, yb: 420, h: 330 };
  const chartHTML = () =>
    `<svg class="ex-svg ofc-chart" width="800" height="540" viewBox="0 0 800 540" role="img" aria-label="A line chart titled AI Progress. The line starts low and, as the slide edits itself, bends upward into a steep curve.">
    <text class="dc-label" x="440" y="36" text-anchor="middle" data-o="ctitle"></text>
    <g class="ofc-grid"></g><g class="ofc-ylab"></g><g class="ofc-xlab"></g>
    <polyline class="ofc-ln" fill="none" stroke="#2575a9" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" points=""/>
    <line x1="300" y1="516" x2="352" y2="516" stroke="#2575a9" stroke-width="8"/><text class="dc-label" x="366" y="527" data-o="legend"></text></svg>`;

  E.officeHTML = () =>
    DC.slide({
      title: "AI in Education: <em>A 50-Year Outlook</em>",
      cls: "ex-office",
      body: `<div class="ex-cols"><div class="ex-l ex-ofc-l"><ul class="dc-list" data-o="list"><li></li><li></li><li></li><li></li></ul></div><div class="ex-r ex-ofc-r">${chartHTML()}</div></div>`,
    })
      .replace(' data-split="words"', "")
      .replace(
        /<\/div>$/,
        `<svg class="fcursor" viewBox="0 0 36 36" aria-hidden="true"><path d="M5 3 L5 28 L11 22 L16 33 L20 31 L15 20 L24 20 Z" fill="#fff" stroke="#0e2841" stroke-width="2.5" stroke-linejoin="round"/></svg></div>`,
      );

  E.office = function (api) {
    const root = api.el,
      slide = root.querySelector(".ex-office"),
      q = (s) => slide.querySelector(s),
      lis = [...slide.querySelectorAll("[data-o=list] li")],
      title = q(".dc-title"),
      cur = q(".fcursor");
    const ctl = { k: 0, cx: 40, cy: 780 };
    const scale = () => slide.getBoundingClientRect().width / 1600;
    const rel = (el) => {
      const r = el.getBoundingClientRect(),
        b = slide.getBoundingClientRect(),
        s = scale();
      return {
        x: (r.left - b.left) / s,
        y: (r.top - b.top) / s,
        w: r.width / s,
        h: r.height / s,
      };
    };
    ctl.plot = (k, axis, legend, ctitle) => {
      ctl.k = k;
      if (axis)
        q(".ofc-xlab").innerHTML = axis
          .map(
            (a, i) =>
              `<text class="dc-label" x="${PLOT.x0 + (i / (axis.length - 1)) * (PLOT.x1 - PLOT.x0)}" y="${PLOT.yb + 44}" text-anchor="middle">${a}</text>`,
          )
          .join("");
      if (!q(".ofc-grid").innerHTML) {
        const six = [0, 1, 2, 3, 4, 5];
        q(".ofc-grid").innerHTML = six
          .map(
            (i) =>
              `<line x1="${PLOT.x0}" x2="${PLOT.x1}" y1="${PLOT.yb - i * 66}" y2="${PLOT.yb - i * 66}" stroke="#c9d4de" stroke-width="2"/>`,
          )
          .join("");
        q(".ofc-ylab").innerHTML = six
          .map(
            (i) =>
              `<text class="dc-label" x="${PLOT.x0 - 14}" y="${PLOT.yb - i * 66 + 11}" text-anchor="end">${i * 20}</text>`,
          )
          .join("");
      }
      if (legend != null) q("[data-o=legend]").textContent = legend;
      if (ctitle != null) q("[data-o=ctitle]").textContent = ctitle;
      let p = "";
      for (let i = 0; i <= 70; i++) {
        const x = i / 70,
          y =
            (1 - k) * (0.05 + 0.75 * x) +
            k * (0.02 + (2.4 * (Math.exp(4 * x) - 1)) / (Math.exp(4) - 1));
        p += `${PLOT.x0 + x * (PLOT.x1 - PLOT.x0)},${PLOT.yb - Math.min(y, 1.02) * PLOT.h} `;
      }
      q(".ofc-ln").setAttribute("points", p);
    };
    ctl.set = (st) => {
      putTitle(title, st.title);
      lis.forEach((l, i) => {
        l.textContent = st.bullets[i] || "";
        l.style.visibility = st.bullets[i] ? "visible" : "hidden";
      });
      ctl.plot(st.k, st.axis, st.legend, st.ctitle);
      slide.classList.toggle("blank", !!st.blank);
      slide.classList.remove("shake");
      cur.style.opacity = 0;
      ctl.deselect();
    };
    ctl.cursor = async (el, ms = 900, dx = 0.9, dy = 0.6) => {
      const r = rel(el);
      cur.style.opacity = 1;
      const sx = ctl.cx,
        sy = ctl.cy,
        tx = r.x + r.w * dx,
        ty = r.y + r.h * dy;
      await X.tween(ms, (p) => {
        ctl.cx = lerp(sx, tx, p);
        ctl.cy = lerp(sy, ty, p) - Math.sin(p * Math.PI) * 40;
        cur.style.left = ctl.cx + "px";
        cur.style.top = ctl.cy + "px";
      });
      ctl.cy = ty;
    };
    ctl.select = (el) => {
      const r = rel(el);
      let s = q(".sel");
      if (!s) {
        s = document.createElement("div");
        s.className = "sel";
        s.setAttribute("aria-hidden", "true");
        slide.appendChild(s);
      }
      Object.assign(s.style, {
        left: r.x - 10 + "px",
        top: r.y - 4 + "px",
        width: r.w + 20 + "px",
        height: r.h + 8 + "px",
        display: "block",
      });
    };
    ctl.deselect = () => {
      const s = q(".sel");
      if (s) s.style.display = "none";
    };
    /* type `text` into el, deleting back to the common prefix first */
    ctl.type = async (el, text, del = 22, tp = 42) => {
      const old = el.textContent,
        isT = el === title,
        put = (s) => (isT ? putTitle(el, s, text) : (el.textContent = s));
      let p = 0;
      while (p < old.length && p < text.length && old[p] === text[p]) p++;
      for (let i = old.length; i > p; i--) {
        put(old.slice(0, i - 1));
        await X.sleep(del);
      }
      for (let i = p; i < text.length; i++) {
        put(text.slice(0, i + 1));
        await X.sleep(tp);
      }
    };
    ctl.bend = (to, ms) => {
      const from = ctl.k;
      return X.tween(ms, (p) => ctl.plot(lerp(from, to, p)), ease.io2);
    };
    ctl.shake = () => {
      slide.classList.remove("shake");
      void slide.offsetWidth;
      slide.classList.add("shake");
    };
    Object.assign(ctl, { title, lis, slide, root });
    return ctl;
  };

  async function animate(api, o, from, to) {
    const tok = (o.tok = (o.tok || 0) + 1),
      ok = () => o.tok === tok && api.el.classList.contains("active");
    const alive = async (fn) => {
      if (ok()) await fn();
    };
    if (to.axis !== from.axis || to.k !== from.k) {
      o.plot(from.k, to.axis, to.legend, to.ctitle);
      o.bend(to.k, 1900);
    }
    if (!to.blank && to.title !== from.title && to.title)
      await alive(async () => {
        await o.cursor(o.title, 900, 0.95, 0.5);
        o.select(o.title);
        await X.sleep(250);
        await o.type(o.title, to.title);
        await X.sleep(200);
        o.deselect();
      });
    for (let i = 0; i < 4; i++)
      if (to.bullets[i] !== from.bullets[i])
        await alive(async () => {
          const li = o.lis[i];
          li.style.visibility = "visible";
          await o.cursor(li, 700, 0.96, 0.5);
          o.select(li);
          await X.sleep(220);
          await o.type(li, to.bullets[i]);
          await X.sleep(160);
          o.deselect();
        });
    if (to.shake && ok()) o.shake();
    if (to.blank && ok()) {
      o.slide.classList.add("blank");
      o.title.textContent = "";
      await X.sleep(700);
      if (ok()) await o.type(o.title, to.title, 20, 90);
    }
    if (ok()) o.slide.querySelector(".fcursor").style.opacity = 0;
  }

  E.officeBeat = (id, states, extra) => ({
    id,
    steps: states.length - 1,
    ...extra,
    on: {
      enter(api, s) {
        const o = (api.beat.o = E.office(api));
        o.set(states[s]);
        api.beat.cur = states[s];
        if (extra.auto && s === 0 && !X.quick(api))
          api.after(1800, async () => {
            await animate(api, o, states[0], extra.auto);
            if (o.tok && api.el.classList.contains("active"))
              api.beat.cur = extra.auto;
          });
      },
      step(api, s, dir) {
        /* a fast clicker can step before enter has run */
        const o = api.beat.o || (api.beat.o = E.office(api)),
          from = api.beat.cur ?? states[Math.max(0, s - dir)];
        api.beat.cur = states[s];
        o.tok = (o.tok || 0) + 1;
        if (dir > 0 && !X.quick(api)) animate(api, o, from, states[s]);
        else o.set(states[s]);
      },
      leave(api) {
        if (api.beat.o) api.beat.o.tok = (api.beat.o.tok || 0) + 1;
        api.beat.cur = null;
      },
    },
  });
})();

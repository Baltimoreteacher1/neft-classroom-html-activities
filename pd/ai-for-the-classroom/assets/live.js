/* Live moments: interactive game slides for the PD decks. Everything advances on the clicker / arrow keys,
   so the room answers with hands and fingers, and nobody needs a device or an account.
   Load after engine.js, district.js and pd-kit.js and before a deck file. Each deck places the slides itself. */
(function () {
  const E = window.Engine;
  const LIVE = (window.LIVE = {});

  /* ---------- markup helpers ---------- */
  LIVE.at = (n, fx, until) =>
    `data-at="${n}" data-fx="${fx || "rise"}"${until != null ? ` data-until="${until}"` : ""}`;
  /* A live slide on the template. o: { kicker, title, sub, body, cls }. In `title`, wrap the blue part in <em>. */
  LIVE.slide = (o) =>
    `<div class="dc-slide live ${o.cls || ""}">` +
    `<div class="live-top dc-label in"><b class="dc-pill live-pill"><i></i>LIVE</b><span>${o.kicker}</span></div>` +
    `<h1 class="dc-title" data-split="words">${o.title}</h1>` +
    (o.sub ? `<p class="dc-sub dc-min in" style="--d:.45s">${o.sub}</p>` : "") +
    `<div class="dc-body">${o.body || ""}</div></div>`;
  const ICON = {
    hand: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 22V9a2.5 2.5 0 015 0v10M19 18V6.5a2.5 2.5 0 015 0V18M24 18V9a2.5 2.5 0 015 0v13c0 7-4.5 12-10.5 12S9 30 7 25l-1.6-4.4a2.5 2.5 0 014.6-1.9L14 25" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 18l7-12c2.4 0 3.6 1.5 3.2 4L21.6 16H31a3 3 0 013 3.4l-1.8 11A3.5 3.5 0 0128.7 33H12zM5 18h7v15H5z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    talk: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 9h22v15H15l-7 6v-6H6zM30 15h4v13h-3v5l-6-5h-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>',
  };
  /* room-response bar: how the room answers, so nobody needs a device */
  LIVE.ask = (label, html, at, icon) =>
    `<div class="ask dc-min" ${at != null ? LIVE.at(at, "pop") : ""}>${ICON[icon || "hand"]}<b>${label}</b><span>${html}</span></div>`;
  /* verdict stamp: cls ok | no | mid | ai. Position it with `style` inside a position:relative parent. */
  LIVE.stamp = (cls, text, sub, style, at, until) =>
    `<div class="stamp ${cls}" style="${style || ""}" ${LIVE.at(at, "stamp", until)}>${text}${sub ? `<small>${sub}</small>` : ""}</div>`;

  /* ---------- behaviour: typewriter + step marks ---------- */
  const atOf = (el) => {
    const h = el.closest("[data-at]");
    return Math.max(+(el.dataset.at || 0), h ? +h.dataset.at : 0);
  };
  function sync(root, s, animate) {
    E.$$("[data-type]", root).forEach((el) => {
      if (el._full == null) {
        el._full = el.textContent;
        el.textContent = "";
        el._state = "empty";
      }
      const want = s >= +(el.dataset.type || atOf(el));
      if (!want) {
        cancelAnimationFrame(el._raf);
        el.textContent = "";
        el._state = "empty";
        el.classList.remove("typing");
        wc(el, 0);
        return;
      }
      if (el._state !== "empty") return;
      if (!animate || E.reduced) {
        el.textContent = el._full;
        el._state = "done";
        wc(el, el._full.length);
        return;
      }
      el._state = "typing";
      el.classList.add("typing");
      const cps = +(el.dataset.cps || 70),
        t0 = performance.now() + +(el.dataset.delay || 0.35) * 1000;
      const tick = (now) => {
        const n = Math.max(
          0,
          Math.min(el._full.length, Math.floor(((now - t0) / 1000) * cps)),
        );
        el.textContent = el._full.slice(0, n);
        wc(el, n);
        if (n < el._full.length) el._raf = requestAnimationFrame(tick);
        else {
          el._state = "done";
          el.classList.remove("typing");
        }
      };
      el._raf = requestAnimationFrame(tick);
    });
    E.$$("[data-mark]", root).forEach((el) =>
      el.classList.toggle("mk", s >= +el.dataset.mark),
    );
  }
  /* live word counter for a typed element: <span data-wc-of="id"> */
  function wc(el, n) {
    if (!el.id) return;
    const out = document.querySelector(`[data-wc-of="${el.id}"]`);
    if (out) {
      const t = el._full.slice(0, n).trim();
      out.textContent = t ? t.split(/\s+/).length : 0;
    }
  }
  function stop(root) {
    E.$$("[data-type]", root).forEach((el) => {
      cancelAnimationFrame(el._raf);
      if (el._state === "typing") {
        el.textContent = el._full;
        el._state = "done";
        el.classList.remove("typing");
      }
    });
  }

  /* A live slide: a PD beat with typewriter + mark behaviour wired in. */
  LIVE.beat = (o) => {
    const b = window.PD.beat(Object.assign({}, o));
    const user = b.on || {};
    b.on = {
      enter(api, s, dir) {
        sync(api.el, s, false);
        user.enter && user.enter(api, s, dir);
      },
      step(api, s, dir) {
        sync(api.el, s, dir > 0);
        user.step && user.step(api, s, dir);
      },
      leave(api) {
        stop(api.el);
        user.leave && user.leave(api);
      },
    };
    return b;
  };
})();

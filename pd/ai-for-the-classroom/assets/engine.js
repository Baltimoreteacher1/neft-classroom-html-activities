/* Keynote engine: beats + steps, world canvases with cinematic transitions, autoplay, notes, overview, timers. No dependencies. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (c, t, l, dt) => lerp(c, t, 1 - Math.exp(-l * dt));
  const ease = {
    io3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    io2: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    out3: (t) => 1 - Math.pow(1 - t, 3),
    out5: (t) => 1 - Math.pow(1 - t, 5),
    in3: (t) => t * t * t,
    in5: (t) => Math.pow(t, 5),
    back: (t) => {
      const c = 1.70158;
      return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
    },
    expo: (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
  };
  const rng = (seed) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const E = (window.Engine = {
    worlds: {},
    /* change listeners: fn(beat, step, index) after every move; cd hooks: fn(ringEl) on every ring redraw */
    listen: [],
    cdHooks: [],
    get reduced() { return RM.matches; },
    $,
    $$,
    clamp,
    lerp,
    damp,
    ease,
    rng,
  });

  /* value noise (cheap, smooth) for worlds */
  E.cue = (tbl, beat, step) => {
    if (!beat) return undefined;
    for (let i = step; i >= 0; i--) { const q = tbl[beat.id + ':' + i]; if (q !== undefined) return q; }
    return undefined;
  };
  E.noise = (() => {
    const r = rng(7),
      P = new Float32Array(512);
    for (let i = 0; i < 512; i++) P[i] = r();
    const f = (t) => t * t * (3 - 2 * t);
    return (x, y = 0) => {
      const xi = Math.floor(x),
        yi = Math.floor(y),
        xf = x - xi,
        yf = y - yi,
        a = P[(xi & 255) + P[yi & 255]],
        b = P[((xi + 1) & 255) + P[yi & 255]],
        c = P[(xi & 255) + P[(yi + 1) & 255]],
        d = P[((xi + 1) & 255) + P[(yi + 1) & 255]];
      return lerp(lerp(a, c, f(yf)), lerp(b, d, f(yf)), f(xf));
    };
  })();

  E.world = (name, def) => {
    E.worlds[name] = Object.assign(
      {
        name,
        T: 0,
        bt: 0,
        stepT: 0,
        step: 0,
        beat: null,
        hud: "light",
        grain: 0.07,
        vig: 0.35,
        dpr: 2,
        enter() {},
        draw() {},
        leave() {},
        onStep() {},
      },
      def,
    );
  };

  E.count = (el, o = {}) => {
    const to = +(o.to ?? el.dataset.count),
      from = +(o.from ?? el.dataset.from ?? 0),
      dur = +(o.dur ?? el.dataset.dur ?? 1.8) * 1000,
      pre = el.dataset.pre || "",
      suf = el.dataset.suf || "",
      dec = +(el.dataset.dec || 0);
    const t0 = performance.now() - (E.reduced ? dur : 0);
    cancelAnimationFrame(el._cf);
    const f = (now) => {
      const p = clamp((now - t0) / dur, 0, 1),
        v = lerp(from, to, ease.out5(p));
      el.textContent =
        pre +
        v.toLocaleString("en-US", {
          minimumFractionDigits: dec,
          maximumFractionDigits: dec,
        }) +
        suf;
      if (p < 1) el._cf = requestAnimationFrame(f);
    };
    el._cf = requestAnimationFrame(f);
  };

  function split(el, mode) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
      nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    let i = 0;
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) {
          frag.appendChild(document.createTextNode(" "));
          return;
        }
        if (mode === "chars") {
          const wr = document.createElement("span");
          wr.className = "wd";
          [...p].forEach((ch) => {
            const s = document.createElement("span");
            s.className = "w";
            s.textContent = ch;
            s.style.setProperty("--i", i++);
            wr.appendChild(s);
          });
          frag.appendChild(wr);
        } else {
          const s = document.createElement("span");
          s.className = "w";
          s.textContent = p;
          s.style.setProperty("--i", i++);
          frag.appendChild(s);
        }
      });
      n.parentNode.replaceChild(frag, n);
    });
  }

  /* ---------- transitions between worlds ---------- */
  const TX = {
    cut: (p, A) => {
      A.style.opacity = 1;
    },
    dissolve: (p, A) => {
      A.style.opacity = ease.io2(p);
    },
    iris: (p, A, B, w, h) => {
      A.style.opacity = 1;
      A.style.clipPath = `circle(${ease.io3(p) * Math.hypot(w, h) * 0.53}px at 50% 50%)`;
    },
    wipe: (p, A) => {
      A.style.opacity = 1;
      A.style.clipPath = `inset(0 ${(1 - ease.io3(p)) * 100}% 0 0)`;
    },
    wipeup: (p, A) => {
      A.style.opacity = 1;
      A.style.clipPath = `inset(${(1 - ease.io3(p)) * 100}% 0 0 0)`;
    },
    zoom: (p, A, B) => {
      const e = ease.io3(p);
      B.style.scale = 1 + e * 1.1;
      B.style.opacity = 1 - clamp(e * 1.4, 0, 1);
      B.style.filter = `blur(${e * 14}px)`;
      A.style.opacity = clamp(e * 1.6 - 0.3, 0, 1);
      A.style.scale = 0.72 + 0.28 * e;
      A.style.filter = `blur(${(1 - e) * 14}px)`;
    },
    flash: (p, A, B, w, h, F) => {
      A.style.opacity = p > 0.42 ? 1 : 0;
      F.style.opacity =
        p < 0.42 ? ease.in3(p / 0.42) : 1 - ease.out3((p - 0.42) / 0.58);
    },
    glitch: (p, A) => {
      const on = Math.random() < 0.3 + p * 0.6;
      A.style.opacity = on ? 1 : 0.0;
      A.style.translate =
        on && p < 0.85 ? `${(Math.random() - 0.5) * 60}px 0` : "0 0";
      const a = Math.random() * 60,
        b = a + 5 + Math.random() * 30;
      A.style.clipPath =
        p < 0.85 && Math.random() < 0.7
          ? `inset(${a}% 0 ${100 - b}% 0)`
          : "none";
      if (p > 0.85) A.style.opacity = 1;
    },
    push: (p, A, B, w) => {
      const e = ease.io3(p);
      A.style.opacity = 1;
      A.style.translate = `${(1 - e) * w}px 0`;
      B.style.translate = `${-e * w * 0.35}px 0`;
      B.style.filter = `brightness(${1 - e * 0.35})`;
    },
    doors: (p, A) => {
      const e = ease.io3(p) * 50;
      A.style.opacity = 1;
      A.style.clipPath = `inset(0 ${50 - e}% 0 ${50 - e}%)`;
    },
    diag: (p, A, B, w, h) => {
      const e = ease.io3(p) * 2.1;
      A.style.opacity = 1;
      A.style.clipPath = `polygon(0 0, ${e * 100}% 0, ${(e - 0.6) * 100}% 100%, 0 100%)`;
    },
    corner: (p, A, B, w, h) => {
      A.style.opacity = 1;
      A.style.clipPath = `circle(${ease.io3(p) * Math.hypot(w, h) * 1.02}px at 0% 100%)`;
    },
    blinds: (p, A, B, w, h) => {
      const n = 12,
        sw = w / n,
        e = ease.io3(p);
      let d = "";
      for (let i = 0; i < n; i++)
        d += `M${i * sw} 0h${sw * e}v${h}h${-sw * e}z`;
      A.style.opacity = 1;
      A.style.clipPath = `path('${d}')`;
    },
  };


  /* optional synthesized sound: press M. Drone follows deck progress; whoosh on world changes. Off by default. */
  const SFX = (E.sfx = { ctx: null, on: false,
    init() {
      if (this.ctx) return; const C = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
      const m = (this.master = C.createGain()); m.gain.value = 0; m.connect(C.destination);
      const lp = (this.lp = C.createBiquadFilter()); lp.type = "lowpass"; lp.frequency.value = 320; lp.Q.value = 4; lp.connect(m);
      this.osc = [[55, "sawtooth", 0.16], [55.4, "sawtooth", 0.16], [82.5, "sine", 0.3], [110.2, "triangle", 0.12]].map(([f, t, g]) => { const o = C.createOscillator(), n = C.createGain(); o.type = t; o.frequency.value = f; n.gain.value = g; o.connect(n); n.connect(lp); o.start(); return o; });
      const len = C.sampleRate * 1.5, buf = C.createBuffer(1, len, C.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = buf;
    },
    toggle() { this.init(); this.ctx.resume(); this.on = !this.on; this.master.gain.cancelScheduledValues(0); this.master.gain.linearRampToValueAtTime(this.on ? 0.55 : 0, this.ctx.currentTime + 1.2); return this.on; },
    progress(p) { if (!this.on) return; const t = this.ctx.currentTime; this.lp.frequency.linearRampToValueAtTime(260 + p * 2600, t + 2.5); this.osc.forEach((o, i) => o.frequency.linearRampToValueAtTime([55, 55.4, 82.5, 110.2][i] * Math.pow(2, p * 1.6), t + 2.5)); },
    whoosh() { if (!this.on) return; const C = this.ctx, t = C.currentTime, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noise; f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5200, t + 1.1); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3); s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + 1.4); },
  });

  /* ---------- boot ---------- */
  E.deck = (cfg) => {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", () => boot(cfg));
    else boot(cfg);
  };

  function boot(cfg) {
    E.cfg = cfg;
    document.title = cfg.title || document.title;
    const stage = document.createElement("div");
    stage.id = "stage";
    stage.innerHTML = `<canvas class="bg" id="cB"></canvas><canvas class="bg" id="cA"></canvas><div id="vig"></div><div id="grain"></div><div id="view"></div><div id="flash"></div>
  <div id="hud"><div id="prog"><i></i></div><div id="hl">${cfg.hint || "arrow keys to move  ·  A autoplay  ·  N notes  ·  O overview  ·  H help"}</div><div id="auto"><b></b>autoplay</div><div id="hr"><span id="hn"></span><span id="hc"></span></div></div>
  <div id="notes"></div><div id="over"><ol></ol></div><div id="help"></div><div id="black"></div>`;
    document.body.appendChild(stage);
    stage.classList.add("idle"); /* slide counter + clock stay hidden until the presenter moves the mouse */
    const view = $("#view"),
      cA = $("#cA"),
      cB = $("#cB"),
      ctxA = cA.getContext("2d"),
      ctxB = cB.getContext("2d"),
      flash = $("#flash");
    const beats = cfg.beats.map((b, i) => {
      const el = document.createElement("section");
      el.className = "beat";
      el.dataset.id = b.id;
      el.innerHTML = b.html || "";
      if (b.color) el.style.setProperty("--bc", b.color);
      view.appendChild(el);
      return Object.assign(
        {
          steps: 0,
          tx: "dissolve",
          txd: 1.2,
          dur: 6000,
          notes: "",
          on: {},
          i,
          el,
          timers: [],
          split: false,
        },
        b,
      );
    });
    const state = {
      i: -1,
      s: 0,
      auto: false,
      autoT: 0,
      W: 0,
      H: 0,
      dpr: 1,
      tr: null,
      cw: null,
      notesOn: false,
      t0: performance.now(),
    };
    E.state = state;
    E.beats = beats;

    function resize() {
      const w = innerWidth,
        h = innerHeight,
        dpr = Math.min(devicePixelRatio || 1, state.dprCap || 2);
      state.W = w;
      state.H = h;
      state.dpr = dpr;
      [cA, cB].forEach((c) => {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      });
      document.documentElement.style.setProperty(
        "--s",
        Math.min(w / 1920, h / 1080),
      );
      Object.values(E.worlds).forEach(
        (wd) => wd.inited && wd.resize && wd.resize(1920, 1080, dpr),
      );
    }
    addEventListener("resize", resize);
    resize();

    /* world lifecycle */
    const initW = (wd) => {
      if (!wd.inited) {
        wd.inited = true;
        wd.init && wd.init(1920, 1080);
        wd.resize && wd.resize(1920, 1080, state.dpr);
      }
    };
    const applyWorldTheme = (wd) => {
      stage.style.setProperty("--hud", wd.hud === "dark" ? "#14161c" : "#fff");
      stage.style.setProperty("--grain", wd.grain);
      stage.style.setProperty("--vig", wd.vig);
    };
    function setWorld(name, tx, dur, beat, step) {
      const wd = E.worlds[name];
      if (!wd) {
        console.warn("missing world", name);
        return;
      }
      const old = state.cw;
      initW(wd);
      if (old === wd) {
        wd.beat = beat;
        return;
      }
      finishTx();
      wd.T = 0;
      wd.bt = 0;
      wd.stepT = 0;
      wd.beat = beat;
      wd.step = step;
      wd.enter(1920, 1080, beat, step);
      state.cw = wd;
      applyWorldTheme(wd);
      if (old && tx !== "none") {
        const rm = E.reduced;
        state.tr = {
          old,
          type: rm ? "dissolve" : TX[tx] ? tx : "dissolve",
          dur: (rm ? Math.min(dur, 0.5) : dur) * 1000,
          t0: performance.now(),
        };
        cB.style.display = "block";
        cB.style.opacity = 1;
        cA.style.opacity = 0;
      } else if (old) old.leave();
    }
    function finishTx() {
      const t = state.tr;
      if (!t) return;
      t.old.leave();
      state.tr = null;
      cB.style.display = "none";
      ["opacity", "clipPath", "scale", "filter", "translate"].forEach((k) => {
        cA.style[k] = "";
        cB.style[k] = "";
      });
      flash.style.opacity = 0;
    }
    function tick(wd, ctx, dt) {
      wd.T += dt;
      wd.bt += dt;
      wd.stepT += dt;
      /* Worlds draw in the same 1920x1080 frame as the text layer (letterboxed), so graphics and type
         stay aligned at any window shape. Margins outside the frame are filled by stretching the frame edge. */
      const sc = Math.min(state.W / 1920, state.H / 1080), fx = (state.W / sc - 1920) / 2, fy = (state.H / sc - 1080) / 2, k = state.dpr * sc;
      ctx.setTransform(k, 0, 0, k, k * fx, k * fy);
      wd.draw(ctx, 1920, 1080, {
        t: wd.T,
        dt,
        bt: wd.bt,
        stepT: wd.stepT,
        step: wd.step,
        beat: wd.beat,
        dpr: state.dpr,
        vw: state.W / sc,
        vh: state.H / sc,
        fx,
        fy,
      });
      const cv = ctx.canvas, CW = cv.width, CH = cv.height, X0 = Math.round(k * fx), Y0 = Math.round(k * fy), FW = Math.round(k * 1920), FH = Math.round(k * 1080);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const mR = CW - X0 - FW, mB = CH - Y0 - FH;
      if (wd.fullBleed) return;
      if (X0 > 1) ctx.drawImage(cv, X0, 0, 1, CH, 0, 0, X0, CH);
      if (mR > 1) ctx.drawImage(cv, X0 + FW - 1, 0, 1, CH, X0 + FW, 0, mR, CH);
      if (Y0 > 1) ctx.drawImage(cv, 0, Y0, CW, 1, 0, 0, CW, Y0);
      if (mB > 1) ctx.drawImage(cv, 0, Y0 + FH - 1, CW, 1, 0, Y0 + FH, CW, mB);
    }
    let last = performance.now(),
      slow = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (dt > 0.026) {
        if (++slow > 90 && state.dpr > 1) {
          state.dprCap = 1;
          resize();
          slow = 0;
        }
      } else slow = Math.max(0, slow - 1);
      const wdt = E.reduced ? dt * 0.25 : dt;
      if (state.cw) tick(state.cw, ctxA, wdt);
      const t = state.tr;
      if (t) {
        tick(t.old, ctxB, wdt);
        const p = clamp((now - t.t0) / t.dur, 0, 1);
        TX[t.type](p, cA, cB, state.W, state.H, flash);
        if (p >= 1) finishTx();
      }
      tickTimers(dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    /* beat lifecycle */
    const api = (b) => ({
      beat: b,
      el: b.el,
      $: (s) => $(s, b.el),
      $$: (s) => $$(s, b.el),
      next,
      prev,
      after(ms, fn) {
        const id = setTimeout(fn, ms);
        b.timers.push(id);
        return id;
      },
      tl(list) {
        list.forEach(([ms, fn]) => this.after(ms, fn));
      },
      on(sel, cls = "on") {
        $$(sel, b.el).forEach((e) => e.classList.add(cls));
      },
      off(sel, cls = "on") {
        $$(sel, b.el).forEach((e) => e.classList.remove(cls));
      },
    });
    function applySteps(b, s, instant) {
      if (instant) b.el.classList.add("instant");
      $$("[data-at]", b.el).forEach((el) => {
        const at = +el.dataset.at,
          un = el.dataset.until != null ? +el.dataset.until : Infinity,
          on = s >= at && s < un,
          was = el.classList.contains("on");
        el.classList.toggle("on", on);
        if (on && !was)
          $$("[data-count]", el)
            .concat(el.dataset.count != null ? [el] : [])
            .forEach((c) => E.count(c));
      });
      if (instant)
        requestAnimationFrame(() =>
          requestAnimationFrame(() => b.el.classList.remove("instant")),
        );
    }
    function enterBeat(b, s, dir, instant) {
      if (!b.split) {
        $$("[data-split]", b.el).forEach((el) => split(el, el.dataset.split));
        b.split = true;
      }
      b.el.classList.remove("leaving");
      if (b.din && !instant && !E.reduced) {
        b.el.classList.remove("din-" + b.din);
        void b.el.offsetWidth;
        b.el.classList.add("din-" + b.din);
      }
      b.el.classList.add("active");
      b.el.style.setProperty("--vis", 1);
      $$("[data-count]:not([data-at])", b.el).forEach((c) =>
        E.count(c, { dur: +(c.dataset.dur || 1.8) }),
      );
      applySteps(b, s, instant);
      initCd(b);
      b.on.enter && b.on.enter(api(b), s, dir);
    }
    function leaveBeat(b) {
      b.timers.forEach(clearTimeout);
      b.timers = [];
      b.on.leave && b.on.leave(api(b));
      b.el.classList.remove("active");
      if (b.din) b.el.classList.remove("din-" + b.din);
      b.el.classList.add("leaving");
      const el = b.el;
      setTimeout(() => {
        if (state.i !== b.i) el.classList.remove("leaving");
      }, 560);
    }
    function go(i, s = 0, dir = 1, instant = false) {
      i = clamp(i, 0, beats.length - 1);
      s = clamp(s, 0, beats[i].steps);
      if (i === state.i && s === state.s) return;
      const b = beats[i],
        pb = beats[state.i];
      if (i !== state.i) {
        if (pb) leaveBeat(pb);
        state.i = i;
        state.s = s;
        E.sfx.progress(i / Math.max(1, beats.length - 1));
      if (pb && b.world !== pb.world) E.sfx.whoosh();
      setWorld(b.world, pb && !instant ? b.tx : "none", b.txd, b, s);
        const w = state.cw;
        w.bt = 0;
        w.beat = b;
        w.step = s;
        w.stepT = 0;
        b.el.style.zIndex = 2;
        /* a held arrow key moves on before this fires: never light up a slide the presenter has already left */
        const turn = (state.turn = (state.turn || 0) + 1);
        setTimeout(
          () => state.turn === turn && enterBeat(b, state.s, dir, instant),
          pb && !instant ? 220 : 0,
        );
      } else {
        state.s = s;
        const w = state.cw;
        w.step = s;
        w.stepT = 0;
        applySteps(b, s, false);
        b.on.step && b.on.step(api(b), s, dir);
        w.onStep(s, b, dir);
      }
      hud();
      E.listen.forEach((f) => f(b, s, i));
      if (state.notesOn) renderNotes();
      const hash = "#" + b.id + (s ? "-" + (s + 1) : "");
      if (location.hash !== hash) history.replaceState(null, "", hash);
      if (state.auto) schedAuto();
    }
    function next() {
      const b = beats[state.i];
      if (state.s < b.steps) go(state.i, state.s + 1, 1);
      else go(state.i + 1, 0, 1);
    }
    function prev() {
      const b = beats[state.i];
      if (state.s > 0) go(state.i, state.s - 1, -1);
      else if (state.i > 0)
        go(state.i - 1, beats[state.i - 1].steps, -1, false);
    }
    E.next = next;
    E.prev = prev;
    E.go = go;

    /* HUD */
    const pad = (n) => String(n).padStart(2, "0");
    function hud() {
      const b = beats[state.i],
        n = beats.length;
      $("#prog i").style.width =
        ((state.i + state.s / (b.steps + 1)) / (n - 1)) * 100 + "%";
      $("#hn").textContent = pad(state.i + 1) + " / " + pad(n);
      if ((cfg.hudLabel || b.hud) && !state.hlGone) {
        /* reserved */
      }
    }
    setInterval(() => {
      const s = Math.floor((performance.now() - state.t0) / 1000);
      $("#hc").textContent =
        pad(Math.floor(s / 3600)) +
        ":" +
        pad(Math.floor(s / 60) % 60) +
        ":" +
        pad(s % 60);
    }, 500);
    setTimeout(() => $("#hl").classList.add("gone"), 9000);

    /* notes + overview + help */
    function renderNotes() {
      const b = beats[state.i],
        nx = beats[state.i + 1];
      $("#notes").innerHTML =
        `<h4>${pad(state.i + 1)} · ${b.title || b.id}${b.steps ? ` · step ${state.s + 1}/${b.steps + 1}` : ""}</h4>` +
        (b.notes
          ? b.notes
              .split(/\n{2,}/)
              .map((p) => `<p>${p.replace(/</g, "&lt;")}</p>`)
              .join("")
          : '<p style="opacity:.5">No speaker notes for this slide.</p>') +
        (nx ? `<div class="nx">next → ${nx.title || nx.id}</div>` : "");
    }
    function toggle(id, key) {
      const e = $(id);
      const on = !e.classList.contains("on");
      e.classList.toggle("on", on);
      return on;
    }
    function buildOver() {
      $("#over ol").innerHTML = beats
        .map(
          (b, i) =>
            `<li data-i="${i}" style="--wc:${(E.worlds[b.world] && E.worlds[b.world].swatch) || "#888"}"><span>${b.title || b.id}</span><small>${pad(i + 1)}${b.steps ? " · " + (b.steps + 1) + " steps" : ""}</small></li>`,
        )
        .join("");
    }
    buildOver();
    $("#over").addEventListener("click", (e) => {
      const li = e.target.closest("li");
      if (li) {
        $("#over").classList.remove("on");
        go(+li.dataset.i, 0, 1, true);
      } else if (e.target.id === "over") $("#over").classList.remove("on");
    });
    $("#help").innerHTML = [
      ["→ ␣ ↓", "next"],
      ["←  ↑", "back"],
      ["P", "live room poll"],
      ["K", "live room word wall"],
      ["D", "draw on slide (C clear)"],
      ["L", "laser / spotlight"],
      ["R", "random table picker"],
      ["W", "quick turn & talk timer"],
      ["S", "interactive SFX on/off"],
      ["A", "autoplay"],
      ["N", "speaker notes"],
      ["O", "overview"],
      ["F", "fullscreen"],
      ["T", "start / pause build timer"],
      ["M", "ambient sound on / off"],
      ["B", "blackout"],
      ["Home End", "first / last"],
    ]
      .map(([k, v]) => `<b>${k}</b>${v}<br>`)
      .join("");

    /* timers (class .cd on a beat; press T) */
    function initCd(b) {
      $$(".cd", b.el).forEach((el) => {
        if (!el.dataset.ready) {
          el.dataset.ready = 1;
          const tot = +(el.dataset.min || 5) * 60;
          el._tot = tot;
          el._left = tot;
          el._run = false;
          el.innerHTML = `<svg viewBox="0 0 200 200"><circle class="bgc" cx="100" cy="100" r="90"/><circle class="fgc" cx="100" cy="100" r="90"/></svg><div class="cd-t"></div><div class="cd-h">press T to start</div>`;
        }
        drawCd(el);
      });
    }
    function drawCd(el) {
      const l = Math.max(0, Math.ceil(el._left));
      $(".cd-t", el).textContent = pad(Math.floor(l / 60)) + ":" + pad(l % 60);
      $(".fgc", el).style.strokeDashoffset = 565.5 * (1 - el._left / el._tot);
      $(".cd-h", el).textContent =
        el._left <= 0
          ? "time"
          : el._run
            ? "press T to pause"
            : el._left < el._tot
              ? "paused · T to resume"
              : "press T to start";
      E.cdHooks.forEach((f) => f(el));
    }
    function tickTimers(dt) {
      const b = beats[state.i];
      if (!b) return;
      $$(".cd", b.el).forEach((el) => {
        if (el._run && el._left > 0) {
          el._left -= dt;
          if (el._left <= 0) {
            el._left = 0;
            el._run = false;
          }
          drawCd(el);
        }
      });
    }
    function toggleTimer() {
      const b = beats[state.i];
      $$(".cd", b.el).forEach((el) => {
        el._run = !el._run && el._left > 0;
        drawCd(el);
      });
    }

    /* autoplay */
    function schedAuto() {
      clearTimeout(state.autoT);
      if (!state.auto) return;
      const b = beats[state.i],
        d = Array.isArray(b.dur)
          ? (b.dur[state.s] ?? b.dur[b.dur.length - 1])
          : b.dur;
      state.autoT = setTimeout(() => {
        if (state.i === beats.length - 1 && state.s === b.steps) {
          setAuto(false);
          return;
        }
        next();
      }, d);
    }
    function setAuto(on) {
      state.auto = on;
      $("#auto").classList.toggle("on", on);
      if (on) schedAuto();
      else clearTimeout(state.autoT);
    }

    /* input */
    addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key;
      if (["ArrowRight", "ArrowDown", " ", "PageDown", "Enter"].includes(k)) {
        e.preventDefault();
        $("#over").classList.remove("on");
        next();
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) {
        e.preventDefault();
        prev();
      } else if (k === "Home") go(0, 0, -1, true);
      else if (k === "End") go(beats.length - 1, 0, 1, true);
      else if (k === "a" || k === "A") setAuto(!state.auto);
      else if (k === "n" || k === "N") {
        state.notesOn = toggle("#notes");
        if (state.notesOn) renderNotes();
      } else if (k === "o" || k === "O") toggle("#over");
      else if (k === "h" || k === "H" || k === "?") toggle("#help");
      else if (k === "f" || k === "F") {
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen &&
            document.documentElement.requestFullscreen();
      } else if (k === "b" || k === "B" || k === ".")
        $("#black").classList.toggle("on");
      else if (k === "t" || k === "T") toggleTimer();
      else if (k === "m" || k === "M") { const on = E.sfx.toggle(); $("#hl").textContent = on ? "sound on · M to mute" : "sound off"; $("#hl").classList.remove("gone"); setTimeout(() => $("#hl").classList.add("gone"), 2500); }
      else if (k === "Escape") {
        $("#over").classList.remove("on");
        $("#help").classList.remove("on");
      }
    });
    stage.addEventListener("click", (e) => {
      if (e.target.closest("#notes,#over,#help,#ix-root,.ix,.ix-tok,.cd,button,input,select,label,.ix-clue,.ix-col,.ix-row,.rd")) return;
      e.shiftKey ? prev() : next();
    });
    let tx0 = null;
    stage.addEventListener(
      "touchstart",
      (e) => {
        tx0 = e.touches[0].clientX;
      },
      { passive: true },
    );
    stage.addEventListener("touchend", (e) => {
      if (tx0 == null) return;
      const dx = e.changedTouches[0].clientX - tx0;
      tx0 = null;
      if (Math.abs(dx) > 50) dx < 0 ? next() : prev();
    });
    let idle;
    addEventListener("mousemove", () => {
      stage.classList.remove("idle");
      clearTimeout(idle);
      idle = setTimeout(() => stage.classList.add("idle"), 2400);
    });
    const fromHash = () => {
      const m = location.hash.slice(1).match(/^(.+?)(?:-(\d+))?$/);
      if (!m) return null;
      let i = beats.findIndex((b) => b.id === location.hash.slice(1));
      if (i >= 0) return [i, 0];
      i = beats.findIndex((b) => b.id === m[1]);
      return i >= 0 ? [i, (+m[2] || 1) - 1] : null;
    };
    addEventListener("hashchange", () => {
      const h = fromHash();
      if (h && (h[0] !== state.i || h[1] !== state.s)) go(h[0], h[1], 1, true);
    });

    const h0 = fromHash();
    go(h0 ? h0[0] : 0, h0 ? h0[1] : 0, 1, true);
    if (/[?&]auto/.test(location.search)) setAuto(true);
    E.setAuto = setAuto;
  }
})();

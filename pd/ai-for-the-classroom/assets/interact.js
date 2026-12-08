/* Interactive Presenter Toolkit (assets/interact.js)
   Works offline across all three decks (Keynote, Session 1, Session 2).
   Shortcuts:
     P = Live Room Pulse / Poll
     D = Draw / Annotate on current slide (C = clear, Z = undo)
     L = Laser pointer -> Stage spotlight -> Off (wheel/+/- resizes spotlight)
     R = Random Table / Voice Picker Spinner
     W = Floating Quick Turn & Talk Timer
     S = Toggle crisp UI sound effects (stamp, chime, swipe, bell)
   Zero-clutter: everything stays hidden until triggered or hovered at bottom edge. */
(function () {
  "use strict";
  const E = window.Engine;
  if (!E) return;

  /* ---------- Crisp Web Audio UI Sound Effects (separate from M ambient drone) ---------- */
  const UI_SFX = {
    ctx: null,
    on: true,
    ensure() {
      if (!this.on) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    play(type) {
      const C = this.ensure();
      if (!C) return;
      const t = C.currentTime;
      const tone = (freq, dur, wave, vol, endFreq) => {
        const o = C.createOscillator();
        const g = C.createGain();
        o.type = wave || "sine";
        o.frequency.setValueAtTime(freq, t);
        if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol || 0.14, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(C.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      };
      if (type === "pop") {
        tone(520, 0.09, "triangle", 0.11, 780);
      } else if (type === "stamp") {
        tone(160, 0.14, "triangle", 0.22, 58);
        tone(440, 0.07, "sine", 0.08, 220);
      } else if (type === "chime") {
        tone(659.25, 0.24, "sine", 0.13);
        setTimeout(() => {
          const C2 = this.ensure();
          if (!C2) return;
          const o = C2.createOscillator(), g = C2.createGain(), t2 = C2.currentTime;
          o.type = "sine"; o.frequency.setValueAtTime(880, t2);
          g.gain.setValueAtTime(0.0001, t2);
          g.gain.linearRampToValueAtTime(0.14, t2 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.32);
          o.connect(g); g.connect(C2.destination); o.start(t2); o.stop(t2 + 0.34);
        }, 70);
      } else if (type === "swipe") {
        tone(280, 0.11, "sawtooth", 0.06, 110);
      } else if (type === "tick") {
        tone(980, 0.035, "triangle", 0.08, 720);
      } else if (type === "win") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          setTimeout(() => {
            const C2 = this.ensure();
            if (!C2) return;
            const o = C2.createOscillator(), g = C2.createGain(), t2 = C2.currentTime;
            o.type = "triangle"; o.frequency.setValueAtTime(f, t2);
            g.gain.setValueAtTime(0.0001, t2);
            g.gain.linearRampToValueAtTime(0.12, t2 + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.38);
            o.connect(g); g.connect(C2.destination); o.start(t2); o.stop(t2 + 0.4);
          }, i * 75);
        });
      } else if (type === "bell") {
        [880, 1318.5, 1760].forEach((f, i) => {
          const o = C.createOscillator(), g = C.createGain();
          o.type = "sine"; o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.12 / (i + 1), t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + 1.15);
        });
      }
    },
  };

  const IX = (window.Interact = { sfx: UI_SFX });

  /* ---------- Boot after DOM ready ---------- */
  function init() {
    if (document.getElementById("ix-root")) return;
    const root = document.createElement("div");
    root.id = "ix-root";
    root.innerHTML = `
      <canvas id="ix-draw"></canvas>
      <div id="ix-spot"></div>
      <div id="ix-laser"></div>
      <div id="ix-toast"></div>

      <div id="ix-draw-bar">
        <span style="font-family:var(--mono);font-size:12px;opacity:.8">DRAW</span>
        <button class="sw on" data-col="#FDB71B" style="background:#FDB71B" title="BCPSS Gold"></button>
        <button class="sw" data-col="#FF5C6C" style="background:#FF5C6C" title="Coral Red"></button>
        <button class="sw" data-col="#42C1EA" style="background:#42C1EA" title="Sky Blue"></button>
        <button class="sw" data-col="#FFFFFF" style="background:#FFFFFF" title="White"></button>
        <button class="act" data-act="undo">Undo (Z)</button>
        <button class="act" data-act="clear">Clear (C)</button>
        <button class="act" data-act="close">Done (D)</button>
      </div>

      <div id="ix-wtimer">
        <div class="ix-wt-top">
          <span>Quick Timer</span>
          <button id="ix-wt-x" style="appearance:none;border:0;background:none;color:#fff;font-size:18px;cursor:pointer;line-height:1">×</button>
        </div>
        <div class="ix-wt-time" id="ix-wt-disp">02:00</div>
        <div class="ix-wt-row">
          <button data-sec="30">30s</button>
          <button data-sec="60">1m</button>
          <button data-sec="120">2m</button>
          <button data-sec="180">3m</button>
          <button data-sec="300">5m</button>
        </div>
        <div class="ix-wt-row">
          <button class="go" id="ix-wt-go">Start</button>
          <button id="ix-wt-plus">+30s</button>
          <button id="ix-wt-rst">Reset</button>
        </div>
      </div>

      <div class="ix-modal" id="ix-poll">
        <div class="ix-panel">
          <div class="ix-head">
            <h3><span class="ix-badge">Live Room Pulse</span> Quick Check-In</h3>
            <button class="ix-close" data-close="poll" aria-label="Close">×</button>
          </div>
          <div class="ix-tabs" id="ix-poll-tabs"></div>
          <p class="ix-poll-q" id="ix-poll-q"></p>
          <div class="ix-bars" id="ix-poll-bars"></div>
          <div class="ix-poll-ft">
            <span id="ix-poll-hint">Click any row (or press 1–4) as hands go up · Shift+click to subtract</span>
            <div style="display:flex;gap:10px;align-items:center">
              <span id="ix-poll-tot" style="color:#fdb71b;font-weight:700">0 responses</span>
              <button class="ix-btn sec" id="ix-poll-rst">Reset</button>
            </div>
          </div>
        </div>
      </div>

      <div class="ix-modal" id="ix-spin">
        <div class="ix-panel">
          <div class="ix-head">
            <h3><span class="ix-badge">Share-Out</span> Pick a Voice</h3>
            <button class="ix-close" data-close="spin" aria-label="Close">×</button>
          </div>
          <div class="ix-spin-stage">
            <div class="ix-spin-val" id="ix-spin-val">Ready to spin</div>
            <div class="ix-spin-sub" id="ix-spin-sub">Spin to pick the table or person who shares first.</div>
          </div>
          <div class="ix-spin-ctrls">
            <div class="ix-chips" id="ix-spin-mode">
              <button class="ix-chip on" data-mode="tables">Tables</button>
              <button class="ix-chip" data-mode="fun">Who goes first</button>
            </div>
            <div class="ix-chips" id="ix-spin-cnt">
              <span style="font:600 12px var(--mono);opacity:.7;margin-right:4px">Tables:</span>
              <button class="ix-chip" data-n="4">4</button>
              <button class="ix-chip on" data-n="6">6</button>
              <button class="ix-chip" data-n="8">8</button>
              <button class="ix-chip" data-n="10">10</button>
              <button class="ix-chip" data-n="12">12</button>
            </div>
            <button class="ix-btn" id="ix-spin-go">Spin Now</button>
          </div>
        </div>
      </div>

      <div class="ix-modal" id="ix-ww">
        <div class="ix-panel">
          <div class="ix-head">
            <h3><span class="ix-badge">Room Voices</span> Live Word Wall</h3>
            <button class="ix-close" data-close="ww" aria-label="Close">×</button>
          </div>
          <div class="ix-ww-chips" id="ix-ww-chips"><span style="opacity:.55;font:500 18px var(--sans)">Ask the room for one word. Type each one below and press Enter.</span></div>
          <form class="ix-ww-form" id="ix-ww-form">
            <input id="ix-ww-in" type="text" placeholder="Type a teacher’s word (e.g. Curious, Relieved, Ready)…" autocomplete="off" />
            <button type="submit" class="ix-btn">Add Word</button>
            <button type="button" class="ix-btn sec" id="ix-ww-clr">Clear</button>
          </form>
        </div>
      </div>

      <div id="ix-dock-zone">
        <div id="ix-dock" role="toolbar" aria-label="Presenter interactive tools">
          <button data-tool="poll" title="Live Room Poll (P)">Poll <kbd>P</kbd></button>
          <button data-tool="ww" title="Live Room Word Wall (K)">Words <kbd>K</kbd></button>
          <button data-tool="draw" title="Draw on slide (D)">Draw <kbd>D</kbd></button>
          <button data-tool="laser" title="Laser / Spotlight (L)">Spot <kbd>L</kbd></button>
          <button data-tool="spin" title="Random Table Picker (R)">Pick <kbd>R</kbd></button>
          <button data-tool="timer" title="Quick Turn & Talk Timer (W)">Timer <kbd>W</kbd></button>
          <div class="ix-sep"></div>
          <button data-tool="sfx" class="on" title="Interactive Sound Effects (S)">SFX <kbd>S</kbd></button>
          <button data-tool="notes" title="Speaker Notes (N)">Notes <kbd>N</kbd></button>
          <button data-tool="over" title="Slide Overview (O)">Grid <kbd>O</kbd></button>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const $ = (s) => root.querySelector(s);
    const $$ = (s) => [...root.querySelectorAll(s)];

    /* ---------- Toast helper ---------- */
    let toastT = null;
    function toast(msg) {
      const el = $("#ix-toast");
      el.textContent = msg;
      el.classList.add("on");
      clearTimeout(toastT);
      toastT = setTimeout(() => el.classList.remove("on"), 2100);
    }
    IX.toast = toast;

    /* ---------- 1. Live Room Poll (P) ---------- */
    const POLLS = [
      {
        id: "conf",
        label: "1–4 Confidence",
        q: "Where are you right now with using AI for classroom planning?",
        opts: [
          { k: "1", t: "Brand new — never tried it", c: "#42C1EA" },
          { k: "2", t: "Exploring — tried it a few times", c: "#5EF0A0" },
          { k: "3", t: "Capable — use it occasionally", c: "#FDB71B" },
          { k: "4", t: "Confident — use it regularly", c: "#FF7AA8" },
        ],
      },
      {
        id: "temp",
        label: "Room Vibe",
        q: "Which one sounds most like you walking into today\u2019s session?",
        opts: [
          { k: "1", t: "Excited & ready to build", c: "#5EF0A0" },
          { k: "2", t: "Curious, show me something real", c: "#42C1EA" },
          { k: "3", t: "Cautious — worried about privacy/rigor", c: "#FDB71B" },
          { k: "4", t: "Skeptical, and that\u2019s welcome here", c: "#FF7AA8" },
        ],
      },
      {
        id: "light",
        label: "Traffic Light",
        q: "Call the light for this classroom task — hands up:",
        opts: [
          { k: "1", t: "Red — AI Off (unaided thinking)", c: "#FF5C6C" },
          { k: "2", t: "Yellow — Ask First (named support)", c: "#FDB71B" },
          { k: "3", t: "Green — Assigned & Disclosed", c: "#5EF0A0" },
        ],
      },
      {
        id: "ab",
        label: "Quick A / B",
        q: "Room vote — Option A vs. Option B:",
        opts: [
          { k: "1", t: "Option A (one finger)", c: "#42C1EA" },
          { k: "2", t: "Option B (two fingers)", c: "#FDB71B" },
          { k: "3", t: "Unsure / Both", c: "#2575A9" },
        ],
      },
    ];
    let pollIdx = 0;
    const pollCounts = POLLS.map((p) => p.opts.map(() => 0));

    function renderPoll() {
      const p = POLLS[pollIdx];
      const cts = pollCounts[pollIdx];
      const tot = cts.reduce((a, b) => a + b, 0);
      $("#ix-poll-tabs").innerHTML = POLLS.map(
        (x, i) => `<button class="ix-tab ${i === pollIdx ? "on" : ""}" data-pi="${i}">${x.label}</button>`,
      ).join("");
      $("#ix-poll-q").textContent = p.q;
      $("#ix-poll-tot").textContent = `${tot} ${tot === 1 ? "response" : "responses"}`;
      $("#ix-poll-bars").innerHTML = p.opts
        .map((o, i) => {
          const pct = tot ? Math.round((cts[i] / tot) * 100) : 0;
          return `<div class="ix-bar-row" data-oi="${i}" style="--c:${o.c}">
            <div class="ix-bar-key">${o.k}</div>
            <div class="ix-bar-mid">
              <div class="ix-bar-lbl"><span>${o.t}</span></div>
              <div class="ix-bar-track"><div class="ix-bar-fill" style="width:${pct}%"></div></div>
              <div class="ix-bar-est">
                <button data-est="2" title="A few hands">Few</button>
                <button data-est="6" title="Some hands">Some</button>
                <button data-est="12" title="About half">Half</button>
                <button data-est="22" title="Most of the room">Most</button>
              </div>
            </div>
            <div class="ix-bar-stat">${pct}%<small>${cts[i]} ${cts[i] === 1 ? "vote" : "votes"}</small></div>
          </div>`;
        })
        .join("");
    }
    function votePoll(i, delta) {
      const cts = pollCounts[pollIdx];
      if (i < 0 || i >= cts.length) return;
      cts[i] = Math.max(0, cts[i] + delta);
      UI_SFX.play("pop");
      renderPoll();
    }
    $("#ix-poll-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-pi]");
      if (!b) return;
      pollIdx = +b.dataset.pi;
      renderPoll();
    });
    $("#ix-poll-bars").addEventListener("click", (e) => {
      const r = e.target.closest("[data-oi]");
      if (!r) return;
      const est = e.target.closest("[data-est]");
      if (est) {
        e.stopPropagation();
        pollCounts[pollIdx][+r.dataset.oi] = +est.dataset.est;
        UI_SFX.play("pop");
        renderPoll();
        return;
      }
      votePoll(+r.dataset.oi, e.shiftKey ? -1 : 1);
    });
    $("#ix-poll-rst").addEventListener("click", () => {
      pollCounts[pollIdx] = POLLS[pollIdx].opts.map(() => 0);
      renderPoll();
    });

    function togglePoll(force) {
      const m = $("#ix-poll");
      const on = force != null ? force : !m.classList.contains("on");
      if (on) {
        toggleSpin(false);
        renderPoll();
      }
      m.classList.toggle("on", on);
      syncDock();
    }

    /* ---------- 2. Draw / Annotate Mode (D) ---------- */
    const drawCvs = $("#ix-draw");
    const drawCtx = drawCvs.getContext("2d");
    let drawOn = false;
    let drawCol = "#FDB71B";
    let strokes = [];
    let curStroke = null;

    function resizeDraw() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      drawCvs.width = Math.round(innerWidth * dpr);
      drawCvs.height = Math.round(innerHeight * dpr);
      drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }
    function redraw() {
      drawCtx.clearRect(0, 0, innerWidth, innerHeight);
      drawCtx.lineCap = "round";
      drawCtx.lineJoin = "round";
      strokes.forEach((st) => {
        if (st.pts.length < 2) return;
        drawCtx.strokeStyle = st.col;
        drawCtx.lineWidth = st.w;
        drawCtx.shadowColor = "rgba(0,0,0,0.35)";
        drawCtx.shadowBlur = 4;
        drawCtx.beginPath();
        drawCtx.moveTo(st.pts[0][0], st.pts[0][1]);
        for (let i = 1; i < st.pts.length; i++) drawCtx.lineTo(st.pts[i][0], st.pts[i][1]);
        drawCtx.stroke();
      });
      drawCtx.shadowBlur = 0;
    }
    addEventListener("resize", resizeDraw);
    resizeDraw();

    drawCvs.addEventListener("pointerdown", (e) => {
      if (!drawOn) return;
      drawCvs.setPointerCapture(e.pointerId);
      curStroke = { col: drawCol, w: 6, pts: [[e.clientX, e.clientY]] };
      strokes.push(curStroke);
    });
    drawCvs.addEventListener("pointermove", (e) => {
      if (!curStroke) return;
      curStroke.pts.push([e.clientX, e.clientY]);
      redraw();
    });
    const endStroke = () => {
      curStroke = null;
    };
    drawCvs.addEventListener("pointerup", endStroke);
    drawCvs.addEventListener("pointercancel", endStroke);

    function clearDraw() {
      strokes = [];
      redraw();
    }
    function toggleDraw(force) {
      drawOn = force != null ? force : !drawOn;
      drawCvs.classList.toggle("on", drawOn);
      $("#ix-draw-bar").classList.toggle("on", drawOn);
      if (drawOn) toast("Draw mode ON · C clear · Z undo · D exit");
      syncDock();
    }
    $("#ix-draw-bar").addEventListener("click", (e) => {
      const sw = e.target.closest(".sw");
      if (sw) {
        drawCol = sw.dataset.col;
        $$("#ix-draw-bar .sw").forEach((x) => x.classList.toggle("on", x === sw));
        return;
      }
      const act = e.target.closest(".act");
      if (!act) return;
      if (act.dataset.act === "clear") clearDraw();
      else if (act.dataset.act === "undo") {
        strokes.pop();
        redraw();
      } else if (act.dataset.act === "close") toggleDraw(false);
    });
    /* Auto-clear ink when navigating to a different slide */
    let lastBeatId = null;
    E.listen.push((b) => {
      if (b.id !== lastBeatId) {
        lastBeatId = b.id;
        if (strokes.length) clearDraw();
      }
    });

    /* ---------- 3. Laser Pointer & Stage Spotlight (L) ---------- */
    let spotMode = 0; // 0 = off, 1 = laser, 2 = spotlight
    let spotR = 175;
    const laserEl = $("#ix-laser");
    const spotEl = $("#ix-spot");
    addEventListener("mousemove", (e) => {
      if (!spotMode) return;
      if (spotMode === 1) {
        laserEl.style.left = e.clientX + "px";
        laserEl.style.top = e.clientY + "px";
      } else {
        spotEl.style.setProperty("--sx", e.clientX + "px");
        spotEl.style.setProperty("--sy", e.clientY + "px");
      }
    });
    addEventListener(
      "wheel",
      (e) => {
        if (spotMode !== 2) return;
        spotR = Math.max(85, Math.min(360, spotR + (e.deltaY > 0 ? -18 : 18)));
        spotEl.style.setProperty("--sr", spotR + "px");
      },
      { passive: true },
    );
    function cycleSpot(forceOff) {
      spotMode = forceOff ? 0 : (spotMode + 1) % 3;
      laserEl.classList.toggle("on", spotMode === 1);
      spotEl.classList.toggle("on", spotMode === 2);
      if (spotMode === 1) toast("Laser pointer ON · press L for Spotlight");
      else if (spotMode === 2) toast("Spotlight ON · scroll wheel to resize · L off");
      syncDock();
    }

    /* ---------- 4. Random Table / Voice Picker Spinner (R) ---------- */
    const FUN_PICKS = [
      ["Closest to the door", "The person sitting nearest the door shares first."],
      ["Most recent coffee", "Whoever took the most recent sip of coffee or tea."],
      ["Brightest color", "Whoever is wearing the brightest color at the table."],
      ["Next birthday", "Whoever has the next birthday at the table."],
      ["Most tabs open", "Whoever has the most browser tabs open right now."],
      ["Youngest learners", "Whoever teaches the youngest grade at the table."],
      ["Oldest learners", "Whoever teaches the oldest grade at the table."],
      ["Newest to the building", "Whoever joined this school most recently, or their partner."],
    ];
    let spinMode = "tables";
    let tableCount = 6;
    let spinning = false;

    function doSpin() {
      if (spinning) return;
      spinning = true;
      const valEl = $("#ix-spin-val");
      const subEl = $("#ix-spin-sub");
      const pool =
        spinMode === "tables"
          ? Array.from({ length: tableCount }, (_, i) => [
              `Table ${i + 1}`,
              "This table picks one person to share one idea.",
            ])
          : FUN_PICKS;
      let steps = 16 + Math.floor(Math.random() * 6);
      let delay = 55;
      let lastIdx = -1;
      const step = () => {
        let idx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && idx === lastIdx) idx = (idx + 1) % pool.length;
        lastIdx = idx;
        valEl.textContent = pool[idx][0];
        subEl.textContent = steps > 1 ? "Picking…" : pool[idx][1];
        UI_SFX.play(steps > 1 ? "tick" : "win");
        steps--;
        if (steps > 0) {
          delay = Math.round(delay * 1.1);
          setTimeout(step, delay);
        } else {
          spinning = false;
        }
      };
      step();
    }
    $("#ix-spin-go").addEventListener("click", doSpin);
    $("#ix-spin-mode").addEventListener("click", (e) => {
      const b = e.target.closest("[data-mode]");
      if (!b) return;
      spinMode = b.dataset.mode;
      $$("#ix-spin-mode .ix-chip").forEach((x) => x.classList.toggle("on", x === b));
      $("#ix-spin-cnt").style.display = spinMode === "tables" ? "flex" : "none";
    });
    $("#ix-spin-cnt").addEventListener("click", (e) => {
      const b = e.target.closest("[data-n]");
      if (!b) return;
      tableCount = +b.dataset.n;
      $$("#ix-spin-cnt .ix-chip").forEach((x) => x.classList.toggle("on", x === b));
    });
    function toggleSpin(force) {
      const m = $("#ix-spin");
      const on = force != null ? force : !m.classList.contains("on");
      if (on) togglePoll(false);
      m.classList.toggle("on", on);
      syncDock();
    }

    /* ---------- 5. Floating Quick Turn & Talk Timer (W) ---------- */
    let wtTotal = 120,
      wtLeft = 120,
      wtRun = false,
      wtIv = null;
    const fmt = (s) => {
      const m = Math.floor(Math.max(0, Math.ceil(s)) / 60);
      const sec = Math.max(0, Math.ceil(s)) % 60;
      return String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
    };
    function renderWt() {
      $("#ix-wt-disp").textContent = fmt(wtLeft);
      $("#ix-wt-go").textContent = wtRun ? "Pause" : wtLeft < wtTotal && wtLeft > 0 ? "Resume" : "Start";
      $("#ix-wtimer").classList.toggle("urgent", wtRun && wtLeft <= 10 && wtLeft > 0);
    }
    function stopWt() {
      wtRun = false;
      clearInterval(wtIv);
      wtIv = null;
      renderWt();
    }
    function startWt() {
      if (wtLeft <= 0) wtLeft = wtTotal;
      wtRun = true;
      let last = performance.now();
      clearInterval(wtIv);
      wtIv = setInterval(() => {
        const now = performance.now();
        wtLeft = Math.max(0, wtLeft - (now - last) / 1000);
        last = now;
        if (wtLeft <= 0) {
          stopWt();
          UI_SFX.play("bell");
          toast("Time’s up!");
        } else renderWt();
      }, 200);
      renderWt();
    }
    $("#ix-wt-go").addEventListener("click", () => (wtRun ? stopWt() : startWt()));
    $("#ix-wt-plus").addEventListener("click", () => {
      wtLeft += 30;
      wtTotal = Math.max(wtTotal, wtLeft);
      renderWt();
    });
    $("#ix-wt-rst").addEventListener("click", () => {
      stopWt();
      wtLeft = wtTotal;
      renderWt();
    });
    $("#ix-wt-x").addEventListener("click", () => toggleTimer(false));
    $$("#ix-wtimer [data-sec]").forEach((b) =>
      b.addEventListener("click", () => {
        stopWt();
        wtTotal = wtLeft = +b.dataset.sec;
        renderWt();
      }),
    );
    function toggleTimer(force) {
      const el = $("#ix-wtimer");
      const on = force != null ? force : !el.classList.contains("on");
      el.classList.toggle("on", on);
      renderWt();
      syncDock();
    }

    /* ---------- 6. Live Room Word Wall (K) ---------- */
    const wwWords = [];
    const WW_COLS = ["#FDB71B", "#42C1EA", "#5EF0A0", "#FF9AA5", "#2575A9"];
    function renderWw() {
      const box = $("#ix-ww-chips");
      if (!wwWords.length) {
        box.innerHTML = `<span style="opacity:.55;font:500 18px var(--sans)">Ask the room for one word. Type each one below and press Enter.</span>`;
        return;
      }
      box.innerHTML = wwWords
        .map((w, i) => `<span class="ix-ww-pill" style="--pc:${WW_COLS[i % WW_COLS.length]}">${w.replace(/</g, "&lt;")}</span>`)
        .join("");
    }
    $("#ix-ww-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("#ix-ww-in");
      const v = inp.value.trim();
      if (!v) return;
      wwWords.push(v);
      inp.value = "";
      UI_SFX.play("chime");
      renderWw();
    });
    $("#ix-ww-clr").addEventListener("click", () => {
      wwWords.length = 0;
      renderWw();
    });
    function toggleWw(force) {
      const m = $("#ix-ww");
      const on = force != null ? force : !m.classList.contains("on");
      if (on) {
        togglePoll(false);
        toggleSpin(false);
        renderWw();
        setTimeout(() => $("#ix-ww-in").focus(), 80);
      }
      m.classList.toggle("on", on);
      syncDock();
    }

    /* ---------- Modal close buttons & backdrop clicks ---------- */
    $$("[data-close]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.close === "poll") togglePoll(false);
        if (b.dataset.close === "spin") toggleSpin(false);
        if (b.dataset.close === "ww") toggleWw(false);
      }),
    );
    $("#ix-poll").addEventListener("click", (e) => {
      if (e.target.id === "ix-poll") togglePoll(false);
    });
    $("#ix-spin").addEventListener("click", (e) => {
      if (e.target.id === "ix-spin") toggleSpin(false);
    });
    $("#ix-ww").addEventListener("click", (e) => {
      if (e.target.id === "ix-ww") toggleWw(false);
    });

    /* ---------- Dock actions ---------- */
    function syncDock() {
      const set = (t, on) => {
        const b = $(`#ix-dock [data-tool="${t}"]`);
        if (b) b.classList.toggle("on", !!on);
      };
      set("poll", $("#ix-poll").classList.contains("on"));
      set("ww", $("#ix-ww").classList.contains("on"));
      set("draw", drawOn);
      set("laser", spotMode > 0);
      set("spin", $("#ix-spin").classList.contains("on"));
      set("timer", $("#ix-wtimer").classList.contains("on"));
      set("sfx", UI_SFX.on);
    }
    $("#ix-dock").addEventListener("click", (e) => {
      const b = e.target.closest("[data-tool]");
      if (!b) return;
      const t = b.dataset.tool;
      if (t === "poll") togglePoll();
      else if (t === "ww") toggleWw();
      else if (t === "draw") toggleDraw();
      else if (t === "laser") cycleSpot();
      else if (t === "spin") toggleSpin();
      else if (t === "timer") toggleTimer();
      else if (t === "sfx") {
        UI_SFX.on = !UI_SFX.on;
        toast(UI_SFX.on ? "Interactive SFX ON" : "Interactive SFX muted");
        syncDock();
      } else if (t === "notes") {
        dispatchEvent(new KeyboardEvent("keydown", { key: "n" }));
      } else if (t === "over") {
        dispatchEvent(new KeyboardEvent("keydown", { key: "o" }));
      }
    });

    /* ---------- Upgrade existing .cd build timers: click to start/pause + +/-1m/reset ---------- */
    E.cdHooks.push((cd) => {
      if (cd.dataset.ixWired) {
        if (cd._left <= 0 && !cd._bellRang) {
          cd._bellRang = true;
          UI_SFX.play("bell");
        } else if (cd._left > 0) {
          cd._bellRang = false;
        }
        return;
      }
      cd.dataset.ixWired = "1";
      const ctrls = document.createElement("div");
      ctrls.className = "cd-ctrls";
      ctrls.innerHTML = `<button data-d="-60" title="Subtract 1 min">−1m</button><button data-d="60" title="Add 1 min">+1m</button><button data-d="0" title="Reset timer">↺</button>`;
      cd.appendChild(ctrls);
      cd.addEventListener("click", (e) => {
        e.stopPropagation();
        const btn = e.target.closest("button");
        if (btn) {
          const d = +btn.dataset.d;
          if (d === 0) {
            cd._left = cd._tot;
            cd._run = false;
          } else {
            cd._left = Math.max(0, cd._left + d);
            cd._tot = Math.max(cd._tot, cd._left);
          }
          UI_SFX.play("pop");
          // trigger redraw via T-like refresh
          const l = Math.max(0, Math.ceil(cd._left));
          const pad = (n) => String(n).padStart(2, "0");
          const tEl = cd.querySelector(".cd-t");
          const fg = cd.querySelector(".fgc");
          if (tEl) tEl.textContent = pad(Math.floor(l / 60)) + ":" + pad(l % 60);
          if (fg) fg.style.strokeDashoffset = 565.5 * (1 - cd._left / cd._tot);
          return;
        }
        dispatchEvent(new KeyboardEvent("keydown", { key: "t" }));
        UI_SFX.play("pop");
      });
    });

    /* ---------- Subtle stamp SFX when a stamp reveals ---------- */
    E.listen.push((b, s) => {
      if (!b || !b.el) return;
      const stamps = b.el.querySelectorAll(`[data-at="${s}"][data-fx="stamp"]`);
      if (stamps.length) UI_SFX.play("stamp");
    });

    /* ---------- Keyboard shortcuts ---------- */
    addEventListener(
      "keydown",
      (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const k = e.key;
        const pollOpen = $("#ix-poll").classList.contains("on");
        const spinOpen = $("#ix-spin").classList.contains("on");

        if (pollOpen) {
          if (k >= "1" && k <= "4") {
            e.preventDefault();
            e.stopImmediatePropagation();
            votePoll(+k - 1, e.shiftKey ? -1 : 1);
            return;
          }
          if (k === "Escape" || k === "p" || k === "P") {
            e.preventDefault();
            e.stopImmediatePropagation();
            togglePoll(false);
            return;
          }
        }
        if (spinOpen) {
          if (k === " " || k === "Enter") {
            e.preventDefault();
            e.stopImmediatePropagation();
            doSpin();
            return;
          }
          if (k === "Escape" || k === "r" || k === "R") {
            e.preventDefault();
            e.stopImmediatePropagation();
            toggleSpin(false);
            return;
          }
        }

        if (k === "p" || k === "P") {
          e.preventDefault();
          togglePoll();
        } else if (k === "k" || k === "K") {
          e.preventDefault();
          toggleWw();
        } else if (k === "d" || k === "D") {
          e.preventDefault();
          toggleDraw();
        } else if (drawOn && (k === "c" || k === "C")) {
          e.preventDefault();
          clearDraw();
          toast("Ink cleared");
        } else if (drawOn && (k === "z" || k === "Z")) {
          e.preventDefault();
          strokes.pop();
          redraw();
        } else if (k === "l" || k === "L") {
          e.preventDefault();
          cycleSpot();
        } else if (k === "r" || k === "R") {
          e.preventDefault();
          toggleSpin();
        } else if (k === "w" || k === "W") {
          e.preventDefault();
          toggleTimer();
        } else if (k === "s" || k === "S") {
          e.preventDefault();
          UI_SFX.on = !UI_SFX.on;
          toast(UI_SFX.on ? "Interactive SFX ON" : "Interactive SFX muted");
          syncDock();
        } else if (k === "Escape") {
          if (drawOn) toggleDraw(false);
          if (spotMode) cycleSpot(true);
          if ($("#ix-wtimer").classList.contains("on")) toggleTimer(false);
          if ($("#ix-ww").classList.contains("on")) toggleWw(false);
        }
      },
      true,
    );
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* PD worlds: aurora (title/close), ridge (framing/agenda), grid (hands-on builds), shield (safety). Two palettes: s1 mint/blue, s2 amber/rose. */
(function () {
  const E = window.Engine,
    { clamp, lerp, damp } = E,
    TAU = Math.PI * 2,
    rnd = E.rng(41);
  const PAL = {
    s1: {
      bg0: "#05122a",
      bg1: "#0a2a4a",
      a: [124, 240, 209],
      b: [138, 164, 255],
      c: [190, 120, 255],
      swatch: "#7cf0d1",
    },
    s2: {
      bg0: "#1a0b1f",
      bg1: "#0e2841",
      a: [255, 184, 107],
      b: [255, 122, 168],
      c: [255, 214, 140],
      swatch: "#ffb86b",
    },
  };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const base = (c, w, h, p) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p.bg0);
    g.addColorStop(1, p.bg1);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  };

  ["s1", "s2"].forEach((k) => {
    const p = PAL[k];

    E.world("aurora-" + k, {
      hud: "light",
      swatch: p.swatch,
      grain: 0.09,
      vig: 0.45,
      init() {
        this.st = Array.from({ length: 240 }, () => [
          rnd(),
          rnd() * 0.7,
          rnd(),
        ]);
        this.rb = Array.from({ length: 6 }, (_, i) => ({
          y: 0.22 + i * 0.08,
          f: 0.8 + rnd() * 1.4,
          sp: 0.08 + rnd() * 0.18,
          ph: rnd() * 9,
          amp: 0.07 + rnd() * 0.07,
          col: [p.a, p.b, p.c][i % 3],
        }));
      },
      draw(c, w, h, s) {
        base(c, w, h, p);
        c.fillStyle = "#fff";
        this.st.forEach((q) => {
          c.globalAlpha =
            0.12 + 0.55 * q[2] * (0.5 + 0.5 * Math.sin(s.t * 0.8 + q[0] * 40));
          c.fillRect(q[0] * w, q[1] * h, 1 + q[2] * 1.4, 1 + q[2] * 1.4);
        });
        c.globalAlpha = 1;
        c.globalCompositeOperation = "lighter";
        this.rb.forEach((r, i) => {
          const g = c.createLinearGradient(
            0,
            h * (r.y - r.amp * 2),
            0,
            h * (r.y + 0.5),
          );
          g.addColorStop(0, rgba(r.col, 0));
          g.addColorStop(0.18, rgba(r.col, 0.3));
          g.addColorStop(1, rgba(r.col, 0));
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(0, h);
          for (let x = 0; x <= w; x += 24) {
            const u = x / w,
              y =
                h * r.y +
                Math.sin(u * TAU * r.f + s.t * r.sp * 3 + r.ph) * h * r.amp +
                Math.sin(u * 9 + s.t * 0.4 + i) * h * 0.012;
            c.lineTo(x, y);
          }
          c.lineTo(w, h);
          c.closePath();
          c.fill();
        });
        c.globalCompositeOperation = "source-over";
      },
    });

    E.world("ridge-" + k, {
      hud: "light",
      swatch: p.swatch,
      grain: 0.08,
      vig: 0.5,
      draw(c, w, h, s) {
        base(c, w, h, p);
        const N = 30,
          top = h * 0.38,
          bot = h * 1.02;
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1),
            y0 = lerp(top, bot, u * u * 0.6 + u * 0.4),
            amp = h * (0.01 + 0.1 * u),
            col = i % 5 === 0 ? p.b : p.a;
          c.beginPath();
          c.moveTo(-10, h + 10);
          for (let x = -10; x <= w + 10; x += 14) {
            const n = E.noise(x * 0.0042 + s.t * 0.07, i * 0.21 + s.t * 0.03),
              n2 = E.noise(x * 0.012 - s.t * 0.05, i * 0.5);
            const edge = Math.pow(Math.sin(clamp(x / w, 0, 1) * Math.PI), 0.8);
            c.lineTo(x, y0 - (n * 0.75 + n2 * 0.25) * amp * (0.35 + edge));
          }
          c.lineTo(w + 10, h + 10);
          c.closePath();
          c.fillStyle = p.bg0;
          c.fill();
          c.strokeStyle = rgba(col, 0.12 + 0.7 * u * u);
          c.lineWidth = 1 + u * 1.8;
          c.stroke();
        }
      },
    });

    E.world("grid-" + k, {
      hud: "light",
      swatch: p.swatch,
      grain: 0.1,
      vig: 0.5,
      init() {
        this.pt = Array.from({ length: 90 }, () => ({
          x: rnd(),
          y: rnd(),
          v: 0.02 + rnd() * 0.05,
          s: 1 + rnd() * 2.2,
        }));
      },
      draw(c, w, h, s) {
        base(c, w, h, p);
        const hy = h * 0.6,
          cx = w * 0.5;
        const g = c.createRadialGradient(cx, hy, 0, cx, hy, w * 0.55);
        g.addColorStop(0, rgba(p.a, 0.3));
        g.addColorStop(1, rgba(p.a, 0));
        c.fillStyle = g;
        c.fillRect(-s.fx, -s.fy, s.vw, s.vh);
        c.lineWidth = 1.3;
        for (let i = -24; i <= 24; i++) {
          c.strokeStyle = rgba(p.a, 0.08 + 0.22 * (1 - Math.abs(i) / 26));
          c.beginPath();
          c.moveTo(cx + i * 14, hy);
          c.lineTo(cx + i * w * 0.12, h);
          c.stroke();
        }
        const off = (s.t * 0.22) % 1;
        for (let j = 0; j < 22; j++) {
          const u = (j + off) / 22,
            y = hy + Math.pow(u, 2.2) * (h - hy);
          c.strokeStyle = rgba(p.b, 0.06 + 0.35 * u);
          c.beginPath();
          c.moveTo(0, y);
          c.lineTo(w, y);
          c.stroke();
        }
        c.fillStyle = rgba(p.a, 0.85);
        this.pt.forEach((q) => {
          q.y -= q.v * s.dt;
          if (q.y < 0) {
            q.y = 1;
            q.x = rnd();
          }
          c.globalAlpha = 0.15 + 0.6 * (1 - q.y);
          c.fillRect(q.x * w, q.y * hy, q.s, q.s);
        });
        c.globalAlpha = 1;
      },
    });

    E.world("shield-" + k, {
      hud: "light",
      swatch: p.swatch,
      grain: 0.1,
      vig: 0.5,
      draw(c, w, h, s) {
        base(c, w, h, p);
        const cx = w * 0.97, cy = h * 0.78, R = h * 0.07;
        for (let i = 0; i < 9; i++) {
          const ph = (s.t * 0.12 + i / 9) % 1,
            r = R + ph * h * 0.75,
            a = (1 - ph) * 0.26,
            rot = s.t * 0.05 + i * 0.2;
          c.strokeStyle = rgba(i % 2 ? p.b : p.a, a);
          c.lineWidth = 2 + (1 - ph) * 3;
          c.beginPath();
          for (let q = 0; q <= 6; q++) {
            const t = rot + (q / 6) * TAU;
            q
              ? c.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r)
              : c.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
          }
          c.closePath();
          c.stroke();
        }
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 3);
        g.addColorStop(0, rgba(p.a, 0.55));
        g.addColorStop(1, rgba(p.a, 0));
        c.fillStyle = g;
        c.fillRect(cx - R * 3, cy - R * 3, R * 6, R * 6);
        
      },
    });
  });
})();

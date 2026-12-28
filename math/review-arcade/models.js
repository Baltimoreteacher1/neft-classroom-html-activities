/* Review Arcade pictures. Each one draws ONLY what its question gives, with "?"
 * for what the question asks. No picture computes or prints a result: the model
 * belongs to the question (BANK[..].model), it is never guessed from the text. */
(function (root) {
  "use strict";
  var INK = "#e2e8f0", LINE = "#38bdf8", ASK = "#fbbf24";
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  // A label is a plain string (same in both languages) or [english, spanish].
  function pick(v, lang) {
    return Array.isArray(v) ? v[lang === "es" ? 1 : 0] : v;
  }
  function svg(w, h, body) {
    return '<svg viewBox="0 0 ' + w + " " + h + '" style="width:100%;max-width:' + w + 'px;height:auto" aria-hidden="true">' + body + "</svg>";
  }
  function text(x, y, s, extra) {
    var ask = String(s).indexOf("?") > -1;
    return '<text x="' + x + '" y="' + y + '" fill="' + (ask ? ASK : INK) + '" font-size="14" font-weight="700" text-anchor="middle" ' + (extra || "") + ">" + esc(s) + "</text>";
  }
  function seg(x1, y1, x2, y2, extra) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + LINE + '" stroke-width="2" ' + (extra || "") + "/>";
  }
  function poly(points) {
    return '<polygon points="' + points + '" fill="rgba(56,189,248,.16)" stroke="' + LINE + '" stroke-width="2"/>';
  }
  function box(label, color) {
    return '<span class="ra-tape-cell" style="background:' + (color || LINE) + ';min-width:38px">' + esc(label) + "</span>";
  }
  function row(label, inner) {
    return '<div class="ra-tape-row"><span class="ra-tape-label">' + esc(label) + '</span><div class="ra-tape-blocks">' + inner + "</div></div>";
  }
  function repeat(n, fn) {
    var out = "";
    for (var i = 0; i < n; i++) out += fn(i);
    return out;
  }

  var DRAW = {
    share: function (m, L) {
      return "<p><strong>" + esc(L(m.total)) + "</strong> " + esc(L(["split equally into", "repartido en partes iguales:"])) + " " + m.parts + " " + esc(L(m.part)) + "</p>" +
        row(L(m.total), repeat(m.parts, function () { return box("?", ASK); }));
    },
    tape: function (m, L) {
      var side = function (s) {
        var t = m[s];
        var total = m.known.side === s ? " = " + L(m.known.value) : m.known.side === "total" ? "" : " = ?";
        return row(L(t.label), repeat(t.parts, function () { return box("", s === "a" ? LINE : ASK); }) + '<strong style="margin-left:6px">' + esc(total) + "</strong>");
      };
      return side("a") + side("b") +
        (m.known.side === "total" ? "<p>" + esc(L(["All parts together", "Todas las partes juntas"])) + " = " + esc(L(m.known.value)) + " · " + esc(L(m.ask)) + " = ?</p>" : "");
    },
    chips: function (m, L) {
      return '<div class="ra-data-chips">' + m.values.map(function (v) { return '<span class="ra-data-chip">' + esc(v) + "</span>"; }).join("") + "</div>" +
        (m.note ? "<p>" + esc(L(m.note)) + "</p>" : "") +
        (m.sort ? '<button type="button" class="ra-lab-step-btn" data-ra-sort>' + esc(L(["Put in order", "Ordenar"])) + "</button>" : "");
    },
    table: function (m, L) {
      var cells = function (r, tag) {
        return "<tr>" + r.map(function (c) { return "<" + tag + ' style="padding:4px 12px;border:1px solid rgba(148,163,184,.4)">' + esc(L(c)) + "</" + tag + ">"; }).join("") + "</tr>";
      };
      return '<table style="border-collapse:collapse;text-align:center">' + cells(m.head, "th") + m.rows.map(function (r) { return cells(r, "td"); }).join("") + "</table>";
    },
    facts: function (m, L) {
      return "<ul style=\"list-style:none;margin:0;padding:0\">" + m.items.map(function (i) {
        return "<li>" + esc(L(i[0])) + ": <strong>" + esc(L(i[1])) + "</strong></li>";
      }).join("") + "</ul>";
    },
    percent: function (m, L) {
      var w = 320, fill = m.shade == null ? 0 : (w * m.shade) / 100;
      return svg(w + 20, 92,
        text(10 + w / 2, 14, L(["Percent", "Porcentaje"]) + ": " + L(m.percent)) +
        '<rect x="10" y="24" width="' + w + '" height="26" fill="none" stroke="' + LINE + '" stroke-width="2"/>' +
        (fill ? '<rect x="10" y="24" width="' + fill + '" height="26" fill="rgba(251,191,36,.55)"/>' : "") +
        repeat(9, function (i) { return seg(10 + (w * (i + 1)) / 10, 24, 10 + (w * (i + 1)) / 10, 50, 'opacity=".35"'); }) +
        text(16, 66, "0%") + text(w, 66, "100%") +
        text(10 + w / 2, 66, L(["Part", "Parte"]) + ": " + L(m.part)) +
        text(10 + w / 2, 86, L(["Whole", "Entero"]) + ": " + L(m.whole)));
    },
    bars: function (m) {
      return m.bars.map(function (b) {
        return row(b[0] + "/" + b[1], repeat(b[1], function (i) { return box("", i < b[0] ? LINE : "rgba(148,163,184,.25)"); }));
      }).join("");
    },
    balance: function (m) {
      return svg(320, 100,
        seg(30, 38, 290, 38) + seg(160, 38, 160, 84) + poly("140,94 160,70 180,94") +
        text(75, 28, m.left) + text(245, 28, m.right) + text(160, 28, m.sign || "="));
    },
    line: function (m, L) {
      var lo = m.min, hi = m.max, x = function (v) { return 20 + (320 * (v - lo)) / (hi - lo); };
      return svg(360, 84, seg(10, 42, 350, 42) +
        (lo <= 0 && hi >= 0 ? seg(x(0), 34, x(0), 50) + text(x(0), 68, "0") : "") +
        m.marks.map(function (p) {
          return '<circle cx="' + x(p.v) + '" cy="42" r="6" fill="' + ASK + '"/>' + text(x(p.v), 24, L(p.label)) + text(x(p.v), 68, p.v);
        }).join(""));
    },
    plane: function (m, L) {
      var R = m.range, x = function (v) { return 130 + (110 * v) / R; }, y = function (v) { return 130 - (110 * v) / R; };
      return svg(260, 260, seg(10, 130, 250, 130) + seg(130, 10, 130, 250) + text(246, 122, "x") + text(142, 18, "y") +
        m.points.map(function (p) {
          return '<circle cx="' + x(p[0]) + '" cy="' + y(p[1]) + '" r="6" fill="' + ASK + '"/>' +
            text(x(p[0]), y(p[1]) - 10, "(" + p[0] + ", " + p[1] + ")");
        }).join("")) + (m.note ? "<p>" + esc(L(m.note)) + "</p>" : "");
    },
    shape: function (m, L) {
      var d = m.dims.map(L), body = "";
      if (m.shape === "parallelogram")
        body = poly("70,30 290,30 250,130 30,130") + seg(70, 30, 70, 130, 'stroke-dasharray="5 5"') + text(95, 85, d[1]) + text(140, 150, d[0]);
      else if (m.shape === "triangle")
        body = poly("30,130 290,130 110,30") + seg(110, 30, 110, 130, 'stroke-dasharray="5 5"') + text(145, 90, d[1]) + text(160, 150, d[0]);
      else if (m.shape === "trapezoid")
        body = poly("90,30 230,30 290,130 30,130") + seg(90, 30, 90, 130, 'stroke-dasharray="5 5"') + text(160, 20, d[0]) + text(160, 150, d[1]) + text(125, 85, d[2]);
      else
        body = poly("40,60 200,60 200,135 40,135") + poly("40,60 90,25 250,25 200,60") + poly("200,60 250,25 250,100 200,135") +
          text(120, 155, d[0]) + text(262, 130, d[1]) + text(22, 100, d[2]);
      return svg(320, 165, body) + (m.note ? "<p>" + esc(L(m.note)) + "</p>" : "");
    },
  };

  function render(model, lang) {
    if (!model || !DRAW[model.type]) return "";
    return DRAW[model.type](model, function (v) { return pick(v, lang); });
  }
  var api = { render: render, types: Object.keys(DRAW) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ReviewModels = api;
})(typeof window !== "undefined" ? window : globalThis);

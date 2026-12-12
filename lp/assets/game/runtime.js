/* The Language Page game runtime. One classic script, no imports, no network: the Game Maker preview, the
   share-link player and every downloaded .html game run this same code (the export inlines it).
   window.LPGame.mount(element, game) where game = { v, title, template, theme, items: [[...cells]], opts, icons }.
   Every interaction is a button (tap, click, Enter or Space); nothing depends on dragging.

   Teaching rules this file follows (see docs/language-page/language-missions.md, "Instructional quality
   conventions"): a first try is kept apart from tries after feedback, a repeated click is not a new try, a wrong
   choice gets feedback written for that choice, a hint is not the answer, and finishing is not mastery — so the
   finish panel shows what to look at again. */
(function () {
  "use strict";
  var TEMPLATES = {};
  var RM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CONFETTI = ["#1fa6a2", "#f2c15b", "#e07a5f", "#17324d"];

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs)
      for (var k in attrs) {
        if (attrs[k] == null || attrs[k] === false) continue;
        if (k === "text") n.textContent = attrs[k];
        else if (k === "on") for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
        else n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
      }
    (kids || []).forEach(function (c) {
      if (c != null) n.append(c);
    });
    return n;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function differentOrder(a) {
    if (a.length < 2) return a.slice();
    for (var tries = 0; tries < 12; tries++) {
      var s = shuffle(a);
      if (s.join("\u0001") !== a.join("\u0001")) return s;
    }
    return a.slice(1).concat(a[0]);
  }
  function norm(s) {
    return String(s || "")
      .trim()
      .toLowerCase()
      .replace(/[.!?,;:"'’]/g, "")
      .replace(/\s+/g, " ");
  }
  function speak(text, rate) {
    try {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = rate || 0.9;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function iconFor(game, word) {
    if (!game.opts.icons || !game.icons) return null;
    var key = norm(word);
    var body = game.icons[key];
    if (!body) return null;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "lpg-icon");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.innerHTML = body;
    return svg;
  }
  function plural(n, one, many) {
    return n + " " + (n === 1 ? one : many);
  }

  function mount(root, game) {
    game.opts = game.opts || {};
    game.items = game.items || [];
    root.innerHTML = "";
    var shell = el("div", { class: "lpg", "data-theme": game.theme || "harbor" });
    var live = el("p", { class: "lpg-live", "aria-live": "polite" });
    var statusEl = el("p", { class: "lpg-status" });
    var meterFill = el("i");
    var meter = el("div", {
      class: "lpg-meter",
      role: "progressbar",
      "aria-label": "Game progress",
      "aria-valuemin": "0",
      "aria-valuemax": "100",
      "aria-valuenow": "0",
    }, [meterFill]);
    var head = el("div", { class: "lpg-head" }, [
      el("div", { class: "lpg-id" }, [el("h2", { class: "lpg-title", text: game.title || "Game" }), statusEl]),
      meter,
    ]);
    var stage = el("div", { class: "lpg-stage" });
    shell.append(head, stage, live);
    root.append(shell);
    var api = {
      game: game,
      stage: stage,
      hints: 0,
      say: function (msg) {
        live.textContent = "";
        setTimeout(function () {
          live.textContent = msg;
        }, 30);
      },
      status: function (msg) {
        statusEl.textContent = msg;
      },
      /** The meter is decoration for the eye; the status pill carries the same fact as text. */
      meter: function (pct) {
        var p = Math.max(0, Math.min(100, Math.round(pct || 0)));
        meterFill.style.setProperty("inline-size", p + "%");
        meter.setAttribute("aria-valuenow", String(p));
      },
      /** One call for both: a running game reports done/total once and keeps the two in step. */
      progress: function (done, total, note) {
        var n = total ? Math.round((done / total) * 100) : 0;
        api.meter(n);
        if (note) statusEl.textContent = note;
        else statusEl.textContent = done + " / " + total;
      },
      confetti: function () {
        if (RM) return null;
        var wrap = el("span", { class: "lpg-confetti", "aria-hidden": "true" });
        for (var k = 0; k < 22; k++) {
          var bit = el("i");
          bit.style.setProperty("--x", (k * 4.6 + (k % 3) * 2.4).toFixed(1) + "%");
          bit.style.setProperty("--d", ((k % 6) * 0.05).toFixed(2) + "s");
          bit.style.setProperty("--r", 170 + k * 31 + "deg");
          bit.style.setProperty("--c", CONFETTI[k % CONFETTI.length]);
          wrap.append(bit);
        }
        return wrap;
      },
      /**
       * A hint a student asks for: one button, then one useful next step. A hint never answers the whole item,
       * and every template counts the hints it gave so the finish panel can report them.
       */
      coach: function (label, hintFn) {
        var text = el("p", { class: "lpg-coach-text", hidden: true });
        var btn = el("button", {
          type: "button",
          class: "lpg-btn lpg-ghost lpg-small lpg-hint-btn",
          "aria-expanded": "false",
          text: label || "Need a hint?",
          on: {
            click: function () {
              var msg = typeof hintFn === "function" ? hintFn() : hintFn;
              if (!msg) return;
              api.hints++;
              if (text.textContent === msg) {
                api.say(msg);
                return;
              }
              text.textContent = msg;
              text.hidden = false;
              btn.setAttribute("aria-expanded", "true");
              api.say(msg);
            },
          },
        });
        return el("div", { class: "lpg-coach" }, [btn, text]);
      },
      /**
       * The finish panel every template shares: a badge, the result, the hints used, a "look again" list of the
       * items that needed help, and one way back in. Finishing is not mastery, so the list is always shown.
       */
      finish: function (o) {
        o = o || {};
        var panel = el("section", { class: "lpg-done", tabindex: "-1" });
        // append() turns null into the text "null": the confetti is absent under reduced motion.
        [api.confetti(), el("span", { class: "lpg-badge", "aria-hidden": "true", text: "★" }), el("h3", { class: "lpg-big", text: o.title || "Well done." })].forEach(
          function (node) {
            if (node) panel.append(node);
          },
        );
        if (o.stats) panel.append(el("p", { class: "lpg-stat", text: o.stats }));
        if (o.missed && o.missed.length) {
          var list = el("ul", { class: "lpg-review" });
          o.missed.slice(0, 10).forEach(function (m) {
            list.append(
              el("li", {}, [
                el("span", { class: "lpg-review-q", text: m.q }),
                el("span", { class: "lpg-review-a", text: m.a }),
              ]),
            );
          });
          panel.append(
            el("h4", { class: "lpg-sub", text: o.reviewTitle || "Look again" }),
            el("p", {
              class: "lpg-small-note",
              text: o.reviewNote || "These needed help. Say each one out loud, then play again.",
            }),
            list,
          );
        }
        if (o.again) panel.append(api.again(o.againLabel || "Play again", o.again));
        api.say(o.say || o.title || "Well done.");
        // The stage is cleared before this panel is added, so a keyboard user would lose focus to <body>.
        setTimeout(function () {
          try {
            panel.focus({ preventScroll: true });
          } catch (e) {}
        }, 0);
        return panel;
      },
      speakBtn: function (text) {
        if (!game.opts.tts || !("speechSynthesis" in window)) return null;
        return el("button", {
          type: "button",
          class: "lpg-btn lpg-ghost lpg-say",
          "aria-label": "Hear: " + text,
          text: "Hear it",
          on: {
            click: function (e) {
              e.stopPropagation();
              speak(text);
            },
          },
        });
      },
      gloss: function (text) {
        return game.opts.gloss && text ? el("span", { class: "lpg-gloss", lang: "es", text: text }) : null;
      },
      icon: function (word) {
        return iconFor(game, word);
      },
      again: function (label, fn) {
        return el("button", { type: "button", class: "lpg-btn", text: label || "Play again", on: { click: fn } });
      },
      el: el,
      shuffle: shuffle,
      differentOrder: differentOrder,
      norm: norm,
      plural: plural,
      RM: RM,
    };
    var items = (game.items || []).filter(function (r) {
      return r && r.length && String(r[0]).trim();
    });
    if (!items.length) {
      stage.append(el("p", { class: "lpg-empty", text: "Add some words or questions to start." }));
      return;
    }
    var t = TEMPLATES[game.template] || TEMPLATES.match;
    t(api, items);
  }

  /* ---------- Matching / Memory ---------- */
  TEMPLATES.match = function (g, items) {
    var pairs = items
      .filter(function (r) {
        return r[1];
      })
      .slice(0, 8);
    if (pairs.length < 2) {
      g.stage.append(g.el("p", { class: "lpg-empty", text: "Matching needs at least two lines like: word, meaning." }));
      return;
    }
    var mode = "memory";
    var toggle = g.el("div", { class: "lpg-seg", role: "group", "aria-label": "Game mode" });
    function start() {
      g.hints = 0;
      g.stage.innerHTML = "";
      toggle.innerHTML = "";
      [
        ["memory", "Memory (cards face down)"],
        ["match", "Match (cards face up)"],
      ].forEach(function (m) {
        toggle.append(
          g.el("button", {
            type: "button",
            class: "lpg-btn lpg-small" + (mode === m[0] ? "" : " lpg-ghost"),
            "aria-pressed": String(mode === m[0]),
            text: m[1],
            on: {
              click: function () {
                mode = m[0];
                start();
              },
            },
          }),
        );
      });
      var cards = [];
      pairs.forEach(function (p, i) {
        cards.push({ pair: i, side: 0, text: p[0], gloss: p[2] }, { pair: i, side: 1, text: p[1] });
      });
      cards = g.shuffle(cards);
      var grid = g.el("div", { class: "lpg-grid" });
      var open = [];
      var moves = 0;
      var found = 0;
      var busy = false;
      var flagged = {};
      var matched = {};
      function label(c, shown) {
        return shown ? (c.side ? "Meaning: " : "Word: ") + c.text : "Card, face down";
      }
      var coach = g.coach("Need a hint?", function () {
        var left = [];
        pairs.forEach(function (p, i) {
          if (!matched[i]) left.push(i);
        });
        if (!left.length) return "Every pair is matched. Well done.";
        var p = pairs[left[0]];
        return "Find the card that says “" + p[0] + "”. Its partner means “" + p[1] + "”.";
      });
      cards.forEach(function (c, i) {
        var face = g.el("span", { class: "lpg-face" }, [
          g.icon(c.text),
          g.el("span", { text: c.text }),
          c.side ? null : g.gloss(c.gloss),
        ]);
        var flip = g.el("span", { class: "lpg-flip" }, [
          g.el("span", { class: "lpg-back" }),
          g.el("span", { class: "lpg-face-wrap" }, [face]),
        ]);
        var b = g.el(
          "button",
          {
            type: "button",
            class: "lpg-card" + (mode === "match" ? " is-up" : ""),
            "aria-label": label(c, mode === "match"),
            "data-i": i,
          },
          [flip],
        );
        c.btn = b;
        b.addEventListener("click", function () {
          if (busy || c.done || open.indexOf(c) >= 0) return;
          c.up = true;
          b.classList.add("is-up", "is-open");
          b.setAttribute("aria-label", label(c, true));
          open.push(c);
          if (g.game.opts.tts && mode === "memory") speak(c.text, 0.85);
          if (open.length < 2) {
            g.say(label(c, true) + ". Choose its partner.");
            return;
          }
          moves++;
          var a = open[0];
          var bb = open[1];
          if (a.pair === bb.pair && a.side !== bb.side) {
            a.done = bb.done = true;
            [a, bb].forEach(function (x) {
              x.btn.classList.add("is-done");
              x.btn.classList.remove("is-open");
              x.btn.setAttribute("aria-label", "Matched: " + x.text);
              x.btn.setAttribute("aria-disabled", "true");
            });
            found++;
            matched[a.pair] = true;
            open = [];
            g.say("A match: " + pairs[a.pair][0] + " means " + pairs[a.pair][1] + ".");
            status();
            if (found === pairs.length) finish();
          } else {
            busy = true;
            flagged[a.pair] = true;
            flagged[bb.pair] = true;
            g.say("Not a match. Try again.");
            setTimeout(
              function () {
                open.forEach(function (x) {
                  x.btn.classList.remove("is-open");
                  if (mode === "memory") {
                    x.btn.classList.remove("is-up");
                    x.btn.setAttribute("aria-label", label(x, false));
                  }
                });
                open = [];
                busy = false;
              },
              g.RM ? 600 : 1200,
            );
            status();
          }
        });
        grid.append(b);
      });
      function status() {
        g.progress(found, pairs.length, found + " of " + pairs.length + " matched · " + g.plural(moves, "try", "tries"));
      }
      function finish() {
        var missed = [];
        Object.keys(flagged).forEach(function (k) {
          var p = pairs[+k];
          if (p) missed.push({ q: p[0], a: p[1] });
        });
        var stat =
          g.plural(moves, "try", "tries") + (g.hints ? " · " + g.plural(g.hints, "hint", "hints") : "");
        g.stage.append(
          g.finish({
            title: "All " + pairs.length + " pairs matched.",
            stats: stat,
            missed: missed,
            again: start,
            againLabel: "Play again",
          }),
        );
        g.status("Done · " + stat);
      }
      g.stage.append(coach, grid);
      status();
    }
    start();
  };

  /* ---------- Quiz Show (team mode for projection) ---------- */
  TEMPLATES.quiz = function (g, items) {
    var cats = [];
    var byCat = {};
    items.forEach(function (r) {
      var c = (r[2] || "Questions").trim();
      if (!byCat[c]) {
        byCat[c] = [];
        cats.push(c);
      }
      if (byCat[c].length < 5) byCat[c].push(r);
    });
    cats = cats.slice(0, 5);
    var totalQ = cats.reduce(function (n, c) {
      return n + byCat[c].length;
    }, 0);
    var teams = [
      { name: "Team A", score: 0 },
      { name: "Team B", score: 0 },
    ];
    var used = {};
    var scored = {};
    function board() {
      g.stage.innerHTML = "";
      var scores = g.el("div", { class: "lpg-teams" });
      teams.forEach(function (t, i) {
        var input = g.el("input", {
          type: "text",
          value: t.name,
          "aria-label": "Team " + (i + 1) + " name",
          class: "lpg-team-name",
        });
        input.addEventListener("input", function () {
          t.name = input.value || "Team " + (i + 1);
        });
        scores.append(
          g.el("div", { class: "lpg-team" }, [
            input,
            g.el("span", { class: "lpg-score", text: String(t.score) }),
            g.el("button", {
              type: "button",
              class: "lpg-btn lpg-ghost lpg-small",
              "aria-label": "Subtract 100 from " + t.name,
              text: "−100",
              on: {
                click: function () {
                  t.score -= 100;
                  board();
                },
              },
            }),
          ]),
        );
      });
      if (teams.length < 4)
        scores.append(
          g.el("button", {
            type: "button",
            class: "lpg-btn lpg-ghost lpg-small",
            text: "+ Team",
            on: {
              click: function () {
                teams.push({ name: "Team " + String.fromCharCode(65 + teams.length), score: 0 });
                board();
              },
            },
          }),
        );
      var table = g.el("div", { class: "lpg-board", style: null });
      table.style.setProperty("--cols", cats.length);
      cats.forEach(function (c) {
        table.append(g.el("div", { class: "lpg-cat", text: c }));
      });
      for (var row = 0; row < 5; row++) {
        cats.forEach(function (c) {
          var q = byCat[c][row];
          if (!q) {
            table.append(g.el("div", { class: "lpg-tile is-empty" }));
            return;
          }
          var id = c + "|" + row;
          var pts = (row + 1) * 100;
          table.append(
            g.el("button", {
              type: "button",
              class: "lpg-tile" + (used[id] ? " is-used" : ""),
              disabled: used[id] ? true : null,
              "aria-label": c + " for " + pts + (used[id] ? ", done" : ""),
              text: used[id] ? "✓" : String(pts),
              on: {
                click: function () {
                  ask(q, pts, id);
                },
              },
            }),
          );
        });
      }
      g.stage.append(scores, table);
      var left = Object.keys(byCat).reduce(function (n, c) {
        return (
          n +
          byCat[c].filter(function (_, r) {
            return !used[c + "|" + r];
          }).length
        );
      }, 0);
      var done = totalQ - left;
      g.progress(done, totalQ, left ? g.plural(left, "question", "questions") + " left" : "Board complete");
      if (!left) {
        var best = teams.slice().sort(function (a, b) {
          return b.score - a.score;
        });
        var line =
          best[0].score === (best[1] || {}).score
            ? "A tie! Great teamwork."
            : best[0].name + " wins with " + best[0].score + "!";
        var missed = [];
        Object.keys(used).forEach(function (id) {
          if (scored[id]) return;
          var row = +id.split("|")[1];
          var c = id.slice(0, id.lastIndexOf("|"));
          var q = byCat[c] && byCat[c][row];
          if (q) missed.push({ q: q[0], a: q[1] || "" });
        });
        g.stage.append(
          g.finish({
            title: line,
            stats: teamLine(teams),
            missed: missed,
            reviewTitle: "Questions nobody scored",
            reviewNote: "Ask each one again. Every team answers in a full sentence, with a reason.",
            again: function () {
              used = {};
              scored = {};
              teams.forEach(function (t) {
                t.score = 0;
              });
              board();
            },
            againLabel: "New game",
          }),
        );
      }
    }
    function teamLine(list) {
      return list
        .map(function (t) {
          return t.name + ": " + t.score;
        })
        .join(" · ");
    }
    function ask(q, pts, id) {
      g.stage.innerHTML = "";
      var answer = g.el("p", { class: "lpg-answer", hidden: true, text: q[1] || "" });
      var award = g.el("div", { class: "lpg-row", hidden: true });
      teams.forEach(function (t) {
        award.append(
          g.el("button", {
            type: "button",
            class: "lpg-btn",
            text: t.name + " +" + pts,
            on: {
              click: function () {
                t.score += pts;
                used[id] = true;
                scored[id] = true;
                board();
              },
            },
          }),
        );
      });
      award.append(
        g.el("button", {
          type: "button",
          class: "lpg-btn lpg-ghost",
          text: "No points",
          on: {
            click: function () {
              used[id] = true;
              board();
            },
          },
        }),
      );
      var frame = g.el("p", { class: "lpg-frame", hidden: true, text: "Say it in a sentence: “The answer is ___ because ___.”" });
      var reveal = g.el("button", {
        type: "button",
        class: "lpg-btn",
        text: "Show the answer",
        on: {
          click: function () {
            answer.hidden = false;
            award.hidden = false;
            frame.hidden = false;
            reveal.hidden = true;
            award.querySelector("button").focus();
            g.say("Answer: " + (q[1] || "") + ". Say it in a sentence.");
          },
        },
      });
      var card = g.el("div", { class: "lpg-question" }, [
        g.el("p", { class: "lpg-pts", text: pts + " points" }),
        g.el("p", { class: "lpg-big", text: q[0] }),
        g.speakBtn(q[0]),
        g.coach(
          "Need a hint?",
          "Say your answer in a full sentence: “I think the answer is ___ because ___.” Then ask: “Does anyone see it a different way?”",
        ),
        answer,
        frame,
        g.el("div", { class: "lpg-row" }, [
          reveal,
          g.el("button", { type: "button", class: "lpg-btn lpg-ghost", text: "Back to the board", on: { click: board } }),
        ]),
        award,
      ]);
      g.stage.append(card);
      reveal.focus();
      g.say(q[0]);
    }
    board();
  };

  /* ---------- Sentence Builder ---------- */
  TEMPLATES.builder = function (g, items) {
    var sentences = items
      .map(function (r) {
        return r.join(", ").trim();
      })
      .filter(function (s) {
        return s.split(/\s+/).length >= 2;
      });
    var i = 0;
    var score = 0;
    var missed = [];
    function show() {
      g.stage.innerHTML = "";
      if (i >= sentences.length) {
        g.stage.append(
          g.finish({
            title: score + " of " + sentences.length + " sentences on the first try.",
            stats: g.hints ? g.plural(g.hints, "hint", "hints") + " used" : "No hints used",
            missed: missed,
            again: function () {
              i = 0;
              score = 0;
              missed = [];
              g.hints = 0;
              show();
            },
            againLabel: "Play again",
          }),
        );
        g.status("Done");
        return;
      }
      var target = sentences[i].split(/\s+/);
      var bank = g.differentOrder(
        target.map(function (w, k) {
          return { w: w, k: k };
        }),
      );
      var line = [];
      var tries = 0;
      var solved = false;
      var lineEl = g.el("div", { class: "lpg-line", "aria-label": "Your sentence" });
      var bankEl = g.el("div", { class: "lpg-bank", "aria-label": "Word bank" });
      var fb = g.el("p", { class: "lpg-fb", "aria-live": "polite" });
      var coach = g.coach("Need a hint?", function () {
        if (line.length < target.length) {
          return (
            "The next word is “" +
            target[line.length] +
            "”. It is word " +
            (line.length + 1) +
            " of " +
            target.length +
            "."
          );
        }
        return "Your line is full. Take one word out, then start with “" + target[0] + "”.";
      });
      function draw() {
        lineEl.innerHTML = "";
        bankEl.innerHTML = "";
        if (!line.length) lineEl.append(g.el("span", { class: "lpg-hint", text: "Tap words to build the sentence." }));
        line.forEach(function (t, pos) {
          lineEl.append(
            g.el("button", {
              type: "button",
              class: "lpg-chip is-placed",
              "aria-label": "Remove " + t.w,
              text: t.w,
              on: {
                click: function () {
                  line.splice(pos, 1);
                  bank.push(t);
                  draw();
                },
              },
            }),
          );
        });
        bank.forEach(function (t, pos) {
          bankEl.append(
            g.el("button", {
              type: "button",
              class: "lpg-chip",
              "aria-label": "Add " + t.w,
              text: t.w,
              on: {
                click: function () {
                  bank.splice(pos, 1);
                  line.push(t);
                  draw();
                  var next = bankEl.querySelector("button") || checkBtn;
                  next.focus();
                },
              },
            }),
          );
        });
      }
      var checkBtn = g.el("button", {
        type: "button",
        class: "lpg-btn",
        text: "Check",
        on: {
          click: function () {
            if (solved) return;
            if (!line.length) {
              fb.textContent = "Choose a word from the bank first.";
              return;
            }
            tries++;
            var words = line.map(function (t) {
              return t.w;
            });
            var built = words.join(" ");
            if (built === target.join(" ")) {
              solved = true;
              if (tries === 1) score++;
              fb.textContent = "Yes! " + built;
              g.say("Correct. " + built);
              i++;
              setTimeout(show, g.RM ? 300 : 900);
            } else if (line.length < target.length) {
              fb.textContent = "Use every word. " + g.plural(bank.length, "word", "words") + " left.";
            } else {
              if (!missed.some(function (m) { return m.a === sentences[i]; }))
                missed.push({ q: "Sentence " + (i + 1), a: sentences[i] });
              var n = 0;
              while (n < target.length && words[n] === target[n]) n++;
              fb.textContent =
                n > 0
                  ? "Good start. The first " +
                    g.plural(n, "word is", "words are") +
                    " right. Check the word after “" +
                    target[n - 1] +
                    "”."
                  : "Not yet. The sentence starts with “" + target[0] + "”.";
            }
            g.say(fb.textContent);
          },
        },
      });
      g.stage.append(
        coach,
        lineEl,
        bankEl,
        g.el("div", { class: "lpg-row" }, [
          checkBtn,
          g.speakBtn(sentences[i]),
          g.el("button", {
            type: "button",
            class: "lpg-btn lpg-ghost",
            text: "Clear",
            on: {
              click: function () {
                bank = bank.concat(line);
                line = [];
                draw();
              },
            },
          }),
        ]),
        fb,
      );
      draw();
      g.progress(i, sentences.length, "Sentence " + (i + 1) + " of " + sentences.length + " · Score " + score);
    }
    show();
  };

  /* ---------- Word Sort ---------- */
  TEMPLATES.sort = function (g, items) {
    var rows = items.filter(function (r) {
      return r[1];
    });
    var groups = [];
    rows.forEach(function (r) {
      var c = r[1].trim();
      if (groups.indexOf(c) < 0) groups.push(c);
    });
    groups = groups.slice(0, 4);
    rows = rows
      .filter(function (r) {
        return groups.indexOf(r[1].trim()) >= 0;
      })
      .slice(0, 16);
    function start() {
      g.hints = 0;
      g.stage.innerHTML = "";
      var words = g.shuffle(
        rows.map(function (r, k) {
          return { w: r[0], g: r[1].trim(), k: k, at: null };
        }),
      );
      var picked = null;
      var wrongSet = {};
      var bank = g.el("div", { class: "lpg-bank", "aria-label": "Words to sort" });
      var bins = g.el("div", { class: "lpg-bins" });
      var fb = g.el("p", { class: "lpg-fb", "aria-live": "polite" });
      var coach = g.coach("Need a hint?", function () {
        var next = words.filter(function (w) {
          return w.at !== w.g;
        })[0];
        if (!next) return "Every word is in its group. Check your sort.";
        return "“" + next.w + "” belongs in “" + next.g + "”. Find it, then choose that group.";
      });
      function draw() {
        bank.innerHTML = "";
        bins.innerHTML = "";
        words
          .filter(function (w) {
            return w.at == null;
          })
          .forEach(function (w) {
            bank.append(
              g.el(
                "button",
                {
                  type: "button",
                  class: "lpg-chip" + (picked === w ? " is-picked" : ""),
                  "aria-pressed": String(picked === w),
                  text: w.w,
                  on: {
                    click: function () {
                      picked = picked === w ? null : w;
                      draw();
                      g.say(picked ? w.w + " picked. Now choose a group." : "");
                    },
                  },
                },
                [g.icon(w.w)].filter(Boolean),
              ),
            );
          });
        groups.forEach(function (name) {
          var inBin = words.filter(function (w) {
            return w.at === name;
          });
          var bin = g.el("div", { class: "lpg-bin" }, [
            g.el("button", {
              type: "button",
              class: "lpg-btn lpg-bin-btn",
              text: "Put in: " + name,
              disabled: picked ? null : true,
              on: {
                click: function () {
                  if (!picked) return;
                  picked.at = name;
                  picked.wrong = false;
                  g.say(picked.w + " is in " + name + ".");
                  picked = null;
                  draw();
                },
              },
            }),
          ]);
          inBin.forEach(function (w) {
            bin.append(
              g.el("button", {
                type: "button",
                class: "lpg-chip is-placed" + (w.wrong ? " is-wrong" : ""),
                "aria-label": w.w + " in " + name + ". Tap to take it back.",
                text: w.w,
                on: {
                  click: function () {
                    w.at = null;
                    draw();
                  },
                },
              }),
            );
          });
          bins.append(bin);
        });
        var sorted = words.filter(function (w) {
          return w.at != null;
        }).length;
        g.progress(sorted, words.length, sorted + " of " + words.length + " sorted");
      }
      var check = g.el("button", {
        type: "button",
        class: "lpg-btn",
        text: "Check my sort",
        on: {
          click: function () {
            var wrong = words.filter(function (w) {
              return w.at != null && w.at !== w.g;
            });
            wrong.forEach(function (w) {
              w.wrong = true;
              wrongSet[w.k] = true;
            });
            var left = words.filter(function (w) {
              return w.at == null;
            }).length;
            if (!wrong.length && !left) {
              var missed = Object.keys(wrongSet)
                .map(function (k) {
                  var w = words.filter(function (x) {
                    return x.k === +k;
                  })[0];
                  return w ? { q: w.w, a: w.g } : null;
                })
                .filter(Boolean);
              fb.textContent = "Every word is in the right group!";
              g.stage.append(
                g.finish({
                  title: "Every word is in the right group!",
                  stats: g.hints ? g.plural(g.hints, "hint", "hints") + " used" : "No hints used",
                  missed: missed,
                  again: start,
                  againLabel: "Play again",
                }),
              );
            } else {
              var parts = [];
              if (wrong.length) {
                parts.push(
                  wrong
                    .slice(0, 3)
                    .map(function (w) {
                      return "“" + w.w + "” belongs in “" + w.g + "”";
                    })
                    .join("; ") + ".",
                );
                parts.push("Take the marked " + (wrong.length === 1 ? "word" : "words") + " out and try again.");
              }
              if (left) parts.push(g.plural(left, "word", "words") + " still to sort.");
              fb.textContent = parts.join(" ");
            }
            g.say(fb.textContent);
            draw();
          },
        },
      });
      g.stage.append(coach, bank, bins, g.el("div", { class: "lpg-row" }, [check]), fb);
      draw();
    }
    if (groups.length < 2) {
      g.stage.append(g.el("p", { class: "lpg-empty", text: "Word Sort needs at least two groups: word, group." }));
      return;
    }
    start();
  };

  /* ---------- Fill the Frame (cloze) ---------- */
  TEMPLATES.frame = function (g, items) {
    var qs = items
      .map(function (r) {
        var s = r.join(", ");
        var m = /\[([^\]]+)\]/.exec(s);
        return m ? { text: s, answer: m[1].trim() } : null;
      })
      .filter(Boolean);
    if (!qs.length) {
      g.stage.append(
        g.el("p", { class: "lpg-empty", text: "Mark the missing word in each sentence with [square brackets]." }),
      );
      return;
    }
    var bank = qs
      .map(function (q) {
        return q.answer;
      })
      .filter(function (w, k, a) {
        return a.indexOf(w) === k;
      });
    var i = 0;
    var score = 0;
    var missed = [];
    function show() {
      g.stage.innerHTML = "";
      if (i >= qs.length) {
        g.stage.append(
          g.finish({
            title: score + " of " + qs.length + " on the first try.",
            stats: g.hints ? g.plural(g.hints, "hint", "hints") + " used" : "No hints used",
            missed: missed,
            again: function () {
              i = 0;
              score = 0;
              missed = [];
              g.hints = 0;
              show();
            },
            againLabel: "Play again",
          }),
        );
        g.status("Done");
        return;
      }
      var q = qs[i];
      var parts = q.text.split(/\[[^\]]+\]/);
      var tries = 0;
      var solved = false;
      var fb = g.el("p", { class: "lpg-fb", "aria-live": "polite" });
      var sentence = g.el("p", { class: "lpg-big lpg-sentence" }, [
        parts[0],
        g.el("span", { class: "lpg-blank", text: "_____" }),
        parts.slice(1).join(""),
      ]);
      var coach = g.coach("Need a hint?", function () {
        var letters = q.answer.replace(/\s+/g, "").length;
        return (
          "The missing word starts with “" +
          q.answer.charAt(0) +
          "” and has " +
          g.plural(letters, "letter", "letters") +
          ". Read the words on both sides of the blank."
        );
      });
      function check(value) {
        if (solved) return;
        var word = String(value == null ? "" : value).trim();
        if (!word) {
          fb.textContent = "Choose or type a word first.";
          return;
        }
        tries++;
        if (g.norm(word) === g.norm(q.answer)) {
          solved = true;
          if (tries === 1) score++;
          sentence.querySelector(".lpg-blank").textContent = q.answer;
          sentence.querySelector(".lpg-blank").classList.add("is-filled");
          fb.textContent = "Yes! " + q.text.replace(/\[|\]/g, "");
          g.say(fb.textContent);
          i++;
          setTimeout(show, g.RM ? 300 : 1000);
        } else {
          if (!missed.some(function (m) { return m.a === q.answer; }))
            missed.push({ q: q.text.replace(/\[[^\]]+\]/g, "_____").replace(/\[|\]/g, ""), a: q.answer });
          fb.textContent =
            "“" + word + "” does not fit this sentence. Read the words before and after the blank, then try another word.";
          g.say(fb.textContent);
        }
      }
      var answerUi;
      if (g.game.opts.bank !== false) {
        answerUi = g.el("div", { class: "lpg-bank", "aria-label": "Word bank" });
        g.shuffle(bank).forEach(function (w) {
          answerUi.append(
            g.el("button", {
              type: "button",
              class: "lpg-chip",
              text: w,
              on: {
                click: function () {
                  check(w);
                },
              },
            }),
          );
        });
      } else {
        var input = g.el("input", { type: "text", class: "lpg-input", "aria-label": "Missing word" });
        answerUi = g.el(
          "form",
          {
            class: "lpg-row",
            on: {
              submit: function (e) {
                e.preventDefault();
                check(input.value);
              },
            },
          },
          [input, g.el("button", { type: "submit", class: "lpg-btn", text: "Check" })],
        );
      }
      g.stage.append(sentence);
      var hear = g.speakBtn(q.text.replace(/\[[^\]]+\]/, "blank"));
      if (hear) g.stage.append(hear);
      g.stage.append(coach, answerUi, fb);
      g.progress(i, qs.length, "Sentence " + (i + 1) + " of " + qs.length + " · Score " + score);
    }
    show();
  };

  /* ---------- Speed Review (timer off unless turned on) ---------- */
  TEMPLATES.speed = function (g, items) {
    var qs = items.filter(function (r) {
      return r[1];
    });
    if (qs.length < 2) {
      g.stage.append(g.el("p", { class: "lpg-empty", text: "Speed Review needs at least two lines: question, answer." }));
      return;
    }
    var timerOn = !!g.game.opts.timer;
    var order, i, score, left, tick, missed;
    function start() {
      g.hints = 0;
      order = g.shuffle(qs);
      i = 0;
      score = 0;
      left = 60;
      missed = [];
      clearInterval(tick);
      if (timerOn)
        tick = setInterval(function () {
          left--;
          if (left <= 0) {
            clearInterval(tick);
            end(true);
          } else g.progress(60 - left, 60, "Score " + score + " · " + left + "s");
        }, 1000);
      show();
    }
    function end(byTimer) {
      clearInterval(tick);
      g.stage.innerHTML = "";
      var answered = Math.min(i, order.length);
      if (byTimer)
        order.slice(answered).forEach(function (q) {
          if (!missed.some(function (m) { return m.a === q[1]; })) missed.push({ q: q[0], a: q[1] });
        });
      var line = "Score: " + score + " of " + answered;
      g.stage.append(
        g.finish({
          title: line,
          stats:
            (byTimer ? "Time is up. " : "") +
            (g.hints ? g.plural(g.hints, "hint", "hints") + " used" : "No hints used"),
          missed: missed,
          reviewTitle: "Say these again",
          reviewNote: "Say each answer in a full sentence before you play again.",
          again: start,
          againLabel: "Play again",
        }),
      );
      g.status("Done");
    }
    function show() {
      if (i >= order.length) return end(false);
      g.stage.innerHTML = "";
      var q = order[i];
      var others = g
        .shuffle(
          qs
            .filter(function (r) {
              return r !== q && g.norm(r[1]) !== g.norm(q[1]);
            })
            .map(function (r) {
              return r[1];
            }),
        )
        .filter(function (a, k, arr) {
          return arr.indexOf(a) === k;
        })
        .slice(0, 3);
      var choices = g.shuffle([q[1]].concat(others));
      var fb = g.el("p", { class: "lpg-fb", "aria-live": "polite" });
      var list = g.el("div", { class: "lpg-choices" });
      var tries = 0;
      var solved = false;
      var letters = "ABCDEFGH";
      var buttons = [];
      var coach = g.coach("Need a hint?", function () {
        var open = buttons.filter(function (b) {
          return !b.disabled && b.dataset.right !== "1";
        });
        if (!open.length) return "One choice is left. Choose it.";
        var pick = open[Math.floor(Math.random() * open.length)];
        pick.disabled = true;
        pick.classList.add("is-out");
        pick.setAttribute("aria-label", "Eliminated choice");
        return "One wrong choice is gone. Read the others again and choose.";
      });
      choices.forEach(function (c, k) {
        var b = g.el(
          "button",
          {
            type: "button",
            class: "lpg-choice",
            "data-right": c === q[1] ? "1" : "0",
            on: {
              click: function () {
                if (solved || b.disabled) return;
                tries++;
                if (c === q[1]) {
                  solved = true;
                  if (tries === 1) score++;
                  b.classList.add("is-right");
                  b.disabled = true;
                  fb.textContent = "Yes! " + c;
                  i++;
                  setTimeout(show, g.RM ? 250 : 700);
                } else {
                  b.classList.add("is-wrong");
                  b.disabled = true;
                  if (!missed.some(function (m) { return m.a === q[1]; })) missed.push({ q: q[0], a: q[1] });
                  var owner = qs.filter(function (r) {
                    return g.norm(r[1]) === g.norm(c) && g.norm(r[0]) !== g.norm(q[0]);
                  })[0];
                  fb.textContent = owner
                    ? "Not that one. “" + c + "” is the answer for “" + owner[0] + "”."
                    : "Not that one. Read the question again, then choose another.";
                }
                g.say(fb.textContent);
                g.status("Score " + score + (timerOn ? " · " + left + "s" : ""));
              },
            },
          },
          [g.el("span", { class: "lpg-key", "aria-hidden": "true", text: letters.charAt(k) }), g.el("span", { text: c })],
        );
        buttons.push(b);
        list.append(b);
      });
      list.addEventListener("keydown", function (e) {
        var m = /^([1-8])$/.exec(e.key || "");
        var idx = m ? +m[1] - 1 : letters.toLowerCase().indexOf(String(e.key || "").toLowerCase());
        if (idx >= 0 && idx < buttons.length) {
          if (String(e.key || "").length === 1) {
            e.preventDefault();
            if (!buttons[idx].disabled) buttons[idx].click();
          }
        }
      });
      var next = g.el("button", {
        type: "button",
        class: "lpg-btn",
        text: "Next question",
        hidden: true,
        on: {
          click: function () {
            i++;
            show();
          },
        },
      });
      // A revealed answer stays on screen until the student says it and presses Next. 1.4 s was too short to
      // read a sentence in a second language.
      var skip = g.el("button", {
        type: "button",
        class: "lpg-btn lpg-ghost lpg-small",
        text: "Show the answer",
        on: {
          click: function () {
            if (solved) return;
            solved = true;
            if (!missed.some(function (m) { return m.a === q[1]; })) missed.push({ q: q[0], a: q[1] });
            fb.textContent = "The answer is “" + q[1] + "”. Say it in a sentence, then press Next question.";
            g.say(fb.textContent);
            buttons.forEach(function (b) {
              b.disabled = true;
            });
            skip.hidden = true;
            next.hidden = false;
            next.focus();
          },
        },
      });
      g.stage.append(g.el("p", { class: "lpg-big" }, [g.icon(q[0]), q[0]]));
      var hear = g.speakBtn(q[0]);
      if (hear) g.stage.append(hear);
      g.stage.append(coach, list, fb, g.el("div", { class: "lpg-row" }, [skip, next]));
      list.querySelector("button").focus({ preventScroll: true });
      g.progress(
        timerOn ? 60 - left : i,
        timerOn ? 60 : order.length,
        "Question " + (i + 1) + " of " + order.length + " · Score " + score + (timerOn ? " · " + left + "s" : ""),
      );
    }
    start();
  };

  window.LPGame = { mount: mount, templates: Object.keys(TEMPLATES) };
})();

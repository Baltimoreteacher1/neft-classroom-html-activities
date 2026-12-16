// WIDA Practice in Every Class — the activity players, one per activity type in the class packs.
// Each player is (host, act, ctx) => cleanup. ctx = { level, unit, finish(), speakRate }.
// Rules every player keeps: a wrong answer teaches (it says why or what to look for), the answer is never shown before
// the learner has tried, there is no timer, and every audio cue has a text alternative.

import {
  LEVEL_KEY,
  announce,
  canSpeak,
  containsWord,
  feedback,
  h,
  icon,
  listenButton,
  overlap,
  prettyFrame,
  progressBar,
  rateFor,
  recorder,
  shuffle,
  speak,
  stopSpeaking,
} from "./wida-core.js";

const LETTERS = ["A", "B", "C", "D", "E"];
const quote = (t) => `“${t}”`;

function choiceButtons(options, onPick, { two = false } = {}) {
  const box = h("div", { class: `wd-choices${two ? " wd-choices--2" : ""}`, role: "group" });
  const buttons = options.map((opt, i) =>
    h(
      "button",
      { type: "button", class: "wd-choice", onclick: () => onPick(i, buttons) },
      h("span", { class: "wd-choice__key", "aria-hidden": "true" }, LETTERS[i]),
      h("span", {}, opt),
    ),
  );
  box.append(...buttons);
  return { box, buttons };
}
function lockChoices(buttons, rightIndex) {
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === rightIndex) b.classList.add("is-right");
    else if (!b.classList.contains("is-wrong")) b.classList.add("is-faded");
  });
}
const nextBtn = (label, onclick, cls = "wd-btn wd-btn--primary") =>
  h("button", { type: "button", class: cls, onclick }, h("span", {}, label), icon("arrowR"));

/** The big round listen control used by the listening activities. */
function listenPanel({ title, sub, getText, level, onPlayed, allowSlow = true }) {
  let slow = false;
  let plays = 0;
  const btn = h("button", { type: "button", class: "wd-listen__btn", "aria-label": `Play: ${title}` }, icon("play"));
  const count = h("span", {}, sub);
  const panel = h("div", { class: "wd-listen" }, btn, h("div", { class: "wd-listen__meta" }, h("strong", {}, title), count));
  let playing = false;
  btn.addEventListener("click", async () => {
    if (playing) {
      stopSpeaking();
      return;
    }
    playing = true;
    btn.classList.add("is-playing");
    btn.replaceChildren(icon("stop"));
    btn.setAttribute("aria-label", `Stop: ${title}`);
    await speak(getText(), { rate: rateFor(level, slow) });
    playing = false;
    plays++;
    btn.classList.remove("is-playing");
    btn.replaceChildren(icon("play"));
    btn.setAttribute("aria-label", `Play again: ${title}`);
    count.textContent = `Played ${plays} time${plays === 1 ? "" : "s"}. Play it again any time.`;
    onPlayed?.(plays);
  });
  if (allowSlow) {
    const slowBtn = h(
      "button",
      { type: "button", class: "wd-btn wd-btn--ghost wd-listen__slow", "aria-pressed": "false" },
      icon("turtle"),
      h("span", {}, "Slower"),
    );
    slowBtn.addEventListener("click", () => {
      slow = !slow;
      slowBtn.setAttribute("aria-pressed", String(slow));
    });
    panel.append(slowBtn);
  }
  if (!canSpeak()) {
    count.textContent = "Read-aloud is not available in this browser. Ask a partner or your teacher to read it to you.";
    // Without speech the text must be reachable, or the activity cannot be done at all.
    queueMicrotask(() => onPlayed?.(0, true));
  }
  return panel;
}

// =============================================================================================== LISTENING

/** Listen and rebuild: listen → catch key words → order the ideas → retell. */
function listenRebuild(host, act, ctx) {
  const steps = ["Listen", "Catch the key words", "Put the ideas in order", "Retell it"];
  const bar = progressBar("Step");
  const body = h("div");
  host.append(bar, body);
  let step = 0;
  let canShowText = false;

  const transcript = () => h("div", { class: "wd-transcript" }, act.text);
  const replay = () =>
    listenPanel({
      title: "The story",
      sub: "Listen again any time.",
      getText: () => act.text,
      level: ctx.level,
      onPlayed: (_n, noSpeech) => {
        if (noSpeech) canShowText = true;
      },
    });

  function show() {
    bar.setText(`Step ${step + 1} of ${steps.length}: ${steps[step]}`, ((step + 1) / steps.length) * 100);
    body.replaceChildren();
    if (step === 0) {
      const go = nextBtn("I listened. Next", () => {
        step = 1;
        show();
      });
      go.disabled = true;
      const textHost = h("div");
      const panel = listenPanel({
        title: "Listen to the story",
        sub: ctx.level === "1_2" ? "Listen two times. Close your eyes and picture it." : "Listen once or twice. Picture what happens.",
        getText: () => act.text,
        level: ctx.level,
        onPlayed: (_n, noSpeech) => {
          go.disabled = false;
          if (noSpeech) textHost.replaceChildren(transcript());
        },
      });
      body.append(
        h("p", { class: "wd-q" }, "Listen to a short story from this unit. You will not see the words yet."),
        panel,
        textHost,
        h("div", { class: "wd-row wd-row--end wd-actions" }, go),
      );
    } else if (step === 1) {
      const fb = feedback();
      const tokens = act.wordPool.map((w) =>
        h("button", { type: "button", class: "wd-token", "aria-pressed": "false", onclick: (e) => toggle(e.currentTarget) }, w),
      );
      function toggle(btn) {
        if (btn.dataset.locked) return;
        btn.setAttribute("aria-pressed", btn.getAttribute("aria-pressed") === "true" ? "false" : "true");
      }
      const keys = new Set(act.keyWords.map((w) => w.toLowerCase()));
      const check = h("button", { type: "button", class: "wd-btn wd-btn--teal" }, icon("check"), h("span", {}, "Check my words"));
      const go = nextBtn("Next", () => {
        step = 2;
        show();
      });
      go.hidden = true;
      check.addEventListener("click", () => {
        let caught = 0;
        let extra = 0;
        for (const t of tokens) {
          const picked = t.getAttribute("aria-pressed") === "true";
          const isKey = keys.has(t.textContent.toLowerCase());
          t.classList.remove("is-right", "is-wrong", "is-missed");
          if (picked && isKey) {
            t.classList.add("is-right");
            caught++;
          } else if (picked && !isKey) {
            t.classList.add("is-wrong");
            extra++;
          } else if (!picked && isKey) t.classList.add("is-missed");
        }
        if (caught === keys.size && extra === 0) {
          fb.set("good", `Great listening! You caught all ${keys.size} key words.`);
          tokens.forEach((t) => {
            t.dataset.locked = "1";
          });
          check.hidden = true;
          go.hidden = false;
          go.firstChild.textContent = "Next";
        } else {
          const parts = [`You caught ${caught} of ${keys.size} key words.`];
          if (extra) parts.push(`${extra} word${extra === 1 ? " was" : "s were"} not in the story (red).`);
          if (caught < keys.size) parts.push("Dashed words were in the story. Listen again and try.");
          fb.set("try", parts.join(" "));
          go.hidden = false;
          go.firstChild.textContent = "Keep going";
        }
      });
      body.append(
        h("p", { class: "wd-q" }, "Which words did you hear in the story? Tap them."),
        replay(),
        h("div", { class: "wd-tokens", role: "group", "aria-label": "Words" }, tokens),
        fb,
        h("div", { class: "wd-row wd-row--end wd-actions" }, check, go),
      );
    } else if (step === 2) {
      const fb = feedback();
      let order = [...act.ideaOrder];
      const list = h("ol", { class: "wd-order" });
      let solved = false;
      function draw(focusIdx) {
        list.replaceChildren(
          ...order.map((ideaIdx, pos) => {
            const up = h("button", { type: "button", class: "wd-icon-btn", "aria-label": `Move up: ${act.ideas[ideaIdx]}`, disabled: pos === 0 || solved }, icon("up"));
            const down = h(
              "button",
              { type: "button", class: "wd-icon-btn", "aria-label": `Move down: ${act.ideas[ideaIdx]}`, disabled: pos === order.length - 1 || solved },
              icon("down"),
            );
            up.addEventListener("click", () => move(pos, -1, "up"));
            down.addEventListener("click", () => move(pos, 1, "down"));
            return h(
              "li",
              { "data-idea": ideaIdx },
              h("span", { class: "wd-order__n", "aria-hidden": "true" }, pos + 1),
              h("span", {}, act.ideas[ideaIdx]),
              h("span", { class: "wd-order__btns" }, up, down),
            );
          }),
        );
        if (focusIdx) list.querySelectorAll("li")[focusIdx.pos]?.querySelector(`[aria-label^="Move ${focusIdx.dir}"]`)?.focus();
      }
      function move(pos, delta, dir) {
        const to = pos + delta;
        if (to < 0 || to >= order.length) return;
        [order[pos], order[to]] = [order[to], order[pos]];
        draw({ pos: to, dir });
        fb.clear();
      }
      draw();
      const check = h("button", { type: "button", class: "wd-btn wd-btn--teal" }, icon("check"), h("span", {}, "Check the order"));
      const go = nextBtn("Next", () => {
        step = 3;
        show();
      });
      go.hidden = true;
      check.addEventListener("click", () => {
        const items = [...list.querySelectorAll("li")];
        let right = 0;
        items.forEach((li, pos) => {
          const ok = Number(li.dataset.idea) === pos;
          li.classList.toggle("is-right", ok);
          li.classList.toggle("is-wrong", !ok);
          if (ok) right++;
        });
        if (right === items.length) {
          solved = true;
          draw();
          [...list.querySelectorAll("li")].forEach((li) => li.classList.add("is-right"));
          fb.set("good", "That is the order of the story. Now you are ready to retell it.");
          check.hidden = true;
          go.hidden = false;
        } else {
          fb.set("try", `${right} of ${items.length} are in the right place (green). Listen again for what happens first, next and last.`);
        }
      });
      body.append(
        h("p", { class: "wd-q" }, "Put the ideas in the order you heard them."),
        replay(),
        list,
        fb,
        h("div", { class: "wd-row wd-row--end wd-actions" }, check, go),
      );
    } else {
      const ta = h("textarea", { rows: 5, id: "wdRetell", placeholder: "Write or say your retell here…" });
      const checks = act.keyWords.map((w) => ({ w, dot: h("span", { class: "wd-auto", "aria-hidden": "true" }, "✓"), text: h("span", {}, `I used “${w}”`) }));
      const update = () => {
        for (const c of checks) c.dot.classList.toggle("is-on", containsWord(ta.value, c.w));
      };
      ta.addEventListener("input", update);
      const textHost = h("div");
      const reveal = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("eye"), h("span", {}, "Show the story"));
      reveal.addEventListener("click", () => {
        textHost.replaceChildren(h("p", { class: "wd-label" }, "The story you heard"), transcript());
        reveal.hidden = true;
      });
      const finish = h("button", { type: "button", class: "wd-btn wd-btn--primary" }, icon("check"), h("span", {}, "I retold it"));
      finish.addEventListener("click", () => {
        ctx.finish("You listened, sorted the ideas and retold the story.");
      });
      const rec = recorder({ prompt: "Retell it out loud, or write it below." });
      cleanups.push(() => rec.stop());
      body.append(
        h("p", { class: "wd-q" }, "Retell the story in your own words. Use the starter and the key words."),
        h("div", { class: "wd-split" },
          h("div", {},
            h("label", { class: "wd-field", for: "wdRetell" }, h("span", {}, "My retell"), h("span", { class: "wd-frame" }, prettyFrame(act.frame)), ta),
            rec.el,
            textHost,
          ),
          h("aside", { class: "wd-side", "aria-label": "Key words" }, h("h3", {}, "Key words"), h("ul", { class: "wd-checklist" }, checks.map((c) => h("li", {}, c.dot, c.text)))),
        ),
        h("div", { class: "wd-row wd-row--between wd-actions" }, reveal, finish),
      );
    }
  }
  const cleanups = [];
  show();
  return () => cleanups.forEach((f) => f());
}

/** Hear it, find it: a meaning is read aloud; choose the word. */
function hearWord(host, act, ctx) {
  const bar = progressBar("Word");
  const body = h("div");
  host.append(bar, body);
  let i = 0;
  let firstTry = 0;
  function show() {
    const it = act.items[i];
    bar.update(i, act.items.length);
    const fb = feedback();
    let tries = 0;
    const textHost = h("div");
    const { box, buttons } = choiceButtons(it.options, (pick) => {
      tries++;
      if (pick === it.answer) {
        if (tries === 1) firstTry++;
        lockChoices(buttons, it.answer);
        fb.set(
          "good",
          h("strong", {}, `${it.icon ? `${it.icon} ` : ""}${it.term}`),
          ` means ${it.say}.`,
          it.es ? h("span", {}, ` In Spanish: `, h("em", {}, it.es), ".") : null,
          h("br"),
          h("span", {}, `Example: ${it.example}`),
        );
        go.hidden = false;
        go.focus();
        announce(`Right. ${it.term}.`);
      } else {
        buttons[pick].classList.add("is-wrong");
        buttons[pick].disabled = true;
        fb.set("try", `Not “${it.options[pick]}”. Listen to the meaning again.`);
        if (tries >= 1 && ctx.level === "1_2") textHost.replaceChildren(h("div", { class: "wd-transcript" }, it.say));
      }
    });
    const go = nextBtn(i === act.items.length - 1 ? "Finish" : "Next word", () => {
      i++;
      if (i < act.items.length) show();
      else {
        ctx.finish(`You matched ${firstTry} of ${act.items.length} words on the first try.`);
      }
    });
    go.hidden = true;
    const showText = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("eye"), h("span", {}, "Show the words"));
    showText.addEventListener("click", () => {
      textHost.replaceChildren(h("div", { class: "wd-transcript" }, it.say));
      showText.hidden = true;
    });
    body.replaceChildren(
      h("p", { class: "wd-q" }, "Listen to the meaning. Which word is it?"),
      listenPanel({
        title: "Play the meaning",
        sub: "Listen, then choose.",
        getText: () => it.say,
        level: ctx.level,
        allowSlow: true,
        onPlayed: (_n, noSpeech) => {
          if (noSpeech) textHost.replaceChildren(h("div", { class: "wd-transcript" }, it.say));
        },
      }),
      box,
      textHost,
      fb,
      h("div", { class: "wd-row wd-row--between wd-actions" }, showText, go),
    );
  }
  show();
}

/** True or not true: a statement about a unit word is read aloud. */
function trueOrNot(host, act, ctx) {
  const bar = progressBar("Sentence");
  const body = h("div");
  host.append(bar, body);
  let i = 0;
  let right = 0;
  function show() {
    const it = act.items[i];
    bar.update(i, act.items.length);
    const fb = feedback();
    const textHost = h("div");
    const { box, buttons } = choiceButtons(["True", "Not true"], (pick) => {
      const correct = (pick === 0) === it.truth;
      if (correct) right++;
      buttons[pick].classList.add(correct ? "is-right" : "is-wrong");
      buttons.forEach((b) => {
        b.disabled = true;
      });
      if (!correct) buttons[pick === 0 ? 1 : 0].classList.add("is-right");
      const truthLine = h("span", {}, h("strong", {}, quote(it.term)), ` means ${it.def}.`);
      if (it.truth) fb.set(correct ? "good" : "try", correct ? "Yes, that is true. " : "It was true. ", truthLine);
      else
        fb.set(
          correct ? "good" : "try",
          correct ? "Right, that is not true. " : "That one was not true. ",
          `You heard the meaning of “${it.heard}”. `,
          truthLine,
        );
      textHost.replaceChildren(h("div", { class: "wd-transcript" }, it.say));
      go.hidden = false;
      go.focus();
    }, { two: true });
    box.classList.add("wd-tf");
    const go = nextBtn(i === act.items.length - 1 ? "Finish" : "Next sentence", () => {
      i++;
      if (i < act.items.length) show();
      else ctx.finish(`You decided ${right} of ${act.items.length} correctly.`);
    });
    go.hidden = true;
    body.replaceChildren(
      h("p", { class: "wd-q" }, "Listen to the sentence. Is it true?"),
      listenPanel({
        title: "Play the sentence",
        sub: "Listen for the word, then the meaning.",
        getText: () => it.say,
        level: ctx.level,
        onPlayed: (_n, noSpeech) => {
          if (noSpeech) textHost.replaceChildren(h("div", { class: "wd-transcript" }, it.say));
        },
      }),
      box,
      textHost,
      fb,
      h("div", { class: "wd-row wd-row--end wd-actions" }, go),
    );
  }
  show();
}

// =============================================================================================== SPEAKING

function framesFor(unit, level) {
  return unit.frames?.[LEVEL_KEY[level]] || unit.frames?.l3_4 || [];
}
function frameList(frames, level) {
  return h(
    "ul",
    { class: "wd-frames" },
    frames.map((f) =>
      h(
        "li",
        {},
        h("span", {}, prettyFrame(f)),
        listenButton(() => prettyFrame(f).replace(/_{3,}/g, " blank "), {
          label: "",
          ariaLabel: `Listen: ${prettyFrame(f)}`,
          level,
          cls: "wd-icon-btn",
        }),
      ),
    ),
  );
}

/** Talk cards: partner conversation, one card at a time. */
function talk(host, act, ctx) {
  const bar = progressBar("Card");
  const body = h("div");
  host.append(bar, body);
  let i = 0;
  const seen = new Set();
  const rec = recorder({ prompt: "Optional: record your answer and listen back." });
  const checks = [
    "I started with the sentence starter.",
    "I gave a reason (because, so, since…).",
    "I used at least one unit word.",
    "My partner asked the follow-up question.",
  ];
  function show() {
    seen.add(i);
    const c = act.cards[i];
    bar.update(i, act.cards.length);
    const speaker = i % 2 === 0 ? act.roles.a : act.roles.b;
    const listener = i % 2 === 0 ? act.roles.b : act.roles.a;
    const prev = h("button", { type: "button", class: "wd-btn wd-btn--ghost", disabled: i === 0 }, icon("arrowL"), h("span", {}, "Back"));
    prev.addEventListener("click", () => {
      i--;
      show();
    });
    const last = i === act.cards.length - 1;
    const next = nextBtn(last ? "Finish" : "Next card", () => {
      if (last) ctx.finish("Every card talked through. Switch roles and try the cards again tomorrow.");
      else {
        i++;
        show();
      }
    });
    body.replaceChildren(
      h(
        "div",
        { class: "wd-split" },
        h(
          "div",
          {},
          h(
            "div",
            { class: "wd-talk-card" },
            h("div", { class: "wd-roles" }, h("span", { class: "wd-chip" }, `Partner A: ${speaker}`), h("span", { class: "wd-chip wd-chip--plain" }, `Partner B: ${listener}`)),
            h("p", { class: "wd-talk-card__q" }, c.prompt),
            h("span", { class: "wd-talk-card__starter" }, prettyFrame(c.starter)),
            h("p", { class: "wd-talk-card__follow" }, `Partner B asks: ${c.followUp}`),
            h("div", { class: "wd-row", style: "justify-content:center;margin-top:12px" }, listenButton(() => c.prompt, { label: "Hear the question", level: ctx.level })),
          ),
          rec.el,
        ),
        h(
          "aside",
          { class: "wd-side", "aria-label": "Talk help" },
          h("h3", {}, "Sentence starters"),
          frameList(framesFor(ctx.unit, ctx.level), ctx.level),
          act.moves?.length ? [h("h3", { style: "margin-top:14px" }, "Talk moves"), h("ul", { class: "wd-checklist" }, act.moves.map((m) => h("li", {}, typeof m === "string" ? m : [h("b", {}, `${m.label}: `), prettyFrame(m.stem || "")])))] : null,
          h("h3", { style: "margin-top:14px" }, "Check yourself"),
          h("div", { class: "wd-checklist" }, checks.map((t, k) => h("label", {}, h("input", { type: "checkbox", name: `talk-${k}` }), h("span", {}, t)))),
        ),
      ),
      h("div", { class: "wd-row wd-row--between wd-actions" }, prev, next),
    );
  }
  show();
  return () => rec.stop();
}

/** Info gap: two partners, two screens, ask and tell to fill the gap. */
function infoGap(host, act, ctx) {
  const body = h("div");
  host.append(body);
  function pickRole() {
    const card = (key) =>
      h(
        "button",
        { type: "button", class: "wd-choice", style: "flex-direction:column;align-items:flex-start;min-height:120px", onclick: () => play(key) },
        h("strong", { style: "font-size:1.2rem;color:var(--navy)" }, `I am ${key === "a" ? "Partner A" : "Partner B"}`),
        h("span", {}, act[key].title),
        h("small", { style: "color:var(--muted)" }, `You know about: ${act[key].has.map((x) => x.k).join(", ")}`),
      );
    body.replaceChildren(
      h("p", { class: "wd-q" }, act.goal),
      h("p", { class: "wd-sub" }, "Sit with a partner. Each of you opens this activity on your own screen and picks a different card. Do not show your screen!"),
      h("div", { class: "wd-choices wd-choices--2" }, card("a"), card("b")),
    );
  }
  function play(key) {
    const me = act[key];
    const other = act[key === "a" ? "b" : "a"];
    const fb = feedback();
    const inputs = me.needs.map((need, k) => {
      const input = h("input", { type: "text", id: `wdGap${k}`, autocomplete: "off", placeholder: "Ask your partner, then write it here" });
      return { need, input, wrap: h("label", { class: "wd-field", for: `wdGap${k}` }, h("span", {}, need), input), reveal: h("div") };
    });
    const check = h("button", { type: "button", class: "wd-btn wd-btn--teal" }, icon("check"), h("span", {}, "Check my notes"));
    let attempts = 0;
    check.addEventListener("click", () => {
      attempts++;
      let ok = 0;
      for (const it of inputs) {
        const fact = other.has.find((x) => x.k === it.need);
        const good = fact && overlap(it.input.value, fact.v) >= 0.5;
        it.input.style.borderColor = good ? "var(--good)" : "var(--warn)";
        if (good) ok++;
        if (!good && attempts >= 2 && fact) it.reveal.replaceChildren(h("p", { class: "wd-feedback is-info" }, `Your partner's card says: ${fact.v}`));
        else it.reveal.replaceChildren();
      }
      if (ok === inputs.length) {
        fb.set("good", "You found every fact by asking and listening. Now tell your partner one thing you both learned.");
        done.hidden = false;
      } else if (attempts === 1) {
        fb.set("try", `${ok} of ${inputs.length} match your partner's card. Ask again: “Can you say that again, please?”`);
      } else {
        fb.set("info", "Compare your notes with your partner's words below, then fix them together.");
        done.hidden = false;
      }
    });
    const done = nextBtn("We finished", () => ctx.finish("You asked, listened and told. That is real conversation."));
    done.hidden = true;
    const swap = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, h("span", {}, "Switch card"));
    swap.addEventListener("click", pickRole);
    body.replaceChildren(
      h("p", { class: "wd-q" }, act.goal),
      h(
        "div",
        { class: "wd-gap" },
        h(
          "section",
          { class: "wd-gap__side", style: "background:var(--teal-tint)", "aria-label": "Facts you know" },
          h("h3", {}, `${me.title}: what you know`),
          h("p", { class: "wd-sub", style: "margin:0 0 10px" }, "Tell these when your partner asks."),
          h("ul", { class: "wd-facts" }, me.has.map((x) => h("li", {}, h("b", {}, x.k), x.v))),
          h("h3", {}, "Tell"),
          h("ul", { class: "wd-frames" }, act.tellFrames.map((f) => h("li", {}, prettyFrame(f)))),
        ),
        h(
          "section",
          { class: "wd-gap__side", "aria-label": "Facts you need" },
          h("h3", {}, "What you need to find out"),
          h("h3", { style: "font-size:1.0625rem;color:var(--muted);margin:0 0 6px" }, "Ask"),
          h("ul", { class: "wd-frames", style: "margin-bottom:12px" }, act.askFrames.map((f) => h("li", {}, prettyFrame(f)))),
          inputs.map((it) => [it.wrap, it.reveal]),
        ),
      ),
      fb,
      h("div", { class: "wd-row wd-row--between wd-actions" }, swap, h("div", { class: "wd-row" }, check, done)),
    );
    inputs[0]?.input.focus();
  }
  pickRole();
}

/** Say it like an expert: echo the mentor sentence, then make your own. */
function mentorSpeak(host, act, ctx) {
  const bar = progressBar("Step");
  const body = h("div");
  host.append(bar, body);
  const rec = recorder({ prompt: "Record yourself saying the whole sentence." });
  let step = 0;
  function show() {
    const titles = ["Listen to the expert", "Say it piece by piece", "Make it yours"];
    bar.setText(`Step ${step + 1} of 3: ${titles[step]}`, ((step + 1) / 3) * 100);
    if (step === 0) {
      const go = nextBtn("Next", () => {
        step = 1;
        show();
      });
      body.replaceChildren(...[
        h("p", { class: "wd-q" }, "Listen to how an expert says it."),
        listenPanel({ title: "Play the expert sentence", sub: "Listen for the reason word.", getText: () => act.text, level: ctx.level }),
        h("div", { class: "wd-transcript" }, act.text),
        act.gist ? h("p", { class: "wd-sub", style: "margin-top:10px" }, act.gist) : null,
        h("div", { class: "wd-row wd-row--end wd-actions" }, go),
      ].filter(Boolean));
    } else if (step === 1) {
      const chunks = act.chunks.length ? act.chunks : [{ text: act.text, role: "Sentence" }];
      const buttons = chunks.map((c) =>
        h("button", { type: "button", class: "wd-chunk" }, h("small", {}, c.role || ""), c.text),
      );
      buttons.forEach((b, k) =>
        b.addEventListener("click", async () => {
          buttons.forEach((x) => x.classList.remove("is-playing"));
          b.classList.add("is-playing");
          await speak(chunks[k].text, { rate: rateFor(ctx.level, true) });
          b.classList.remove("is-playing");
        }),
      );
      const ask = h("ul", { class: "wd-checklist" }, chunks.filter((c) => c.ask).map((c) => h("li", {}, h("span", { class: "wd-auto is-on", "aria-hidden": "true" }, "?"), h("span", {}, c.ask))));
      const back = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("arrowL"), h("span", {}, "Back"));
      back.addEventListener("click", () => {
        step = 0;
        show();
      });
      body.replaceChildren(...[
        h("p", { class: "wd-q" }, "Tap each piece to hear it. Say it after you hear it. Then say the whole sentence."),
        h("div", { class: "wd-chunks" }, buttons),
        rec.el,
        ask.childNodes.length ? h("div", { class: "wd-side", style: "margin-top:14px" }, h("h3", {}, "Talk about it with a partner"), ask) : null,
        h("div", { class: "wd-row wd-row--between wd-actions" }, back, nextBtn("Next", () => { step = 2; show(); })),
      ].filter(Boolean));
    } else {
      const ta = h("textarea", { rows: 3, id: "wdMine", placeholder: "Plan your sentence here (optional)…" });
      const back = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("arrowL"), h("span", {}, "Back"));
      back.addEventListener("click", () => {
        step = 1;
        show();
      });
      const conn = h("div", { class: "wd-bank" }, (act.connectors || []).map((c) => h("span", {}, c)));
      body.replaceChildren(
        h("p", { class: "wd-q" }, "Now say a sentence of your own about this unit. Pick a starter."),
        frameList(framesFor(ctx.unit, ctx.level), ctx.level),
        h("p", { class: "wd-label", style: "margin-top:14px" }, "Joining words to try"),
        conn,
        h("label", { class: "wd-field", for: "wdMine", style: "margin-top:14px" }, h("span", {}, "My sentence"), ta),
        listenButton(() => ta.value || "Write your sentence first, then press listen.", { label: "Listen to my sentence", level: ctx.level }),
        rec.el,
        h("div", { class: "wd-row wd-row--between wd-actions" }, back, h("button", { type: "button", class: "wd-btn wd-btn--primary", onclick: () => ctx.finish("You spoke like an expert. Say your sentence to a partner, too.") }, icon("check"), h("span", {}, "I said it"))),
      );
    }
  }
  show();
  return () => rec.stop();
}

// =============================================================================================== READING

/** Read and prove: leveled passage, answer, then tap the proof sentence. */
function readProve(host, act, ctx) {
  const level = act.texts[ctx.level] ? ctx.level : "3_4";
  const sentences = act.sentences[level];
  const passage = h("div", { class: "wd-passage", "aria-label": "Passage" });
  const spans = sentences.map((s, k) => h("span", { class: "wd-sent", "data-k": k }, s));
  const para = h("p");
  spans.forEach((s, k) => {
    para.append(s);
    if (k < spans.length - 1) para.append(" ");
  });
  passage.append(para);
  const qHost = h("div", { style: "margin-top:20px" });
  const bar = progressBar("Question");
  host.append(
    h(
      "div",
      { class: "wd-row wd-row--between", style: "margin-bottom:12px" },
      h("span", { class: "wd-chip wd-chip--plain" }, `Passage at ${level.replace("_", "–")} level`),
      listenButton(() => act.texts[level], { label: "Read it to me", level: ctx.level }),
    ),
    passage,
    h("hr", { style: "border:0;border-top:1px solid var(--line);margin:22px 0 0" }),
    qHost,
  );
  let i = 0;
  let pickHandler = null;
  passage.addEventListener("click", (e) => {
    const s = e.target.closest(".wd-sent");
    if (s && pickHandler) pickHandler(Number(s.dataset.k), s);
  });
  passage.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("wd-sent") && pickHandler) {
      e.preventDefault();
      pickHandler(Number(e.target.dataset.k), e.target);
    }
  });
  function setPicking(on) {
    passage.classList.toggle("is-picking", on);
    spans.forEach((s) => {
      if (on) {
        s.setAttribute("tabindex", "0");
        s.setAttribute("role", "button");
      } else {
        s.removeAttribute("tabindex");
        s.removeAttribute("role");
      }
    });
  }
  function show() {
    const q = act.questions[i];
    spans.forEach((s) => s.classList.remove("is-proof", "is-miss"));
    bar.update(i, act.questions.length);
    const fb = feedback();
    const go = nextBtn(i === act.questions.length - 1 ? "Finish" : "Next question", () => {
      i++;
      if (i < act.questions.length) show();
      else ctx.finish("You answered every question and proved it with the text.");
    });
    go.hidden = true;
    let wrong = 0;
    const proofIdx = q.proof?.[level];
    const { box, buttons } = choiceButtons(q.options, (pick) => {
      if (pick !== q.answer) {
        wrong++;
        buttons[pick].classList.add("is-wrong");
        buttons[pick].disabled = true;
        fb.set("try", "Not that one. Read the passage again and look for the words that answer the question.");
        return;
      }
      lockChoices(buttons, q.answer);
      if (proofIdx == null) {
        fb.set("good", "Correct!");
        go.hidden = false;
        go.focus();
        return;
      }
      fb.set("info", h("strong", {}, "Correct! Now prove it. "), "Tap the sentence in the passage that shows this answer.");
      setPicking(true);
      spans[0]?.focus({ preventScroll: true });
      let misses = 0;
      pickHandler = (k, el) => {
        if (k === proofIdx) {
          pickHandler = null;
          setPicking(false);
          el.classList.add("is-proof");
          fb.set("good", `Proved it! ${misses === 0 && wrong === 0 ? "Answer and proof on the first try." : "That sentence is the proof."}`);
          go.hidden = false;
          go.focus();
          announce("Proved it.");
        } else {
          misses++;
          el.classList.add("is-miss");
          setTimeout(() => el.classList.remove("is-miss"), 900);
          if (misses >= 2) {
            spans[proofIdx].classList.add("is-proof");
            fb.set("info", "Here is the proof sentence (green). Read it out loud: which words match the answer? Tap it.");
          } else fb.set("try", "That sentence does not prove it. Which sentence uses the same words as the answer?");
        }
      };
    });
    qHost.replaceChildren(bar, h("p", { class: "wd-q" }, q.q), box, fb, h("div", { class: "wd-row wd-row--end wd-actions" }, go));
  }
  show();
}

/** Word detectives: choose a label, tap the matching phrases, then answer. */
function annotate(host, act, ctx) {
  const found = act.marks.map(() => 0);
  let active = 0;
  const fb = feedback();
  const tabs = act.marks.map((m, k) =>
    h(
      "button",
      { type: "button", class: "wd-mark-tab", "aria-pressed": k === 0 ? "true" : "false" },
      h("i", { class: `mk${k}`, "aria-hidden": "true" }),
      h("span", {}, m.label),
      h("small", { "data-count": k }, `0/${m.count}`),
    ),
  );
  const instr = h("p", { class: "wd-sub", style: "margin:0 0 12px" }, act.marks[0]?.instruction || "");
  tabs.forEach((t, k) =>
    t.addEventListener("click", () => {
      active = k;
      tabs.forEach((x, j) => x.setAttribute("aria-pressed", String(j === k)));
      instr.textContent = act.marks[k].instruction;
      fb.clear();
    }),
  );
  const passage = h("div", { class: "wd-passage" });
  const p = h("p");
  const segButtons = [];
  for (const seg of act.segments) {
    if (seg.plain) {
      p.append(seg.t);
      continue;
    }
    const b = h("span", { class: "wd-seg", role: "button", tabindex: "0", "data-m": seg.m ?? "" }, seg.t);
    segButtons.push(b);
    p.append(b);
  }
  passage.append(p);
  const total = act.marks.reduce((n, m) => n + m.count, 0);
  const qHost = h("div");
  function tap(b) {
    if (b.dataset.found) return;
    const m = b.dataset.m === "" ? null : Number(b.dataset.m);
    if (m === active) {
      b.dataset.found = "1";
      b.classList.add(`m${m}`);
      b.removeAttribute("tabindex");
      b.setAttribute("aria-label", `${b.textContent}: ${act.marks[m].label}, found`);
      found[m]++;
      tabs[m].querySelector("small").textContent = `${found[m]}/${act.marks[m].count}`;
      const sum = found.reduce((a, c) => a + c, 0);
      if (found[m] === act.marks[m].count) {
        const nextOpen = act.marks.findIndex((mm, k) => found[k] < mm.count);
        fb.set("good", `You found every “${act.marks[m].label}” phrase.${nextOpen >= 0 ? ` Now choose “${act.marks[nextOpen].label}”.` : ""}`);
        if (nextOpen >= 0) tabs[nextOpen].click();
      } else fb.set("good", `Yes! ${act.marks[m].count - found[m]} more for “${act.marks[m].label}”.`);
      if (sum === total) startQuestions();
    } else if (m != null) {
      fb.set("info", `Good eye: that phrase belongs to “${act.marks[m].label}”. Switch to that label to mark it.`);
    } else {
      b.classList.remove("is-wrongtap");
      void b.offsetWidth;
      b.classList.add("is-wrongtap");
      fb.set("try", `Not this one. ${act.marks[active].instruction}`);
    }
  }
  for (const b of segButtons) {
    b.addEventListener("click", () => tap(b));
    b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        tap(b);
      }
    });
  }
  const hint = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, h("span", {}, "Show me one"));
  hint.addEventListener("click", () => {
    const b = segButtons.find((x) => !x.dataset.found && Number(x.dataset.m) === active && x.dataset.m !== "");
    if (!b) return;
    b.focus();
    b.style.outline = "3px dashed var(--amber-ink)";
    setTimeout(() => {
      b.style.outline = "";
    }, 1600);
    fb.set("info", "Look at the dashed box. Read it, then tap it.");
  });
  host.append(
    h("div", { class: "wd-row wd-row--between", style: "margin-bottom:10px" }, h("div", { class: "wd-mark-tabs", role: "group", "aria-label": "Labels" }, tabs), listenButton(() => act.text, { label: "Read it to me", level: ctx.level })),
    instr,
    passage,
    fb,
    h("div", { class: "wd-row wd-actions" }, hint),
    qHost,
  );
  function startQuestions() {
    hint.hidden = true;
    if (!act.questions.length) {
      qHost.replaceChildren(h("div", { class: "wd-row wd-row--end wd-actions" }, nextBtn("Finish", () => ctx.finish())));
      return;
    }
    let i = 0;
    const bar = progressBar("Question");
    const showQ = () => {
      const q = act.questions[i];
      bar.update(i, act.questions.length);
      const qfb = feedback();
      const go = nextBtn(i === act.questions.length - 1 ? "Finish" : "Next question", () => {
        i++;
        if (i < act.questions.length) showQ();
        else ctx.finish("You read like a detective: marked the language, then used it to answer.");
      });
      go.hidden = true;
      const { box, buttons } = choiceButtons(q.options, (pick) => {
        if (pick === q.answer) {
          lockChoices(buttons, q.answer);
          qfb.set("good", "Correct! ", q.why || "");
          go.hidden = false;
          go.focus();
        } else {
          buttons[pick].classList.add("is-wrong");
          buttons[pick].disabled = true;
          qfb.set("try", "Not that one. Look back at the phrases you marked.");
        }
      });
      qHost.replaceChildren(h("hr", { style: "border:0;border-top:1px solid var(--line);margin:22px 0" }), bar, h("p", { class: "wd-q" }, q.q), box, qfb, h("div", { class: "wd-row wd-row--end wd-actions" }, go));
    };
    showQ();
  }
}

/** Fill the gaps: choose a word for every blank. */
function cloze(host, act, ctx) {
  const parts = act.text.split(/\{(\d+)\}/);
  const blanks = [];
  const fb = feedback();
  let selected = null;
  const textEl = h("p", { class: "wd-cloze" });
  parts.forEach((part, k) => {
    if (k % 2 === 0) {
      textEl.append(part);
      return;
    }
    const n = Number(part) - 1;
    const b = h("button", { type: "button", class: "wd-blank", "aria-pressed": "false", "aria-label": `Gap ${n + 1}, empty` }, h("span", { class: "wd-blank__n" }, n + 1), h("span", { class: "wd-blank__w" }, ""));
    b.dataset.n = n;
    b.addEventListener("click", () => {
      if (b.classList.contains("is-right")) return;
      if (b.dataset.word) {
        b.dataset.word = "";
        b.querySelector(".wd-blank__w").textContent = "";
        b.setAttribute("aria-label", `Gap ${n + 1}, empty`);
        b.classList.remove("is-wrong");
      }
      select(b);
    });
    blanks.push(b);
    textEl.append(b);
  });
  function select(b) {
    selected = b;
    blanks.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }
  const bank = h(
    "div",
    { class: "wd-bank", role: "group", "aria-label": "Word bank" },
    act.bank.map((w) =>
      h("button", { type: "button", onclick: () => place(w) }, w),
    ),
  );
  function place(w) {
    const target = selected && !selected.classList.contains("is-right") ? selected : blanks.find((b) => !b.dataset.word);
    if (!target) return;
    target.dataset.word = w;
    target.querySelector(".wd-blank__w").textContent = w;
    target.setAttribute("aria-label", `Gap ${Number(target.dataset.n) + 1}: ${w}`);
    target.classList.remove("is-wrong");
    const nextEmpty = blanks.find((b) => !b.dataset.word);
    select(nextEmpty || null);
    fb.clear();
  }
  select(blanks[0]);
  const check = h("button", { type: "button", class: "wd-btn wd-btn--teal" }, icon("check"), h("span", {}, "Check"));
  const go = nextBtn("Finish", () => ctx.finish("Every gap filled with the right unit word."));
  go.hidden = true;
  const listenAll = listenButton(() => act.text.replace(/\{(\d+)\}/g, (_, n) => act.answers[Number(n) - 1]), { label: "Listen to the whole story", level: ctx.level });
  listenAll.hidden = true;
  check.addEventListener("click", () => {
    if (blanks.some((b) => !b.dataset.word)) {
      fb.set("try", "Fill every gap first. Tap a gap, then tap a word.");
      return;
    }
    let right = 0;
    for (const b of blanks) {
      const ok = b.dataset.word.toLowerCase() === act.answers[Number(b.dataset.n)].toLowerCase();
      b.classList.toggle("is-right", ok);
      b.classList.toggle("is-wrong", !ok);
      if (ok) right++;
    }
    if (right === blanks.length) {
      fb.set("good", "Every gap is right. Read the story out loud to a partner.");
      check.hidden = true;
      go.hidden = false;
      listenAll.hidden = false;
      go.focus();
    } else fb.set("try", `${right} of ${blanks.length} are right. Tap a red gap to change it. Read the whole sentence around it.`);
  });
  host.append(
    h("p", { class: "wd-q" }, "Tap a gap, then tap the word that fits."),
    textEl,
    h("p", { class: "wd-label", style: "margin-top:18px" }, "Word bank"),
    bank,
    fb,
    h("div", { class: "wd-row wd-row--between wd-actions" }, listenAll, h("div", { class: "wd-row" }, check, go)),
  );
}

// =============================================================================================== WRITING

/** Sentence builder: tap the pieces in order. */
function build(host, act, ctx) {
  const bar = progressBar("Sentence");
  const body = h("div");
  host.append(bar, body);
  let i = 0;
  function show() {
    const item = act.items[i];
    bar.update(i, act.items.length);
    const fb = feedback();
    const built = h("div", { class: "wd-built", "data-empty": "Tap the pieces below to build the sentence here.", "aria-label": "Your sentence", role: "group" });
    const tray = h("div", { class: "wd-tokens", role: "group", "aria-label": "Pieces" });
    let order = shuffle(item.parts.map((_, k) => k));
    if (order.every((k, pos) => k === pos) && order.length > 1) order = [...order.slice(1), order[0]];
    let misses = 0;
    let solved = false;
    const pieces = order.map((k) => {
      const b = h("button", { type: "button", class: "wd-piece", "data-k": k }, item.parts[k]);
      b.addEventListener("click", () => {
        if (solved) return;
        (b.parentElement === tray ? built : tray).append(b);
        fb.clear();
        built.classList.remove("is-right");
      });
      return b;
    });
    tray.append(...pieces);
    const check = h("button", { type: "button", class: "wd-btn wd-btn--teal" }, icon("check"), h("span", {}, "Check"));
    const go = nextBtn(i === act.items.length - 1 ? "Finish" : "Next sentence", () => {
      i++;
      if (i < act.items.length) show();
      else ctx.finish("You built every sentence. Read them out loud with expression.");
    });
    go.hidden = true;
    const sentence = item.parts.join(" ");
    check.addEventListener("click", () => {
      const placed = [...built.children].map((b) => Number(b.dataset.k));
      if (placed.length < item.parts.length) {
        fb.set("try", "Use every piece. Tap the pieces that are left.");
        return;
      }
      if (placed.every((k, pos) => k === pos)) {
        solved = true;
        built.classList.add("is-right");
        fb.set("good", "That sentence makes sense. ", listenButton(() => sentence, { label: "Hear it", level: ctx.level }));
        check.hidden = true;
        go.hidden = false;
        go.focus();
      } else {
        misses++;
        const firstWrong = placed.findIndex((k, pos) => k !== pos);
        if (misses >= 2) {
          for (const b of [...built.children]) tray.append(b);
          for (let k = 0; k <= Math.max(firstWrong, 0); k++) built.append(pieces.find((p) => Number(p.dataset.k) === k));
          fb.set("info", `The first ${Math.max(firstWrong, 0) + 1} piece${firstWrong === 0 ? " is" : "s are"} in place now. Build the rest.`);
        } else
          fb.set(
            "try",
            firstWrong === 0
              ? "Look at the first piece: a sentence starts with a capital letter."
              : `The first ${firstWrong} piece${firstWrong === 1 ? " is" : "s are"} right. Which piece comes next?`,
          );
      }
    });
    const reset = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("redo"), h("span", {}, "Start over"));
    reset.addEventListener("click", () => {
      if (solved) return;
      for (const b of [...built.children]) tray.append(b);
      fb.clear();
    });
    body.replaceChildren(
      h("p", { class: "wd-q" }, "Build a sentence about this unit."),
      built,
      tray,
      fb,
      h("div", { class: "wd-row wd-row--between wd-actions" }, reset, h("div", { class: "wd-row" }, check, go)),
    );
  }
  show();
}

/** Link it up: join two sentences with a connector. */
function combine(host, act, ctx) {
  const bar = progressBar("Pair");
  const body = h("div");
  host.append(bar, body);
  let i = 0;
  function show() {
    const it = act.items[i];
    bar.update(i, act.items.length);
    const fb = feedback();
    const ta = h("textarea", { rows: 3, id: `wdComb${i}`, placeholder: `Write one sentence. Use “${it.connector}”.` });
    const check = h("button", { type: "button", class: "wd-btn wd-btn--teal" }, icon("check"), h("span", {}, "Check"));
    const go = nextBtn(i === act.items.length - 1 ? "Finish" : "Next pair", () => {
      i++;
      if (i < act.items.length) show();
      else ctx.finish("You joined short sentences into strong ones. That is how experts write.");
    });
    go.hidden = true;
    let tries = 0;
    const modelHost = h("div");
    const showModel = () =>
      modelHost.replaceChildren(h("div", { class: "wd-model" }, h("p", { class: "wd-label", style: "margin:0 0 4px" }, "One strong answer"), it.model, " ", listenButton(() => it.model, { label: "", ariaLabel: "Hear the model sentence", level: ctx.level, cls: "wd-icon-btn" })));
    check.addEventListener("click", () => {
      tries++;
      const v = ta.value.trim();
      const hasConn = containsWord(v, it.connector);
      const coverOf = (s) => Math.min(overlap(s, it.sentences[0]), overlap(s, it.sentences[1]));
      const cover = coverOf(v);
      // A good combined sentence may rephrase ("The article says this." becomes "According to the article"), so a
      // sentence as faithful as the authored model always passes, and one close to the model passes too.
      const need = Math.min(0.6, coverOf(it.model));
      const endPunct = /[.!?]["”]?$/.test(v);
      const problems = [];
      if (!hasConn) problems.push(`use the joining word “${it.connector}”`);
      if (cover < need && overlap(v, it.model) < 0.8) problems.push("keep the main ideas from both sentences");
      if (!endPunct) problems.push("end with a period");
      if (!problems.length) {
        fb.set("good", "Strong sentence! Compare it with this one:");
        showModel();
        check.hidden = true;
        go.hidden = false;
      } else {
        fb.set("try", `Almost. Try to ${problems.join(", and ")}.`);
        if (tries >= 2) {
          showModel();
          go.hidden = false;
        }
      }
    });
    body.replaceChildren(
      h("p", { class: "wd-q" }, "Join these two sentences into one."),
      h("div", { class: "wd-pair" }, h("p", {}, it.sentences[0]), h("p", {}, it.sentences[1])),
      h("p", {}, "Joining word: ", h("span", { class: "wd-connector" }, it.connector)),
      h("label", { class: "wd-field", for: `wdComb${i}` }, h("span", {}, "My sentence"), ta),
      fb,
      modelHost,
      h("div", { class: "wd-row wd-row--end wd-actions" }, check, go),
    );
    ta.focus();
  }
  show();
}

/** Fix it: choose the best correction. */
function fix(host, act, ctx) {
  const bar = progressBar("Sentence");
  const body = h("div");
  host.append(bar, body);
  let i = 0;
  function show() {
    const it = act.items[i];
    bar.update(i, act.items.length);
    const fb = feedback();
    const go = nextBtn(i === act.items.length - 1 ? "Finish" : "Next sentence", () => {
      i++;
      if (i < act.items.length) show();
      else ctx.finish("You found and fixed every mistake.");
    });
    go.hidden = true;
    const { box, buttons } = choiceButtons(it.options, (pick) => {
      if (pick === it.answer) {
        lockChoices(buttons, it.answer);
        fb.set("good", "Correct! ", it.why || "");
        go.hidden = false;
        go.focus();
      } else {
        buttons[pick].classList.add("is-wrong");
        buttons[pick].disabled = true;
        fb.set("try", "That still has a problem. Read the first sentence again: what is wrong with it?");
      }
    });
    body.replaceChildren(
      h("p", { class: "wd-label" }, "This sentence has a mistake"),
      h("div", { class: "wd-transcript", style: "margin:0 0 14px" }, it.wrong),
      h("p", { class: "wd-q" }, "Which is the best fix?"),
      box,
      fb,
      h("div", { class: "wd-row wd-row--end wd-actions" }, go),
    );
  }
  show();
}

/** Write it up: parts with frames, word bank, live checklist, model. Drafts stay on this device. */
function write(host, act, ctx) {
  const key = `bcwida:v1:draft:${ctx.unit.id}`;
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key) || "{}");
  } catch {}
  let lastFocus = null;
  const areas = act.structure.map((s, k) => {
    const ta = h("textarea", { rows: 3, id: `wdPart${k}`, placeholder: "Write here…" });
    ta.value = saved[k] || "";
    ta.addEventListener("focus", () => {
      lastFocus = ta;
    });
    ta.addEventListener("input", () => {
      saved[k] = ta.value;
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {}
      update();
    });
    return { s, ta, wrap: h("label", { class: "wd-field", for: `wdPart${k}` }, h("span", {}, `${k + 1}. ${s.part}`), h("span", { class: "wd-frame" }, prettyFrame(s.frame)), ta) };
  });
  const all = () => areas.map((a) => a.ta.value.trim()).filter(Boolean).join(" ");
  const bankButtons = act.wordBank.map((w) =>
    h("button", { type: "button", "aria-label": `Add “${w}”` }, w),
  );
  bankButtons.forEach((b, k) =>
    b.addEventListener("click", () => {
      const ta = lastFocus || areas.find((a) => !a.ta.value.trim())?.ta || areas[0].ta;
      const w = act.wordBank[k];
      const start = ta.selectionStart ?? ta.value.length;
      const before = ta.value.slice(0, start);
      const pad = before && !/\s$/.test(before) ? " " : "";
      ta.value = `${before}${pad}${w} ${ta.value.slice(ta.selectionEnd ?? start)}`.replace(/\s+$/, " ");
      ta.focus();
      ta.dispatchEvent(new Event("input"));
    }),
  );
  const autoWords = h("span", { class: "wd-auto", "aria-hidden": "true" }, "✓");
  const autoWordsText = h("span", {}, "");
  const autoConn = h("span", { class: "wd-auto", "aria-hidden": "true" }, "✓");
  const autoParts = h("span", { class: "wd-auto", "aria-hidden": "true" }, "✓");
  const goalWords = Math.min(3, act.wordBank.length);
  const connectorWords = [...new Set([...(act.connectors || []), "because", "so", "since"])];
  function update() {
    const text = all();
    let used = 0;
    act.wordBank.forEach((w, k) => {
      const on = containsWord(text, w);
      bankButtons[k].classList.toggle("is-used", on);
      if (on) used++;
    });
    autoWords.classList.toggle("is-on", used >= goalWords);
    autoWordsText.textContent = `I used ${goalWords}+ words from the bank (${used} so far).`;
    autoConn.classList.toggle("is-on", connectorWords.some((c) => containsWord(text, c)));
    autoParts.classList.toggle("is-on", areas.every((a) => a.ta.value.trim().split(/\s+/).length >= 3));
  }
  const fb = feedback();
  const modelHost = h("div");
  const modelBtn = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("eye"), h("span", {}, "Compare with a model"));
  modelBtn.addEventListener("click", () => {
    if (!all()) {
      fb.set("try", "Write at least one part first. Then compare it with the model.");
      return;
    }
    modelHost.replaceChildren(h("div", { class: "wd-model" }, h("p", { class: "wd-label", style: "margin:0 0 4px" }, "A model to compare with (not to copy)"), act.model));
    modelBtn.hidden = true;
  });
  const copy = h("button", { type: "button", class: "wd-btn wd-btn--ghost" }, icon("copy"), h("span", {}, "Copy"));
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`${act.prompt}\n\n${areas.map((a) => a.ta.value.trim()).join("\n")}`);
      fb.set("good", "Copied. Paste it into your class assignment.");
    } catch {
      fb.set("try", "Copy is blocked here. Select your writing and copy it by hand.");
    }
  });
  const printBtn = h("button", { type: "button", class: "wd-btn wd-btn--ghost", onclick: () => window.print() }, icon("print"), h("span", {}, "Print"));
  const hearMine = listenButton(() => all() || "Write something first, then listen to it.", { label: "Listen to my writing", level: ctx.level });
  const finish = h("button", { type: "button", class: "wd-btn wd-btn--primary" }, icon("check"), h("span", {}, "I finished"));
  finish.addEventListener("click", () => {
    const empty = areas.filter((a) => !a.ta.value.trim());
    if (empty.length) {
      fb.set("try", `Write part ${areas.indexOf(empty[0]) + 1} (${empty[0].s.part}) first.`);
      empty[0].ta.focus();
      return;
    }
    ctx.finish("Your writing is saved on this device. Share it with your teacher.");
  });
  host.append(
    h("div", { class: "wd-eq", style: "box-shadow:none;border:1px solid var(--line);border-left:5px solid var(--amber)" }, h("small", {}, "Your writing task"), act.prompt),
    h(
      "div",
      { class: "wd-split", style: "margin-top:16px" },
      h("div", {}, areas.map((a) => a.wrap), fb, modelHost),
      h(
        "aside",
        { class: "wd-side", "aria-label": "Writing help" },
        h("h3", {}, "Word bank"),
        h("p", { class: "wd-sub", style: "margin:0 0 8px;font-size:1rem" }, "Tap a word to add it where you are writing."),
        h("div", { class: "wd-bank" }, bankButtons),
        h("h3", { style: "margin-top:16px" }, "Checks as you write"),
        h("ul", { class: "wd-checklist" }, h("li", {}, autoWords, autoWordsText), h("li", {}, autoConn, h("span", {}, "I used a joining word (because, so, since…).")), h("li", {}, autoParts, h("span", {}, "I wrote every part."))),
        h("h3", { style: "margin-top:16px" }, "Check yourself"),
        h("div", { class: "wd-checklist" }, act.checklist.map((t, k) => h("label", {}, h("input", { type: "checkbox", name: `chk-${k}` }), h("span", {}, t)))),
      ),
    ),
    h("div", { class: "wd-row wd-row--between wd-actions" }, h("div", { class: "wd-row" }, modelBtn, hearMine, copy, printBtn), finish),
  );
  update();
}

export const PLAYERS = {
  listen_rebuild: listenRebuild,
  hear_word: hearWord,
  true_or_not: trueOrNot,
  talk,
  info_gap: infoGap,
  mentor_speak: mentorSpeak,
  read_prove: readProve,
  annotate,
  cloze,
  build,
  combine,
  fix,
  write,
};

/** One-line description of each type for the unit page. */
export const TYPE_NOTE = {
  listen_rebuild: "Listen · catch words · retell",
  hear_word: "Hear a meaning · choose the word",
  true_or_not: "Hear a sentence · true or not",
  talk: "Partner talk cards",
  info_gap: "Partner info gap",
  mentor_speak: "Echo an expert · say your own",
  read_prove: "Read · answer · prove it",
  annotate: "Mark the language · answer",
  cloze: "Fill the gaps",
  build: "Build sentences",
  combine: "Join sentences",
  fix: "Fix the mistakes",
  write: "Write a short answer",
};


// talk_dice — roll two cubes: a word from the lesson and a job for it. Say a sentence that does the job. Keep one cube
// and roll the other to steer the challenge. After three rolls the lesson's own question opens. No clock.
import { hintLadder, h } from "./_kit.js";
import { emojiOf, listenControls, slBtn, startKind } from "./_audio.js";

const TURNS = 3;
const FACES = ["front", "right", "back", "left", "top", "bottom"];

export default function mount(root, ctx) {
  const kit = startKind(root, ctx, "talk_dice");
  const { words, jobs, question, frame, model } = ctx.payload;
  const used = new Set();
  let word = null;
  let job = null;
  let said = 0;

  const dots = kit.dots(TURNS, "Sentences said");
  const stage = h("div", { class: "sl-stage lg-dice" });
  root.append(h("div", { class: "sg-topbar" }, dots.el), stage);

  /** A cube whose front face shows the result; the other faces are decoration while it turns. */
  function cube(list, label) {
    const body = h(
      "span",
      { class: "lg-cube__body" },
      ...FACES.map((f, i) =>
        h("span", { class: `lg-cube__face lg-cube__face--${f}`, text: list[i % list.length].mark }),
      ),
    );
    const name = h("strong", { class: "lg-cube__name", text: label });
    return {
      el: h("div", { class: "lg-cube" }, h("span", { class: "lg-cube__box", "aria-hidden": "true" }, body), name),
      show(item) {
        body.firstChild.textContent = item.mark;
        name.textContent = item.name;
        if (kit.reduced) return;
        body.classList.remove("is-rolling");
        void body.offsetWidth;
        body.classList.add("is-rolling");
      },
    };
  }
  const wordItems = words.map((w) => ({ mark: emojiOf(w.icon) || w.term[0].toUpperCase(), name: w.term, w }));
  const jobItems = jobs.map((j) => ({ mark: j.icon, name: j.label, j }));
  const wordCube = cube(wordItems, "Your word");
  const jobCube = cube(jobItems, "Your job");

  const challenge = h("div", { class: "lg-challenge", tabindex: "-1" });
  const actions = h("div", { class: "sg-actions" });
  const hints = hintLadder(ctx, () =>
    word && job
      ? [
          `Say your word first: “${word.name}.” What picture comes to mind?`,
          `Your job is: ${job.name.toLowerCase()}. Try this start: “${fill(job.j.frame)}”`,
          "Say it to your partner in any words you know. Then say it again in one full sentence.",
        ]
      : ["Roll the cubes first.", "One cube gives you a word. One gives you a job.", "Then say one sentence that does the job."],
  );
  const fill = (f) => f.replace("[word]", word.name);

  function pickPair(keep) {
    const pairs = [];
    for (const w of keep === "word" ? [word] : wordItems)
      for (const j of keep === "job" ? [job] : jobItems)
        if (!used.has(`${w.name}|${j.name}`)) pairs.push([w, j]);
    if (!pairs.length) {
      // Every pair is used. Free the kept word's (or job's) pairs, but not the one on the table.
      const now = word && `${word.name}|${job.name}`;
      for (const pair of [...used])
        if (pair !== now && (!keep || pair.split("|")[keep === "word" ? 0 : 1] === (keep === "word" ? word : job).name))
          used.delete(pair);
      return pickPair(keep);
    }
    return pairs[Math.floor(Math.random() * pairs.length)];
  }

  function roll(keep = null) {
    const [w, j] = pickPair(keep);
    if (keep !== "word") wordCube.show(w);
    if (keep !== "job") jobCube.show(j);
    word = w;
    job = j;
    used.add(`${w.name}|${j.name}`);
    hints.reset();
    const starter = h("p", { class: "lg-challenge__frame", text: fill(j.j.frame) });
    const open = ctx.level !== "l5_6";
    challenge.replaceChildren(
      ...[
        h("p", { class: "lg-challenge__task" }, h("b", { text: `${j.name}: ` }), `“${w.name}.”`),
        open
          ? starter
          : slBtn("Show a sentence starter", {
              ghost: true,
              key: "starter",
              onclick: (e) => {
                e.currentTarget.replaceWith(starter);
                challenge.focus({ preventScroll: true });
              },
            }),
      ],
    );
    actions.replaceChildren(
      slBtn("I said it", { primary: true, key: "said", onclick: next }),
      slBtn("Keep the word, roll a new job", { key: "keep-word", onclick: () => roll("word") }),
      slBtn("Keep the job, roll a new word", { key: "keep-job", onclick: () => roll("job") }),
    );
    challenge.focus({ preventScroll: true });
  }

  function next() {
    dots.set(said, "ok");
    said++;
    dots.label(`${said} of ${TURNS} sentences said`);
    if (said >= TURNS) return finalQuestion();
    challenge.replaceChildren(
      h("p", { class: "lg-challenge__task", text: "Nice work. Pass the cubes to your partner." }),
    );
    const btn = slBtn("Roll the cubes", { primary: true, key: "roll", onclick: () => roll() });
    actions.replaceChildren(btn);
    btn.focus({ preventScroll: true });
  }

  function finalQuestion() {
    const heading = h("h3", { class: "sl-prompt", tabindex: "-1", "data-focus": "", text: question });
    const one = h("p", { class: "sl-note sl-note--ok", hidden: true, text: model });
    const compare = slBtn("Compare with one answer", {
      key: "model",
      onclick: () => {
        one.hidden = false;
        compare.disabled = true;
      },
    });
    stage.replaceChildren(
      h("p", { class: "sl-count", text: "Last round: use your words to answer" }),
      heading,
      listenControls(question, null, { label: "question" }).el,
      h("p", { class: "lg-challenge__frame", text: frame }),
      h("p", { class: "sl-ask", text: "Say your answer to a partner first. Then compare." }),
      h(
        "div",
        { class: "sg-actions" },
        compare,
        slBtn("Finish", {
          primary: true,
          key: "finish",
          onclick: () =>
            kit.finishOpen(3, `You said ${said} new sentences and answered the big question. Roll again for a new mix.`),
        }),
      ),
      one,
    );
    heading.focus({ preventScroll: true });
  }

  stage.append(
    h("h3", {
      class: "sl-prompt",
      tabindex: "-1",
      "data-focus": "",
      text: "Roll a word and a job. Then say a sentence.",
    }),
    h("div", { class: "lg-cubes" }, wordCube.el, jobCube.el),
    challenge,
    actions,
    hints,
  );
  actions.append(slBtn("Roll the cubes", { primary: true, key: "roll", onclick: () => roll() }));
  return () => kit.destroy();
}

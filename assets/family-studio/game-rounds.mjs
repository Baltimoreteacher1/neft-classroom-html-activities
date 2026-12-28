/**
 * Tonight's Game: the rounds. Each takes (ctx, round) and calls ctx.next() when it is over.
 * Two people play with one screen; alone, Cubo is the other player. Nothing is timed or scored.
 */
import { popBits, sfx } from "./game-fx.mjs";
import { BECAUSE, DISAGREE, answers, because, bi, bubble, button, claimQuestion, cubo, el, has, line, listen, onTap, pair, picture, plain, question, row, screenShown, secret, stamp, starter, status, t } from "./game-kit.mjs";

const NEXT = ["Next", "Siguiente"];
const count = (i, n) => [`${i + 1} of ${n}`, `${i + 1} de ${n}`];
const go = (run, label = NEXT) => button(label, run, "is-main");

/* ── Truth or Trick: both show a thumb, then find out ─────────────── */
function truth(ctx, { claims }) {
  const card = (i) => {
    if (i >= claims.length) return ctx.next();
    const c = claims[i];
    const paper = el("div", "fg-card fg-card--claim");
    paper.append(claimQuestion(c, { en: `Is it ${c.choices[c.pick].en}?`, es: `¿Es ${c.choices[c.pick].es}?` }), el("p", "fg-slip", `${bi("Answer:", "Respuesta:")} <strong>${pair(c.choices[c.pick])}</strong>`));
    const pic = picture(ctx, c.q);
    if (pic) paper.append(pic);
    const call = (saysTrue) => {
      const hit = saysTrue === c.isTrue;
      ctx.screen({
        step: count(i, claims.length),
        title: hit ? ["You got it!", "¡Eso es!"] : c.isTrue ? ["This one was true!", "¡Esta era verdad!"] : ["Sneaky! It was a trick.", "¡Ojo! Era una trampa."],
        body: [cubo(hit ? "happy" : "wow"), stamp(c.isTrue), because(c, c.pick)],
        actions: [go(() => card(i + 1))],
      });
    };
    ctx.screen({
      step: count(i, claims.length),
      title: ctx.solo ? ["Truth or trick?", "¿Verdad o trampa?"] : ["1, 2, 3, thumbs!", "¡1, 2, 3, pulgares!"],
      body: [
        paper,
        ctx.solo
          ? line(["Say why out loud. Then tap.", "Di por qué en voz alta. Luego toca."])
          : line(["Both show a thumb: up is true, down is a trick. Say why. Then tap.", "Muestren el pulgar: arriba es verdad, abajo es trampa. Digan por qué. Luego toquen."]),
      ],
      actions: [
        button(`<span aria-hidden="true">👍</span> ${bi("True", "Verdad")}`, () => call(true), "is-true"),
        button(`<span aria-hidden="true">👎</span> ${bi("Trick", "Trampa")}`, () => call(false), "is-trick"),
      ],
    });
  };
  card(0);
}

/* ── Straight Face: one player knows the answer and may bluff ──────── */
function face(ctx, { items, bluffs }) {
  const result = (i, item, pick, title, mood, extra) =>
    ctx.screen({
      step: count(i, items.length),
      title,
      body: [cubo(mood), stamp(pick === item.correct), because(item, pick), extra],
      actions: [go(() => (i + 1 < items.length ? deal(i + 1) : ctx.next()))],
    });

  /* The judge hears the answer, asks for a reason, and calls it. */
  const judge = (i, item, pick, by, judgedBy) => {
    const real = pick === item.correct;
    const called = (saysTrue, found) => {
      if (saysTrue === real) {
        const missed = !real && found !== undefined && found !== item.correct;
        if (missed) return result(i, item, pick, ["You caught the trick! Now see the true answer.", "¡Descubriste la trampa! Ahora mira la respuesta verdadera."], "happy");
        return result(i, item, pick, real ? ["Good call. It was true!", "Bien visto. ¡Era verdad!"] : ["Caught! It was a trick.", "¡Descubierta! Era una trampa."], "happy");
      }
      return result(i, item, pick, real ? ["Surprise! It was true.", "¡Sorpresa! Era verdad."] : ["The trick worked!", "¡La trampa funcionó!"], "sly");
    };
    const says = { cubo: ["Cubo says:", "Cubo dice:"], adult: ["Grown-up, say this with a straight face:", "Adultos, digan esto con cara seria:"], kid: ["Student, say this with a straight face:", "Estudiante, di esto con cara seria:"] }[by];
    const paper = el("div", "fg-card");
    paper.append(claimQuestion(item), line(says, "fg-says"), bubble(`${bi("My answer:", "Mi respuesta:")} <strong>${pair(item.choices[pick])}</strong>`));
    const pic = picture(ctx, item.q);
    if (pic) paper.append(pic);
    const hunt = () =>
      ctx.screen({
        step: count(i, items.length),
        title: ["A trick? Then find the true answer.", "¿Una trampa? Entonces busca la respuesta verdadera."],
        body: [question(item.q), answers(item, (k) => called(false, k), { skip: pick })],
      });
    ctx.screen({
      step: count(i, items.length),
      title: ["Is it true, or a trick?", "¿Es verdad o es una trampa?"],
      body: [
        by === "cubo" ? cubo("sly") : null,
        paper,
        by === "cubo"
          ? line(["Work it out on paper. Do you believe Cubo?", "Resuélvelo en papel. ¿Le crees a Cubo?"])
          : judgedBy === "kid"
            ? line(["Student, ask: “How do you know?” Then tap what you think.", "Estudiante, pregunta: «¿Cómo lo sabes?». Luego toca lo que piensas."])
            : line(["Grown-up, ask: “How do you know?” Then tap what you think.", "Adultos, pregunten: «¿Cómo lo sabes?». Luego toquen lo que piensan."]),
        by === "cubo" ? null : starter(BECAUSE),
      ],
      actions: [button(["I believe it", "Lo creo"], () => called(true), "is-true"), button(["It’s a trick", "Es una trampa"], () => (judgedBy === "kid" ? hunt() : called(false)), "is-trick")],
    });
  };

  /* The student finds the true answer first, then chooses what to say. */
  const studentSets = (i, item) => {
    const say = status();
    let found = false;
    const prompt = line(["First, find the true answer. Tap it.", "Primero, busca la respuesta verdadera. Tócala."], "fg-line fg-big");
    const list = answers(item, (k, b) => {
      if (!found) {
        if (k !== item.correct) {
          b.disabled = true;
          sfx("nope");
          return say.say(`${bi("Not that one.", "Esa no es.")} ${has(item.feedback[k]) ? pair(item.feedback[k]) : bi("Try another answer.", "Prueba otra respuesta.")}`);
        }
        found = true;
        screenShown(); // the same buttons now mean "say this": a double tap must not choose
        b.classList.add("is-answer");
        for (const other of list.children) other.disabled = ctx.solo && other === b;
        prompt.innerHTML = ctx.solo
          ? t(["Yes! Now pick a wrong answer that could fool Cubo.", "¡Sí! Ahora elige una respuesta incorrecta que pueda engañar a Cubo."])
          : t(["Yes! Now pick what you will say: the truth, or a trick.", "¡Sí! Ahora elige qué vas a decir: la verdad o una trampa."]);
        return say.say(pair(item.why));
      }
      if (!ctx.solo) return judge(i, item, k, "kid", "adult");
      result(i, item, k, ["You fooled Cubo!", "¡Engañaste a Cubo!"], "wow", line(["That is why this mistake is easy to make.", "Por eso es fácil caer en este error."]));
    });
    ctx.screen({
      step: count(i, items.length),
      title: ctx.solo ? ["Your turn to set a trick", "Te toca poner una trampa"] : ["Your secret", "Tu secreto"],
      body: [question(item.q), prompt, list, say],
    });
  };

  const adultSets = (i, item) => {
    const list = answers(item, (k) => judge(i, item, k, "adult", "kid"));
    const right = list.querySelector(`[data-i="${item.correct}"]`);
    right.classList.add("is-answer");
    right.insertAdjacentHTML("beforeend", ` <span class="fg-tag">${bi("True answer", "Respuesta verdadera")}</span>`);
    ctx.screen({
      step: count(i, items.length),
      title: ["Pick what you will say", "Elijan qué van a decir"],
      body: [question(item.q), line(["Tell the truth, or pick a trick. The true answer is marked, so you don’t need to do the math.", "Digan la verdad o elijan una trampa. La respuesta verdadera está marcada: no tienen que hacer la cuenta."]), list],
    });
  };

  const deal = (i) => {
    const item = items[i];
    if (ctx.solo) {
      if (i % 2) return studentSets(i, item);
      const wrong = item.choices.map((_, k) => k).filter((k) => k !== item.correct);
      return judge(i, item, bluffs[i] ? wrong[item.q.en.length % wrong.length] : item.correct, "cubo", "kid");
    }
    if (i % 2) secret(ctx, "kid", () => studentSets(i, item));
    else secret(ctx, "adult", () => adultSets(i, item));
  };
  deal(0);
}

/* ── Pop the Tricks: take turns popping wrong answers, save the true one ── */
function pop(ctx, { items }) {
  const board = (i) => {
    if (i >= items.length) return ctx.next();
    const item = items[i];
    let left = item.choices.length - 1;
    let turn = i;
    const say = status();
    const who = plain(el("p", "fg-turn"));
    const showTurn = () => {
      who.innerHTML = ctx.solo
        ? bi("Pop the wrong answers. Save the true one.", "Revienta las respuestas incorrectas. Salva la verdadera.")
        : turn % 2
          ? bi("Grown-up’s turn to pop. The student can help.", "Adultos, les toca. Su estudiante puede ayudar.")
          : bi("Student’s turn to pop. Say why it is wrong first.", "Estudiante, te toca. Primero di por qué es incorrecta.");
    };
    const over = (saved) => {
      ctx.screen({
        step: count(i, items.length),
        title: saved ? ["You saved the true answer!", ctx.solo ? "¡Salvaste la respuesta verdadera!" : "¡Salvaron la respuesta verdadera!"] : ["That was the true one!", "¡Esa era la verdadera!"],
        body: [cubo(saved ? "happy" : "wow"), el("p", "fg-slip", `<strong>${pair(item.choices[item.correct])}</strong>`), because(item)],
        actions: [go(() => board(i + 1))],
      });
    };
    const list = answers(
      item,
      (k, b) => {
        if (k === item.correct) return over(false);
        b.disabled = true;
        b.classList.add("is-popped");
        sfx("pop");
        popBits(b);
        left -= 1;
        turn += 1;
        const why = has(item.feedback[k]) ? pair(item.feedback[k]) : "";
        say.say(`<strong>${bi("Pop!", "¡Pum!")}</strong> ${why}`);
        if (left) {
          showTurn();
          list.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
          return;
        }
        list.querySelector("button:not(:disabled)")?.classList.add("is-saved");
        for (const x of list.children) x.disabled = true;
        who.remove();
        const on = go(() => over(true), ["See why it is true", "Ver por qué es verdadera"]);
        say.after(row(on));
        on.focus({ preventScroll: true });
        on.scrollIntoView({ block: "nearest" });
      },
      { cls: "fg-balloons" },
    );
    showTurn();
    ctx.screen({
      step: count(i, items.length),
      title: ctx.solo ? ["Pop the wrong answers", "Revienta las incorrectas"] : ["Pop the wrong answers", "Revienten las incorrectas"],
      body: [question(item.q), picture(ctx, item.q), who, list, say],
    });
  };
  board(0);
}

/* ── Change My Mind: explain it to someone who is sure and wrong ───── */
function mind(ctx, { claims }) {
  const talk = (i) => {
    if (i >= claims.length) return ctx.next();
    const c = claims[i];
    const say = status();
    const hint = button(ctx.solo ? ["I need a hint", "Necesito una pista"] : ["We’re stuck: give us a question", "No nos sale: dennos una pregunta"], () => {
      say.say(`<strong>${ctx.solo ? bi("Think about this:", "Piensa en esto:") : bi("Grown-up, ask this:", "Adultos, pregunten esto:")}</strong> ${bi("What does the question want to know? Can you show it with a drawing?", "¿Qué quiere saber la pregunta? ¿Puedes mostrarlo con un dibujo?")}`);
      hint.remove();
      say.scrollIntoView({ block: "nearest" });
    });
    const done = button(ctx.solo ? ["I said why", "Ya dije por qué"] : ["OK, you changed my mind!", "¡Está bien, me convenciste!"], () => {
      ctx.screen({
        step: count(i, claims.length),
        title: ctx.solo ? ["Now I get it!", "¡Ahora entiendo!"] : ["Mind changed!", "¡Lo lograste!"],
        body: [
          cubo("happy"),
          el("p", "fg-was", pair(c.choices[c.pick])),
          el("p", "fg-tag", bi("One way to say it", "Una manera de decirlo")),
          because(c, c.pick),
          line(ctx.solo ? ["Did you say something like this?", "¿Dijiste algo parecido?"] : ["Did your reason sound like this? Say it again together.", "¿Su razón se pareció a esta? Díganla otra vez juntos."]),
        ],
        actions: [go(() => talk(i + 1))],
      });
    }, "is-main");
    ctx.screen({
      step: count(i, claims.length),
      title: ctx.solo ? ["Cubo is sure. Cubo is wrong.", "Cubo está seguro. Cubo se equivoca."] : ["Grown-up, be sure and be wrong", "Adultos: insistan en algo falso"],
      body: [
        cubo("sly"),
        claimQuestion(c),
        ctx.solo ? null : line(["Grown-up, say this like you are 100% sure:", "Adultos, digan esto con total seguridad:"]),
        bubble(`${bi("My answer:", "Mi respuesta:")} <strong>${pair(c.choices[c.pick])}</strong>`),
        picture(ctx, c.q),
        ctx.solo
          ? line(["Tell Cubo what went wrong. Say it out loud or draw it.", "Dile a Cubo cuál es el error. Dilo en voz alta o dibújalo."])
          : line(["Student, change their mind. Use words, paper or your fingers.", "Estudiante, hazlos cambiar de idea. Usa palabras, papel o los dedos."]),
        starter(DISAGREE),
        say,
      ],
      actions: [done, hint],
    });
  };
  talk(0);
}

/* ── Secret Word: describe it, act it or draw it without saying it ─── */
function word(ctx, { cards, targets }) {
  const tile = (c, tag = "div") => {
    const x = plain(el(tag, "fg-word", `${c.img ? `<img src="${c.img}" alt="" loading="lazy">` : ""}<strong>${bi(c.term.en, c.term.es)}</strong>`));
    return x;
  };
  const guess = (i, c) => {
    const say = status();
    const list = el("div", "fg-words");
    for (const x of cards) {
      const b = tile(x, "button");
      b.type = "button";
      onTap(b, () => {
        if (x !== c) {
          b.disabled = true;
          sfx("nope");
          say.say(ctx.solo ? bi("Not that one. Read the clue again.", "Esa no es. Lee la pista otra vez.") : bi("Not that one. Ask for one more clue!", "Esa no es. ¡Pidan otra pista!"));
          return;
        }
        ctx.screen({
          step: count(i, targets.length),
          title: ["That’s the word!", "¡Esa es la palabra!"],
          body: [cubo("happy"), tile(c), el("div", "fg-why", `<p>${pair(c.example)}</p>`), has(c.frame) ? starter(c.frame, ctx.solo ? ["Now you say one:", "Ahora di una tú:"] : ["Say one together:", "Digan una juntos:"]) : null],
          actions: [go(() => deal(i + 1))],
        });
      });
      list.append(b);
    }
    const clue = el("div", "fg-card", `<p class="fg-q__text">${pair(c.clue)}</p>`);
    clue.append(listen(c.clue));
    ctx.screen({
      step: count(i, targets.length),
      title: ctx.solo ? ["Cubo forgot a word. Which one?", "Cubo olvidó una palabra. ¿Cuál es?"] : ["Give clues. Then guess!", "Den pistas. ¡Y adivinen!"],
      body: [
        ctx.solo ? clue : line(i % 2 ? ["Grown-up: talk, draw or act. Student: tap the word.", "Adultos: hablen, dibujen o actúen. Estudiante: toca la palabra."] : ["Student: talk, draw or act. Grown-up: tap the word.", "Estudiante: habla, dibuja o actúa. Adultos: toquen la palabra."], "fg-line fg-big"),
        list,
        say,
      ],
    });
  };
  const deal = (i) => {
    if (i >= targets.length) return ctx.next();
    const c = targets[i];
    if (ctx.solo) return guess(i, c);
    const who = i % 2 ? "adult" : "kid";
    secret(ctx, who, () => {
      const help = el("details", "fg-help", `<summary>${bi("Help me describe it", "Ayuda para describirla")}</summary><p>${pair(c.clue)}</p>`);
      ctx.screen({
        step: count(i, targets.length),
        title: ["The secret word", "La palabra secreta"],
        body: [
          tile(c),
          line(who === "kid" ? ["Describe it, draw it or act it out. Don’t say the word! Any language is fine.", "Descríbela, dibújala o actúala. ¡No digas la palabra! Puedes usar cualquier idioma."] : ["Describe it, draw it or act it out. Don’t say the word! Any language is fine.", "Descríbanla, dibújenla o actúenla. ¡No digan la palabra! Pueden usar cualquier idioma."]),
          help,
        ],
        actions: [go(() => guess(i, c), ["Hide it. I’m ready", "Ocultarla. ¡A jugar!"])],
      });
    });
  };
  deal(0);
}

/* ── Broken Step: find the line where the work goes wrong ──────────── */
function step(ctx, { scenario, steps, fix, frame }) {
  const say = status();
  const list = el("ol", "fg-steps");
  steps.forEach((s, i) => {
    const li = el("li");
    const b = button(pair(s), () => {
      if (!s.isGlitch) {
        b.disabled = true;
        b.classList.add("is-fine");
        sfx("nope");
        return say.say(bi(`Step ${i + 1} works. Keep looking.`, `El paso ${i + 1} está bien. ${ctx.solo ? "Sigue" : "Sigan"} buscando.`));
      }
      ctx.screen({
        title: ["You found the broken step!", ctx.solo ? "¡Encontraste el paso roto!" : "¡Encontraron el paso roto!"],
        body: [
          cubo("happy"),
          el("p", "fg-was", pair(s)),
          line(ctx.solo ? ["Fix it on paper. Say what you changed.", "Arréglalo en papel. Di qué cambiaste."] : ["Fix it on paper together. Say what you changed.", "Arréglenlo juntos en papel. Digan qué cambiaron."]),
          has(frame) ? starter(frame) : null,
        ],
        actions: [
          go(() =>
            ctx.screen({
              title: ["All fixed", "¡Arreglado!"],
              body: [cubo("calm"), el("div", "fg-why", `<p>${pair(fix)}</p>`), line(["Does your work match?", ctx.solo ? "¿Se parece a lo que hiciste?" : "¿Se parece a lo que hicieron?"])],
              actions: [go(ctx.next)],
            }), [ctx.solo ? "Check my fix" : "Check our fix", "Comprobar"]),
        ],
      });
    }, "fg-answer");
    li.append(b);
    list.append(li);
  });
  const story = el("div", "fg-card", `<p class="fg-q__text">${pair(scenario)}</p>`);
  story.append(listen(scenario));
  ctx.screen({
    title: ["One step is broken. Which one?", "Un paso está roto. ¿Cuál es?"],
    body: [
      story,
      ctx.solo
        ? line(["Check each step. Tap the broken one.", "Revisa cada paso. Toca el que está roto."])
        : line(["Read the steps. Then 1, 2, 3, both point! Tap the one you picked.", "Lean los pasos. ¡1, 2, 3, señalen los dos! Toquen el que eligieron."]),
      list,
      say,
    ],
  });
}

/** Name, one-line invitation and how to play, by round. */
export const ROUNDS = {
  truth: { name: ["Truth or Trick", "¿Verdad o trampa?"], icon: "👍", how: ["Some cards are true. Some are tricks. Can you tell?", "Unas tarjetas son verdad. Otras son trampas. ¿Las reconocen?"], soloHow: ["Some cards are true. Some are tricks. Can you tell?", "Unas tarjetas son verdad. Otras son trampas. ¿Las reconoces?"], play: truth },
  face: { name: ["Straight Face", "Cara seria"], icon: "😐", how: ["One of you knows the answer and may be tricking the other.", "Una persona sabe la respuesta y quizás quiere engañar a la otra."], soloHow: ["Cubo may be tricking you. Then you trick Cubo.", "Quizás Cubo te quiere engañar. Después lo engañas tú."], play: face },
  pop: { name: ["Pop the Tricks", "Revienta las trampas"], icon: "🎈", how: ["Pop every wrong answer. Don’t pop the true one!", "Revienten las respuestas incorrectas. ¡Cuidado con la verdadera!"], soloHow: ["Pop every wrong answer. Don’t pop the true one!", "Revienta las respuestas incorrectas. ¡Cuidado con la verdadera!"], play: pop },
  mind: { name: ["Change My Mind", "Convénceme"], icon: "🙃", how: ["The grown-up insists on something wrong. The student sets them straight.", "La persona adulta insiste en algo falso. Su estudiante le explica el error."], soloHow: ["Cubo insists on something wrong. Set Cubo straight.", "Cubo insiste en algo falso. Explícale el error."], play: mind },
  word: { name: ["Secret Word", "Palabra secreta"], icon: "🤫", how: ["Get the other person to say a math word. You can’t say it!", "Logren que la otra persona adivine una palabra de matemáticas. ¡Sin decirla!"], soloHow: ["Read the clue. Find the math word.", "Lee la pista. Encuentra la palabra de matemáticas."], play: word },
  step: { name: ["Broken Step", "El paso roto"], icon: "🔧", how: ["Someone’s work has one bad step. Find it and fix it.", "En este trabajo hay un paso malo. Encuéntrenlo y arréglenlo."], soloHow: ["Someone’s work has one bad step. Find it and fix it.", "En este trabajo hay un paso malo. Encuéntralo y arréglalo."], play: step },
};

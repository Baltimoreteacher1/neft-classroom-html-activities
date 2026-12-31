/** Tonight's Game: the story at the start, the team answer, the story's ending, and the goodbye. */
import { confetti, sfx } from "./game-fx.mjs";
import { answers, ariaText, because, bi, button, cubo, el, has, line, listen, pair, picture, question, row, screenShown, t } from "./game-kit.mjs";

const TILES_KEY = "fs_game_tiles_v1";
export const TILES = 8;

export function story(ctx) {
  const { hook } = ctx.deal;
  const card = el("div", "fg-card fg-card--story", `<p class="fg-q__text">${pair(hook)}</p>`);
  card.append(listen(hook, hook.guess));
  const start = (solo) => () => ctx.begin(solo);
  const lengths = el("div", "fg-mode-picker");
  lengths.setAttribute("role", "group");
  lengths.setAttribute("aria-label", ariaText(["Choose game length", "Elige la duración del juego"]));
  const modes = [
    [true, "⚡", ["Quick game", "Juego corto"], ["1 round · about 3 minutes", "1 ronda · unos 3 minutos"]],
    [false, "✨", ["Full game", "Juego completo"], ["2 rounds · about 7 minutes", "2 rondas · unos 7 minutos"]],
  ];
  const modeButtons = modes.map(([quick, icon, title, detail]) => {
    const choice = button("", () => {
      ctx.chooseMode(quick);
      markMode();
    }, "fg-mode");
    choice.innerHTML = `<span class="fg-mode__icon" aria-hidden="true">${icon}</span><span class="fg-mode__copy"><strong>${bi(...title)}</strong><small>${bi(...detail)}</small></span>`;
    choice.setAttribute("aria-label", ariaText([`${title[0]}. ${detail[0]}`, `${title[1]}. ${detail[1]}`]));
    choice.dataset.quick = String(quick);
    lengths.append(choice);
    return choice;
  });
  const markMode = () => {
    lengths.setAttribute("aria-label", ariaText(["Choose game length", "Elige la duración del juego"]));
    for (const choice of modeButtons) {
      const [, , title, detail] = modes.find(([quick]) => String(quick) === choice.dataset.quick);
      choice.setAttribute("aria-pressed", String(choice.dataset.quick === String(ctx.quick)));
      choice.setAttribute("aria-label", ariaText([`${title[0]}. ${detail[0]}`, `${title[1]}. ${detail[1]}`]));
    }
  };
  const players = row(
    button(["Two of us", "Los dos"], start(false), "is-main"),
    button(["Just me tonight", "Hoy juego solo yo"], start(true)),
  );
  players.setAttribute("role", "group");
  const refreshStoryLanguage = () => {
    markMode();
    players.setAttribute("aria-label", ariaText(["Who is playing tonight?", "¿Quiénes juegan hoy?"]));
  };
  ctx.setLanguageRefresh(refreshStoryLanguage);
  refreshStoryLanguage();
  ctx.screen({
    scene: true,
    title: ["Tonight’s mystery", "El misterio de hoy"],
    body: [
      card,
      el("p", "fg-line fg-big", pair(hook.guess)),
      line(["Say your guess out loud. You’ll find out at the end!", "Digan su respuesta en voz alta. ¡Al final se sabrá!"]),
    ],
    actions: [
      el("p", "fg-ask fg-mode-label", bi("Choose your game", "Elijan el juego")),
      lengths,
      el("p", "fg-ask fg-mode-label", bi("Who is playing tonight?", "¿Quiénes juegan hoy?")),
      players,
    ],
  });
}

/** One question, one shared answer, locked in on purpose. */
export function team(ctx) {
  const item = ctx.deal.final;
  let pick = -1;
  const lock = button(ctx.solo ? ["Lock it in", "Es mi respuesta final"] : ["Lock it in together", "Es nuestra respuesta final"], () => {
    const hit = pick === item.correct;
    ctx.screen({
      title: hit ? ["You did it!", ctx.solo ? "¡Lo lograste!" : "¡Lo lograron!"] : ["Not yet. Look at this!", ctx.solo ? "Todavía no. ¡Mira esto!" : "Todavía no. ¡Miren esto!"],
      body: [cubo(hit ? "happy" : "wow"), el("p", "fg-slip", `${bi("True answer:", "Respuesta verdadera:")} <strong>${pair(item.choices[item.correct])}</strong>`), because(item), hit ? null : line(["Now explain it in your own words.", ctx.solo ? "Ahora explícalo con tus propias palabras." : "Ahora explíquenlo con sus propias palabras."])],
      actions: [button(["Solve the mystery", "Resolver el misterio"], ctx.next, "is-main")],
    });
    if (hit) confetti(document.querySelector("#fg_game .fg-screen"));
  }, "is-main");
  lock.disabled = true;
  const list = answers(item, (i, b) => {
    pick = i;
    for (const x of list.children) x.setAttribute("aria-pressed", String(x === b));
    lock.disabled = false;
  });
  for (const x of list.children) x.setAttribute("aria-pressed", "false");
  ctx.screen({
    title: ctx.solo ? ["One last question", "La última pregunta"] : ["Same team now", "Ahora son un equipo"],
    body: [
      question(item.q),
      picture(ctx, item.q),
      ctx.solo
        ? line(["Work it out on paper. When you’re sure, lock it in.", "Resuélvelo en papel. Cuando tengas seguridad, confirma."])
        : line(["Work it out on paper. You both have to agree before you lock it in.", "Resuélvanlo en papel. Los dos deben estar de acuerdo antes de confirmar."]),
      list,
    ],
    actions: [lock],
  });
}

export function reveal(ctx) {
  const { hook } = ctx.deal;
  const said = el("p", "fg-line fg-big");
  said.setAttribute("role", "status");
  const who = row();
  const tell = (label, reply) => {
    const b = button(label, () => {
      for (const x of who.children) x.setAttribute("aria-pressed", String(x === b));
      said.innerHTML = t(reply);
    }, "fg-chip");
    b.setAttribute("aria-pressed", "false");
    who.append(b);
  };
  if (ctx.solo) {
    tell(["I was close", "Casi le doy"], ["Nice guess!", "¡Buena respuesta!"]);
    tell(["What a surprise!", "¡Qué sorpresa!"], ["Surprises are how we learn.", "De las sorpresas se aprende."]);
  } else {
    tell(["Student", "Estudiante"], ["Student, you go first next time!", "Estudiante, ¡la próxima vez empiezas tú!"]);
    tell(["Grown-up", "La persona adulta"], ["Grown-up, you go first next time!", "Adultos, ¡la próxima vez empiezan ustedes!"]);
    tell(["Both of us", "Los dos"], ["Great minds! High five.", "¡Qué buen equipo! Choquen las manos."]);
    tell(["Nobody!", "¡Nadie!"], ["The mystery fooled everyone tonight.", "El misterio los sorprendió a todos."]);
  }
  const answer = el("div", "fg-card fg-card--story fg-unsealed", `<p class="fg-q__text">${pair(hook.reveal)}</p>`);
  answer.append(listen(hook.reveal));
  answer.tabIndex = -1;
  const seal = el("div", "fg-seal", `<span aria-hidden="true">✉️</span>`);
  // The answer waits behind the seal, so the family can say their guesses once more before it opens.
  const after = [answer, el("p", "fg-ask", ctx.solo ? bi("How was your guess?", "¿Qué tal tu respuesta?") : bi("Whose guess was closer?", "¿Quién estuvo más cerca?")), who, said];
  for (const node of after) node.hidden = true;
  const open = button(["Open the answer", "Abrir la respuesta"], () => {
    for (const node of after) node.hidden = false;
    seal.remove();
    ready.remove();
    document.querySelector("#fg_game .fg-title").innerHTML = t(["Mystery solved", "Misterio resuelto"]);
    open.replaceWith(button(["Finish", "Terminar"], ctx.next, "is-main"));
    screenShown(); // Finish sits where Open was: a double tap must not skip the answer
    sfx("open");
    confetti(document.querySelector("#fg_game .fg-screen"));
    answer.focus({ preventScroll: true });
    answer.scrollIntoView({ block: "nearest" });
  }, "is-main");
  const ready = line(ctx.solo ? ["Say your guess one more time. Then open it!", "Di tu respuesta otra vez. ¡Luego ábrelo!"] : ["Each of you, say your guess one more time. Then open it!", "Cada persona dice su respuesta otra vez. ¡Luego ábranlo!"], "fg-line fg-big");
  ctx.screen({
    scene: true,
    title: ["The mystery answer", "La respuesta del misterio"],
    body: [el("p", "fg-was fg-was--plain", pair(hook)), seal, ready, ...after],
    actions: [open],
  });
}

/* Small things to do together. Free, quick, nothing to buy or post. */
const MOMENTS = [
  ["Everyone does a silly victory dance.", "Todos hacen un baile chistoso de la victoria."],
  ["The student picks the next song.", "El estudiante elige la próxima canción."],
  ["Grown-up, tell a story from when you were 11.", "Adultos, cuenten una historia de cuando tenían 11 años."],
  ["Make up a secret team handshake.", "Inventen un saludo secreto de equipo."],
  ["Say one thing the other person did well tonight.", "Digan algo que la otra persona hizo bien hoy."],
  ["Teach each other one word in another language.", "Enséñense una palabra en otro idioma."],
  ["Tell tonight’s answer like a TV news reporter.", "Cuenten la respuesta de hoy como en las noticias."],
  ["Give a high five in slow motion.", "Choquen las manos en cámara lenta."],
  ["Each of you: what made you laugh today?", "Cada persona cuenta: ¿qué te hizo reír hoy?"],
  ["Grown-up, tell one way you use math in your day.", "Adultos, cuenten cómo usan las matemáticas en su día."],
  ["Make your best thinking face. Hold it. Don’t laugh!", "Hagan su mejor cara de pensar. ¡Sin reírse!"],
  ["Student, teach tonight’s trick to someone else at home.", "Estudiante, enseña la trampa de hoy a otra persona en casa."],
];
const SOLO_MOMENTS = [
  ["Do a silly victory dance.", "Haz un baile chistoso de la victoria."],
  ["Tell tonight’s answer like a TV news reporter.", "Cuenta la respuesta de hoy como en las noticias."],
  ["Teach tonight’s trick to someone tomorrow.", "Mañana enseña la trampa de hoy a alguien."],
  ["Draw Cubo with a silly face.", "Dibuja a Cubo con una cara chistosa."],
  ["Stand up, stretch and take a bow.", "Levántate, estírate y haz una reverencia."],
];

/** Finished lessons by unit, on this device only. Each one opens a piece of the unit's picture. */
export function addTile(storage, unit, id) {
  let all = {};
  try {
    const kept = JSON.parse(storage.getItem(TILES_KEY) || "{}");
    if (kept && typeof kept === "object" && !Array.isArray(kept)) all = kept;
  } catch {
    /* start again */
  }
  const had = Array.isArray(all[unit]) ? all[unit] : [];
  const now = had.includes(id) ? had : [...had, id];
  all[unit] = now;
  try {
    storage.setItem(TILES_KEY, JSON.stringify(all));
  } catch {
    /* private mode: tonight's piece still shows */
  }
  return { open: Math.min(now.length, TILES), fresh: now.length > had.length && now.length <= TILES };
}

function unitPicture(ctx) {
  const { open, fresh } = ctx.tiles();
  const box = el("figure", "fg-tiles");
  box.innerHTML =
    `<div class="fg-tiles__grid" aria-hidden="true"><img src="${ctx.sceneUrl}" alt="">${Array.from({ length: TILES }, (_, i) => `<i class="${i < open ? (fresh && i === open - 1 ? "is-open is-new" : "is-open") : ""}"></i>`).join("")}</div>` +
    `<figcaption>${open === TILES ? bi(`The whole Unit ${ctx.unit} picture is open!`, `¡Ya se ve toda la imagen de la Unidad ${ctx.unit}!`) : bi(`${open} of ${TILES} pieces of the Unit ${ctx.unit} picture. Each lesson’s game opens one more.`, `${open} de ${TILES} piezas de la imagen de la Unidad ${ctx.unit}. El juego de cada lección abre otra.`)}</figcaption>`;
  return box;
}

export function party(ctx) {
  const pool = ctx.solo ? SOLO_MOMENTS : MOMENTS;
  const out = el("p", "fg-line fg-big fg-moment");
  out.setAttribute("role", "status");
  const cards = el("div", "fg-moments");
  [0, 1, 2].forEach((n) => {
    const b = button(`<span aria-hidden="true">?</span><span class="fg-sr">${bi(`Card ${n + 1}`, `Tarjeta ${n + 1}`)}</span>`, () => {
      for (const x of cards.children) x.disabled = true;
      b.classList.add("is-turned");
      sfx("flip");
      out.innerHTML = t(pool[(ctx.luck + n) % pool.length]);
    }, "fg-moment-card");
    cards.append(b);
  });
  ctx.screen({
    cheer: true,
    title: ctx.solo ? ["You finished tonight’s game!", "¡Terminaste el juego de hoy!"] : ["You finished tonight’s game!", "¡Terminaron el juego de hoy!"],
    body: [
      unitPicture(ctx),
      el("p", "fg-ask", ctx.solo ? bi("You earned a card. Pick one!", "Ganaste una tarjeta. ¡Elige una!") : bi("Your team earned a card. Pick one!", "Su equipo ganó una tarjeta. ¡Elijan una!")),
      cards,
      out,
    ],
    actions: [button(["Next", "Siguiente"], () => bye(ctx), "is-main")],
  });
}

function bye(ctx) {
  const { challenge } = ctx.deal;
  const soon = el("div", "fg-soon");
  ctx.upcoming().then((next) => {
    if (next) soon.innerHTML = `<p class="fg-tag">${bi("Coming in the next lesson", "En la próxima lección")}</p><p class="fg-q__text">${pair(next)}</p>`;
  });
  const real = has(challenge) && !ctx.solo ? el("div", "fg-card", `<p class="fg-tag">${bi("Try it for real, tonight or at dinner", "Háganlo de verdad, hoy o en la cena")}</p><p>${pair(challenge)}</p>`) : null;
  real?.append(listen(challenge));
  ctx.screen({
    title: ["That’s it for tonight", "Eso es todo por hoy"],
    body: [real, soon, line(["Tonight’s practice is done. Want to try a few problems too?", ctx.solo ? "Terminaste la práctica de hoy. ¿Quieres probar unos problemas también?" : "Terminaron la práctica de hoy. ¿Quieren probar unos problemas también?"])],
    actions: [button(["Done for tonight", "Listo por hoy"], ctx.close, "is-main"), button(["Try some problems", "Probar unos problemas"], ctx.problems), button(["Play again with new cards", "Jugar otra vez con otras tarjetas"], ctx.again)],
  });
}

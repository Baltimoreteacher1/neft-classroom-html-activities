/**
 * Guardian battles: a turn-based fight at every sector exit.
 *
 * Every correct answer is an attack; a streak grows the damage and every third hit in a row is a
 * MEGA BLAST. A miss lets the guardian strike one of the bot's three shields, explains the mistake,
 * and serves a fresh question (so a choice is never guessed through). Losing every shield reboots the
 * bot with full shields; the guardian keeps its damage, so a battle always moves forward. There is
 * no timer. Questions come from the tested Bonus Spark generator in gearworks-model.mjs.
 */

import { generateBonusSpark, gradeProblem, optionFeedback } from "./gearworks-model.mjs";

export const MAX_SHIELDS = 3;
export const BATTLE_KEY = "gearworks-battles-v1";

export const GUARDIANS = [
  {
    name: { en: "Volt Golem", es: "Gólem de voltios" },
    taunt: { en: "My powers multiply. Do yours?", es: "Mis potencias se multiplican. ¿Y las tuyas?" },
    hp: 40,
    topics: ["powers"],
    color: "#F2C15B",
  },
  {
    name: { en: "Press Brute", es: "Bruto de la prensa" },
    taunt: { en: "I crush unlike terms together!", es: "¡Aplasto términos distintos juntos!" },
    hp: 50,
    topics: ["expressions"],
    color: "#1FA6A2",
  },
  {
    name: { en: "Vault Warden", es: "Guardián de la bóveda" },
    taunt: { en: "No factor gets past my gears.", es: "Ningún factor pasa mis engranajes." },
    hp: 60,
    topics: ["gcf", "lcm"],
    color: "#7BC7C2",
  },
  {
    name: { en: "Reactor Overlord", es: "Señor del reactor" },
    taunt: { en: "Every Unit 6 skill at once. Try me.", es: "Todas las destrezas de la Unidad 6 a la vez. Atrévete." },
    hp: 100,
    topics: ["powers", "expressions", "gcf", "lcm"],
    color: "#D96A3A",
    boss: true,
  },
];

/** Damage for a correct answer on a streak of `streak` hits in a row (streak >= 1). */
export function battleDamage(streak) {
  const s = Math.max(1, Math.trunc(Number(streak) || 1));
  const base = Math.min(25, 10 + (s - 1) * 5);
  const mega = s % 3 === 0;
  return { amount: mega ? base * 2 : base, mega };
}

export function createBattle(sector, seed = 0) {
  const guardian = GUARDIANS[sector] || GUARDIANS[0];
  return { sector, guardian, hp: guardian.hp, shields: MAX_SHIELDS, streak: 0, round: 0, seed, reboots: 0, over: false };
}

export function battleQuestion(battle) {
  const { topics } = battle.guardian;
  const topic = topics[battle.round % topics.length];
  return generateBonusSpark(topic, battle.seed + battle.round);
}

/** Applies one answer. Returns what happened so the page can animate and announce it. */
export function resolveTurn(battle, correct) {
  battle.round += 1;
  if (correct) {
    battle.streak += 1;
    const { amount, mega } = battleDamage(battle.streak);
    battle.hp = Math.max(0, battle.hp - amount);
    battle.over = battle.hp === 0;
    return { kind: "hit", amount, mega, won: battle.over };
  }
  battle.streak = 0;
  battle.shields -= 1;
  if (battle.shields <= 0) {
    battle.shields = MAX_SHIELDS;
    battle.reboots += 1;
    return { kind: "struck", reboot: true };
  }
  return { kind: "struck", reboot: false };
}

function readWins() {
  try {
    const raw = JSON.parse(localStorage.getItem(BATTLE_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((n) => Number.isInteger(n) && n >= 0 && n < GUARDIANS.length) : [];
  } catch {
    return [];
  }
}

function recordWin(sector) {
  const wins = readWins();
  if (wins.includes(sector)) return false;
  try {
    localStorage.setItem(BATTLE_KEY, JSON.stringify([...wins, sector]));
  } catch {
    /* private mode */
  }
  return true;
}

/* -------------------------------------------------------------------- page -- */

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const SVG_NS = "http://www.w3.org/2000/svg";

/** A chunky guardian robot. Angry eyes, glowing core in the guardian's colour. */
function guardianArt(color, boss) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 160 170");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.innerHTML = `
    <path d="M80 6v18" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="80" cy="8" r="7" fill="${color}"/>
    <rect x="34" y="24" width="92" height="56" rx="14" fill="#17324D" stroke="${color}" stroke-width="4"/>
    <path d="M50 44l22 8M110 44l-22 8" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
    <rect x="52" y="52" width="18" height="12" rx="3" fill="#FF6A4D"/>
    <rect x="90" y="52" width="18" height="12" rx="3" fill="#FF6A4D"/>
    <path d="M60 72h40" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <rect x="24" y="86" width="112" height="60" rx="16" fill="#0F2238" stroke="${color}" stroke-width="4"/>
    <circle cx="80" cy="116" r="16" fill="${color}" class="guardian-core"/>
    <circle cx="80" cy="116" r="7" fill="#F7F4EC"/>
    <rect x="4" y="92" width="18" height="44" rx="8" fill="${color}"/>
    <rect x="138" y="92" width="18" height="44" rx="8" fill="${color}"/>
    <rect x="40" y="148" width="26" height="18" rx="5" fill="#17324D" stroke="${color}" stroke-width="3"/>
    <rect x="94" y="148" width="26" height="18" rx="5" fill="#17324D" stroke="${color}" stroke-width="3"/>
    ${boss ? `<path d="M44 24l10-16 10 16M96 24l10-16 10 16" fill="${color}"/>` : ""}`;
  return svg;
}

/**
 * Mounts the battle dialog once. `open(sector, onWin)` starts a fight; onWin runs after the
 * victory screen's Continue button.
 */
export function mountBattle({ getLang, play, fx, botAvatar, isQuiet, onReward }) {
  const es = () => getLang() === "es";
  const tr = (copy) => (copy ? copy[es() ? "es" : "en"] ?? copy.en : "");

  const modal = el("div", "banner battle-modal");
  modal.hidden = true;
  const card = el("div", "battle-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "battle-title");
  const title = el("h2", "battle-title");
  title.id = "battle-title";
  const kicker = el("p", "eyebrow battle-kicker");

  const arena = el("div", "battle-arena");
  const heroSide = el("div", "battle-side battle-hero");
  const heroArt = el("div", "battle-art");
  const shieldRow = el("p", "battle-shields");
  heroSide.append(heroArt, shieldRow);
  const versus = el("span", "battle-vs", "VS");
  versus.setAttribute("aria-hidden", "true");
  const foeSide = el("div", "battle-side battle-foe");
  const foeArt = el("div", "battle-art");
  const hpWrap = el("div", "battle-hp");
  const hpTrack = el("span", "battle-hp-track");
  const hpFill = el("span", "battle-hp-fill");
  hpTrack.append(hpFill);
  const hpText = el("b", "battle-hp-text");
  hpWrap.append(hpTrack, hpText);
  const taunt = el("p", "battle-taunt");
  foeSide.append(foeArt, hpWrap, taunt);
  arena.append(heroSide, versus, foeSide);

  const form = el("form", "battle-question");
  form.noValidate = true;
  const stem = el("p", "battle-stem");
  stem.id = "battle-stem";
  const answer = el("div", "battle-answer");
  const attack = el("button", "btn btn-primary battle-attack");
  attack.type = "submit";
  form.append(stem, answer, attack);

  const log = el("p", "battle-log");
  log.setAttribute("role", "status");
  log.setAttribute("aria-live", "polite");

  const footer = el("div", "battle-actions");
  const retreat = el("button", "btn btn-ghost btn-sm");
  retreat.type = "button";
  const cont = el("button", "btn btn-primary");
  cont.type = "button";
  cont.hidden = true;
  footer.append(retreat, cont);

  card.append(kicker, title, arena, form, log, footer);
  modal.append(card);
  document.body.append(modal);

  let battle = null;
  let problem = null;
  let onWin = null;
  let returnFocus = null;

  function setLabels() {
    attack.textContent = es() ? "⚔ ¡Atacar!" : "⚔ Attack!";
    retreat.textContent = es() ? "Retirarse" : "Retreat";
    cont.textContent = es() ? "Abrir la salida ▶" : "Open the exit ▶";
  }

  function syncMeters() {
    const pct = Math.round((battle.hp / battle.guardian.hp) * 100);
    hpFill.style.width = `${pct}%`;
    hpWrap.classList.toggle("is-low", pct <= 34);
    hpText.textContent = es() ? `PV ${battle.hp} / ${battle.guardian.hp}` : `HP ${battle.hp} / ${battle.guardian.hp}`;
    shieldRow.textContent = "";
    for (let i = 0; i < 3; i += 1) {
      shieldRow.append(el("span", i < battle.shields ? "shield is-up" : "shield", "🛡"));
    }
    shieldRow.setAttribute("aria-label", es() ? `Escudos: ${battle.shields} de 3` : `Shields: ${battle.shields} of 3`);
    shieldRow.setAttribute("role", "img");
    const streakText = battle.streak >= 2 ? (es() ? ` · racha x${battle.streak}` : ` · streak x${battle.streak}`) : "";
    kicker.textContent = (es() ? `Ronda ${battle.round + 1}` : `Round ${battle.round + 1}`) + streakText;
  }

  function renderQuestion() {
    problem = battleQuestion(battle);
    stem.textContent = tr(problem.prompt).replace(/^Bonus Spark · |^Chispa extra · /, "");
    answer.textContent = "";
    if (problem.type === "choice") {
      const group = el("div", "battle-options");
      group.setAttribute("role", "group");
      group.setAttribute("aria-labelledby", "battle-stem");
      for (const option of problem.options) {
        const button = el("button", "opt battle-opt", tr(option));
        button.type = "button";
        button.dataset.id = option.id;
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          for (const b of group.children) b.setAttribute("aria-pressed", String(b === button));
        });
        group.append(button);
      }
      answer.append(group);
    } else {
      for (const field of problem.fields || []) {
        const label = el("label", "battle-field");
        label.append(el("span", "", tr(field.label) || (es() ? "Respuesta" : "Answer")));
        const input = el("input");
        input.dataset.key = field.key;
        input.autocomplete = "off";
        input.spellcheck = false;
        if (field.placeholder) input.placeholder = field.placeholder;
        if (field.numeric !== undefined) input.inputMode = "decimal";
        label.append(input);
        answer.append(label);
      }
    }
    attack.disabled = false;
    syncMeters();
    const first = answer.querySelector("button, input");
    first?.focus();
  }

  function readResponse() {
    if (problem.type === "choice") {
      return { choice: answer.querySelector('[aria-pressed="true"]')?.dataset.id };
    }
    const fields = {};
    for (const input of answer.querySelectorAll("input")) fields[input.dataset.key] = input.value;
    return { fields };
  }

  function animate(target, className) {
    if (isQuiet()) return;
    target.classList.remove(className);
    void target.offsetWidth;
    target.classList.add(className);
    window.setTimeout(() => target.classList.remove(className), 600);
  }

  function onAttack(event) {
    event.preventDefault();
    if (!battle || battle.over || attack.disabled) return;
    const response = readResponse();
    const empty = problem.type === "choice"
      ? !response.choice
      : Object.values(response.fields).every((v) => !String(v).trim());
    if (empty) {
      log.textContent = es() ? "Elige o escribe una respuesta para atacar." : "Pick or type an answer to attack.";
      return;
    }
    attack.disabled = true;
    const { correct } = gradeProblem(problem, response);
    const result = resolveTurn(battle, correct);
    if (result.kind === "hit") {
      animate(foeArt, "is-hit");
      fx?.burst(result.mega ? "combo" : "spark", foeArt, result.mega ? 1 : 0.7);
      fx?.floatText(`-${result.amount}${result.mega ? " MEGA!" : ""}`, foeArt);
      play(result.mega ? "combo" : "hit");
      log.textContent = result.mega
        ? es() ? `¡MEGA DESCARGA! ${result.amount} de daño. ${tr(problem.sol)}` : `MEGA BLAST! ${result.amount} damage. ${tr(problem.sol)}`
        : es() ? `¡Golpe! ${result.amount} de daño. ${tr(problem.sol)}` : `Hit! ${result.amount} damage. ${tr(problem.sol)}`;
    } else {
      animate(heroArt, "is-hit");
      animate(card, "fx-shake");
      play("bad");
      if (!isQuiet()) navigator.vibrate?.(90);
      const why = problem.type === "choice" ? optionFeedback(problem, response.choice) : null;
      const lead = result.reboot
        ? es() ? "¡Sin escudos! El robot se reinicia con 3 escudos nuevos. El guardián conserva su daño." : "Shields down! The bot reboots with 3 fresh shields. The guardian keeps its damage."
        : es() ? "¡El guardián contraataca! Pierdes un escudo." : "The guardian strikes back! One shield lost.";
      // Never the worked answer on a miss (product decision "games: no solution on miss"): why + a hint.
      const hint = tr(problem.hint);
      log.textContent = [lead, why ? tr(why) : "", hint ? (es() ? `Pista: ${hint}` : `Hint: ${hint}`) : ""]
        .filter(Boolean)
        .join(" ");
    }
    syncMeters();
    if (result.won) {
      win();
      return;
    }
    window.setTimeout(renderQuestion, isQuiet() ? 0 : 450);
  }

  function win() {
    const firstWin = recordWin(battle.sector);
    form.hidden = true;
    retreat.hidden = true;
    cont.hidden = false;
    foeArt.classList.add("is-down");
    title.textContent = es() ? `¡${tr(battle.guardian.name)} derrotado!` : `${tr(battle.guardian.name)} defeated!`;
    taunt.textContent = es() ? "…sistema… apagado…" : "...system... offline...";
    fx?.burst("mega", foeArt, 1.2);
    play("rank");
    const reward = onReward?.({ sector: battle.sector, firstWin, reboots: battle.reboots }) || "";
    log.textContent = (es() ? "¡Victoria! " : "Victory! ") + reward;
    cont.focus();
  }

  function open(sector, winCallback) {
    returnFocus = document.activeElement;
    battle = createBattle(sector, Math.floor(Math.random() * 1000));
    onWin = winCallback;
    setLabels();
    title.textContent = es() ? `¡Combate: ${tr(battle.guardian.name)}!` : `Battle: ${tr(battle.guardian.name)}!`;
    taunt.textContent = `“${tr(battle.guardian.taunt)}”`;
    modal.classList.toggle("is-boss", Boolean(battle.guardian.boss));
    foeArt.className = "battle-art";
    foeArt.replaceChildren(guardianArt(battle.guardian.color, battle.guardian.boss));
    heroArt.replaceChildren(botAvatar());
    form.hidden = false;
    retreat.hidden = false;
    cont.hidden = true;
    log.textContent = es()
      ? "Cada respuesta correcta es un ataque. Tres seguidas = MEGA DESCARGA. Sin reloj."
      : "Every correct answer is an attack. Three in a row = MEGA BLAST. No clock.";
    modal.hidden = false;
    play("alarm");
    renderQuestion();
  }

  function close() {
    modal.hidden = true;
    battle = null;
    returnFocus?.focus?.();
  }

  form.addEventListener("submit", onAttack);
  retreat.addEventListener("click", close);
  cont.addEventListener("click", () => {
    const done = onWin;
    close();
    done?.();
  });
  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && battle && !battle.over) {
      event.stopPropagation();
      close();
    }
  });

  return { isOpen: () => !modal.hidden, open };
}

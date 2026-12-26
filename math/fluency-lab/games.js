// Game Room: four untimed games on the grade's own fact trail, a sticker book, and a short review of misses.
import { TRAILS, loadTrail, recordFact, recordMiss, saveTrail } from "./fact-trail.js";
import { getGrade } from "./problem-bank.js";
import { ALL_STOPS, stopOptions, stopsFor } from "./game-pool.js";
import { playHunt, playMatch } from "./card-games.js";
import { playSort } from "./sort-game.js";
import { playMistake } from "./mistake-game.js";
import { playMake } from "./make-game.js";
import { playFamily } from "./family-game.js";
import { playMake24 } from "./make24-game.js";
import { playChallenge } from "./challenge-game.js";
import { playTeamRelay } from "./team-relay-game.js";
import { playBaseball } from "./baseball-game.js";
import { playGuess } from "./guess-game.js";
import { playHiding } from "./hiding-game.js";
import { playRace } from "./race-game.js";
import { bandLabel, filterRowHtml, matchesFilter, withCatalog } from "./game-catalog.js";
import { shopPanel } from "./buddy-shop.js";
import { currentGreenLight, noteGreenDay } from "./green-light.js"; // fl-teacher
import { playDuel } from "./duel-game.js";
import { playBalance } from "./balance-game.js";
import { playFlip } from "./flip-game.js";
import { buddyPanel, buddySvg, moodFor, reactionFor } from "./buddy.js";
import { cleanBuddy } from "./rewards.js";
import { playPicture } from "./picture-game.js";
import { SCENES, SCENE_IDS } from "./scenes.js";
import {
  buyItem,
  celebrate,
  claimNewStickers,
  dailyGame,
  daysThisWeek,
  loadRewards,
  rankFor,
  recordGame,
  saveRewards,
  stickerShelf,
  stickerToast,
  summarize,
} from "./rewards.js";
import { E8_REGISTRY } from "./e8/game-room.js";
import { t } from "./i18n.js";
import { peekCap } from "./step-leak.js";
import { mathText, stepsBlock } from "./trail-pictures.js";
import { languagePromptHtml } from "./language-bridge.js";
import { playArrayArchitect, playFractionForge, playNumberQuest, SIGNATURE_GAME_ICONS } from "./signature-games.js";
import { playPuzzleWorld, PUZZLE_WORLD_ICONS, PUZZLE_WORLDS } from "./puzzle-worlds.js";
import { playFluencyRally, playMathWorldBuilder, playNumberPuzzleStudio } from "./publisher-games.js";
import { playFactorFractionPath, playPersonalGhost, playStrategyMatch, playTargetHive } from "./strategy-games.js";
import { CLASSIC_GAME_ICONS } from "./game-icons.js";
import { mountJuice } from "./game-juice.js";
import { mapHtml } from "./game-map.js";
import { setSound, soundOn } from "./sounds.js";

const PUBLISHER_GAME_ICONS = {
  mathworldbuilder: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M18 71h84M25 68V38h70v30M36 38V27h48v11M35 48h18v20H35zm32 0h18v20H67zM53 38v-9m14 9v-9" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M20 25h10m-5-5v10m64-12h10m-5-5v10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  numberpuzzlestudio: '<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="20" y="14" width="34" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><rect x="66" y="14" width="34" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><rect x="43" y="52" width="34" height="25" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M37 23v10m-5-5h10m41-5v10m-5-5h10m-23 29v10m-5-5h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  fluencyrally: '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M12 68h96M18 60c17 0 17-30 34-30s17 30 34 30 17-18 22-25" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M90 20v19m0-19h18l-6 7 6 6H90" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="52" cy="30" r="5" fill="currentColor"/><circle cx="86" cy="60" r="5" fill="currentColor"/></svg>',
};
const GAME_ICONS = { ...SIGNATURE_GAME_ICONS, ...PUZZLE_WORLD_ICONS, ...PUBLISHER_GAME_ICONS };

const REGISTRY = [
  { id: "mathworldbuilder", name: "Math World Builder", icon: "", blurb: "Plan structures on a grid and balance floor area with building resources.", run: playMathWorldBuilder },
  { id: "numberpuzzlestudio", name: "Number Puzzle Studio", icon: "", blurb: "Compose numbers, find valid pairs, and compare flexible strategies.", run: playNumberPuzzleStudio },
  { id: "fluencyrally", name: "Fluency Rally", icon: "", blurb: "Choose a mathematical route and calculate each checkpoint at your pace.", run: playFluencyRally },
  { id: "strategymatch", name: "Strategy Match", icon: "🧩", blurb: "Match an expression to a number line, array, or fraction model.", run: playStrategyMatch },
  { id: "targethive", name: "Target Number Hive", icon: "🐝", blurb: "Build two different expressions that reach the same target.", run: playTargetHive },
  { id: "factorfractionpath", name: "Factor & Fraction Path Builder", icon: "🧱", blurb: "Solve calm, untimed prompts to build a path one bridge at a time.", run: playFactorFractionPath },
  { id: "ghostsprint", name: "Personal Ghost Sprint", icon: "👻", blurb: "Try a calm run against your own accuracy-adjusted best, with Zen mode available.", run: playPersonalGhost },
  {
    id: "numberquest",
    name: "Number Garden",
    icon: "",
    blurb: "Estimate on an interactive number line and explain your benchmark.",
    grades: [0, 1, 2],
    run: playNumberQuest,
  },
  {
    id: "arrayarchitect",
    name: "Array Architects",
    icon: "",
    blurb: "Build and decompose arrays to match a multiplication total.",
    grades: [3, 4, 5, 6, 7, 8],
    run: playArrayArchitect,
  },
  {
    id: "fractionforge",
    name: "Fraction Forge",
    icon: "",
    blurb: "Adjust a fraction model to forge an equivalent amount.",
    grades: [3, 4, 5, 6, 7, 8],
    run: playFractionForge,
  },
  ...PUZZLE_WORLDS.map((world) => ({
    id: world.id,
    name: world.name,
    icon: "",
    blurb: world.blurb,
    grades: ({
      balancestation: [6, 7, 8], equationfactory: [6, 7, 8], ratiocity: [6, 7],
      fractionbridge: [3, 4, 5, 6], tenframefactory: [0, 1, 2], divisionharbor: [3, 4, 5],
      decimaldashboards: [4, 5, 6], integerexpedition: [6, 7], graphcity: [7, 8],
    })[world.id] || [3, 4, 5, 6, 7, 8],
    run: (container, options) => playPuzzleWorld(container, { ...options, gameId: world.id }),
  })),
  {
    id: "match",
    name: "Fact Match",
    icon: "🃏",
    blurb: "Flip cards to pair each problem with its answer.",
    run: playMatch,
  },
  {
    id: "hunt",
    name: "Target Hunt",
    icon: "🎯",
    blurb: "Find every problem that equals the target number.",
    run: playHunt,
  },
  {
    id: "sort",
    name: "Answer Sort",
    icon: "🗂️",
    blurb: "Sort problems by whether their answer is less than a number.",
    run: playSort,
  },
  {
    id: "mistake",
    name: "Spot the Mistake",
    icon: "🔍",
    blurb: "Find the wrong step in a solution, then fix it.",
    run: playMistake,
  },
  {
    id: "make",
    name: "Make It",
    icon: "🧩",
    blurb: "Tap two tiles that make the target. Find every pair.",
    run: playMake,
  },
  {
    id: "duel",
    name: "Spell Duel",
    icon: "🪄",
    blurb: "Cast spells with right answers, calm creatures, earn gold, and hatch pets.",
    run: playDuel,
  },
  {
    id: "make24",
    name: "Make 24",
    icon: "🎴",
    blurb: "Combine four numbers with + − × ÷ to make 24.",
    grades: [3, 4, 5, 6, 7, 8],
    run: playMake24,
  },
  {
    id: "challenge",
    name: "Class Code Challenge",
    icon: "🔑",
    blurb: "Enter a class code to get the same problems as your whole class.",
    run: playChallenge,
  },
  {
    id: "teamrelay",
    name: "Team Relay",
    icon: "🤝",
    blurb: "Teams take turns on one problem each and earn the stars together.",
    run: playTeamRelay,
  },
  {
    id: "baseball",
    name: "Math Baseball",
    icon: "⚾",
    blurb: "Pick a swing, answer to hit, and run the bases. Play alone or take turns with a friend.",
    run: playBaseball,
  },
  {
    id: "guess",
    name: "Guess the Number",
    icon: "🔢",
    blurb: "Find the secret number. A number line shows what is still possible.",
    run: playGuess,
  },
  {
    id: "hiding",
    name: "How Many Are Hiding?",
    icon: "🍃",
    blurb: "Some counters show and a leaf hides the rest. Work out the hidden part and grow Pip’s garden.",
    grades: [0, 1, 2],
    run: playHiding,
  },
  {
    id: "race",
    name: "Math Race",
    icon: "🏎️",
    blurb: "Each right answer moves your car up. Beat the rival's set plan; there is no clock.",
    run: playRace,
  },
  {
    id: "family",
    name: "Fact Family Builder",
    icon: "👨‍👩‍👧",
    blurb: "Build all four equations from three numbers.",
    grades: [1, 2, 3, 4, 5],
    run: playFamily,
  },
  {
    id: "balance",
    name: "Balance It",
    icon: "⚖️",
    blurb: "Find the number that makes the scale balance.",
    run: playBalance,
  },
  {
    id: "flip",
    name: "Tricky Facts",
    icon: "💪",
    blurb: "Flash cards for facts you missed. Retire a card when you get it.",
    run: playFlip,
  },
  {
    id: "picture",
    name: "Mystery Picture",
    icon: "🖼️",
    blurb: "Solve problems to clear the fog from a hidden picture.",
    run: playPicture,
  },
  ...E8_REGISTRY,
];
// Every card carries its grade band and filter tags (see game-catalog.js).
export const GAMES = REGISTRY.map(withCatalog);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const starRow = (count) =>
  `<span class="tr-stars big" role="img" aria-label="${t("{n} of 3 stars", { n: count })}">${[1, 2, 3].map((n) => `<span class="tr-star${n <= count ? " on" : ""}" aria-hidden="true">★</span>`).join("")}</span>`;

// The review after a game shows the steps up to, but not including, the one that names the answer.
function reviewBody(item, id, shown) {
  const steps = item.steps || [];
  return `<p class="gm-review-q">${mathText(item.question)}</p>${stepsBlock(steps, shown, { id, cap: Math.max(1, peekCap(item)) })}`;
}

export function mountGames(container, { grade, autostart = null, assignedStop = null, onEvidence = () => {} }) {
  const stops = stopsFor(grade);
  let stop =
    assignedStop && stops.some((entry) => entry.id === assignedStop) ? assignedStop : ALL_STOPS;
  let scenePick = "next";
  let filter = "all";
  let stopGame = null;
  let juice = null;
  let lastSteps = 0;
  const stopJuice = () => {
    if (juice) lastSteps = juice.steps();
    juice?.stop();
    juice = null;
  };
  let reviewItems = [];
  container.style.setProperty("--trail", getGrade(grade).color);

  const nextScene = (rewards) =>
    scenePick !== "next" && SCENES[scenePick]
      ? scenePick
      : SCENE_IDS.find((id) => !rewards.scenes.includes(id)) ||
        SCENE_IDS[Math.floor(Math.random() * SCENE_IDS.length)];

  const visibleGames = () => GAMES.filter((game) => (!game.grades || game.grades.includes(grade)) && matchesFilter(game, filter));
  const shownText = () => (visibleGames().length === 1 ? t("Showing 1 game") : t("Showing {n} games", { n: visibleGames().length }));
  const cardsHtml = (rewards) => {
    const daily = dailyGame(Date.now(), grade);
    return visibleGames()
      .map(
        (game) => `<button type="button" class="gm-game${GAME_ICONS[game.id] ? ` gm-signature gm-${game.id}` : CLASSIC_GAME_ICONS[game.id] ? " gm-classic" : ""}${game.id === daily ? " today" : ""}" data-game="${game.id}">${game.id === daily ? `<em class="gm-today">${t("Today’s pick")}</em>` : ""}<span class="gm-icon" aria-hidden="true">${GAME_ICONS[game.id] || CLASSIC_GAME_ICONS[game.id] || esc(game.icon)}</span><b>${t(game.name)}</b><small>${t(game.blurb)}</small><span class="gm-band">${esc(bandLabel(game.gradeBand))}</span>${starRow(rewards.best[game.id] || 0)}</button>`,
      )
      .join("");
  };

  const recentHtml = (rewards) => {
    const games = rewards.recent.map((id) => GAMES.find((game) => game.id === id)).filter((game) => game && (!game.grades || game.grades.includes(grade)));
    return games.length
      ? `<div class="gm-recent" role="group" aria-label="${t("Jump back in")}"><span>${t("Jump back in")}</span>${games.map((game) => `<button type="button" data-play="${game.id}">${t(game.name)}</button>`).join("")}</div>`
      : "";
  };

  const surprise = (not = "") => {
    const games = visibleGames().filter((game) => !["challenge", "teamrelay", "flip", not].includes(game.id));
    start((games[Math.floor(Math.random() * games.length)] || visibleGames()[0]).id);
  };

  function renderMenu(notice = "") {
    stopJuice();
    stopGame?.();
    stopGame = null;
    container.onclick = null;
    document.body.classList.remove("trail-playing");
    const rewards = loadRewards();
    const light = currentGreenLight(); // fl-teacher: Daily Green Light
    if (noteGreenDay(rewards, light)) saveRewards(rewards);
    const summary = summarize(loadTrail(), rewards);
    const rank = rankFor(summary);
    container.innerHTML = `
      <header class="gm-head">
        <div><p class="section-label">${esc(t(getGrade(grade).label))}: ${esc(t(TRAILS[grade].focus))}</p><h2>${t("Game Room")}</h2>
      <div class="gm-quick">
        <button type="button" class="gm-play" data-play="${dailyGame(Date.now(), grade)}"><span aria-hidden="true">▶</span> ${t("Play now")}<small>${t(GAMES.find((game) => game.id === dailyGame(Date.now(), grade))?.name || "")}</small></button>
        <button type="button" class="gm-surprise" data-surprise><span aria-hidden="true">🎲</span> ${t("Surprise me")}</button>
        <button type="button" class="gm-sound" data-gm-sound aria-pressed="${soundOn()}"><span aria-hidden="true">${soundOn() ? "🔊" : "🔈"}</span> ${soundOn() ? t("Sound on") : t("Sound off")}</button>
      </div>
      ${recentHtml(rewards)}
          <p>${t("No timers. Think it through, and play as long as you like. Facts you missed lately come back in mixed play.")}</p></div>
        <p class="gm-rank"><b aria-hidden="true">${rank.icon}</b><span>${rank.name}<small>${rank.next ? t("{n} more points to {rank}", { n: rank.next.at - rank.score, rank: rank.next.name }) : t("Top rank reached")}</small></span></p>
      </header>
      ${mapHtml(rewards.journey)}
      <details class="gm-settings"><summary>${t("Game settings")}</summary><div class="gm-options">
        <label class="gm-stop">${t("Practice which facts?")}
          <select id="gm-stop">${stopOptions(stops, stop)}</select>
        </label>
        <label class="gm-stop">${t("Mystery Picture")}
          <select id="gm-scene"><option value="next"${scenePick === "next" ? " selected" : ""}>${t("Next new picture")}</option>${SCENE_IDS.map((id) => `<option value="${id}"${scenePick === id ? " selected" : ""}>${esc(t(SCENES[id].title))}${rewards.scenes.includes(id) ? " ✓" : ""}</option>`).join("")}</select>
        </label>
        <label class="gm-stop">${t("My weekly goal")}
          <select id="gm-goal">${[2, 3, 4, 5].map((n) => `<option value="${n}"${rewards.goal === n ? " selected" : ""}>${t("{n} days a week", { n })}</option>`).join("")}</select>
        </label>
        <label class="gm-calm"><input type="checkbox" id="gm-calm"${rewards.calm ? " checked" : ""} /> ${t("Calm mode")} <small>${t("Fewer cards, a head start on the picture")}</small></label>
        <label class="gm-calm gm-mastery-calm"><input type="checkbox" id="gm-mastery"${rewards.masteryMode ? " checked" : ""} /> 🧠 ${t("Deep Thinker Mode")} <small>${t("Untimed mastery; hints and persistent solving earn full stars")}</small></label>
      </div></details>
      ${notice ? `<p class="gm-note" role="status">${esc(notice)}</p>` : ""}
      ${filterRowHtml(filter)}
      <p class="gm-shown" id="gm-shown" role="status">${shownText()}</p>
      <div class="gm-menu">${cardsHtml(rewards)}</div>
      ${languagePromptHtml({ grade, name: TRAILS[grade].focus }, { compact: true, heading: t("Game talk: notice, explain, check") })}
      <p class="gm-goal-progress" id="gm-goal-progress">${t("This week: {a} of {b} days", { a: Math.min(daysThisWeek(rewards.days), rewards.goal), b: rewards.goal })}</p>
      ${buddyPanel(rewards, summary)}
      ${shopPanel(rewards, light)}
      <section class="gm-book" aria-labelledby="gm-book-title"><h3 id="gm-book-title">${t("My sticker book")}</h3>${stickerShelf(summary)}</section>`;
    container.onclick = (event) => {
      const button = event.target.closest("[data-game], [data-play]");
      if (button) return start(button.dataset.game || button.dataset.play);
      if (event.target.closest("[data-surprise]")) return surprise();
      const sound = event.target.closest("[data-gm-sound]");
      if (sound) {
        // The header switch owns the setting and its label; use it when the page has one.
        const header = document.getElementById("sound-toggle");
        if (header) header.click();
        else setSound(!soundOn());
        sound.setAttribute("aria-pressed", String(soundOn()));
        sound.innerHTML = `<span aria-hidden="true">${soundOn() ? "🔊" : "🔈"}</span> ${soundOn() ? t("Sound on") : t("Sound off")}`;
        return;
      }
      const chip = event.target.closest("[data-gm-filter]");
      if (chip) {
        filter = chip.dataset.gmFilter;
        for (const other of container.querySelectorAll("[data-gm-filter]")) other.setAttribute("aria-pressed", String(other === chip));
        container.querySelector(".gm-menu").innerHTML = cardsHtml(loadRewards());
        container.querySelector("#gm-shown").textContent = shownText();
        return;
      }
      const buy = event.target.closest("[data-buy]");
      if (buy) {
        if (!currentGreenLight().green) return renderMenu(t("The Buddy shop opens after today's Green Light."));
        const data = loadRewards();
        const item = buyItem(data, buy.dataset.buy);
        if (item) saveRewards(data);
        return renderMenu(item ? t("You bought {name}. Your buddy is wearing it!", { name: t(item.name) }) : t("Not enough coins yet. Play a game to earn more."));
      }
      const swatch = event.target.closest("[data-buddy-color]");
      if (swatch) {
        const data = loadRewards();
        data.buddy = cleanBuddy({ ...data.buddy, color: swatch.dataset.buddyColor });
        saveRewards(data);
        container.querySelector("#bd-view").innerHTML = buddySvg(data.buddy);
        for (const other of container.querySelectorAll("[data-buddy-color]")) other.setAttribute("aria-pressed", String(other === swatch));
      }
    };
    container.onchange = (event) => {
      if (event.target.id === "gm-stop") stop = event.target.value;
      if (event.target.id === "gm-scene") scenePick = event.target.value;
      if (event.target.id === "gm-goal") {
        const data = loadRewards();
        data.goal = Number(event.target.value);
        saveRewards(data);
        container.querySelector("#gm-goal-progress").textContent = t("This week: {a} of {b} days", { a: Math.min(daysThisWeek(data.days), data.goal), b: data.goal });
      }
      if (event.target.dataset.buddySlot !== undefined) {
        const data = loadRewards();
        data.buddy = cleanBuddy({ ...data.buddy, [event.target.dataset.buddySlot]: event.target.value });
        saveRewards(data);
        container.querySelector("#bd-view").innerHTML = buddySvg(data.buddy);
      }
      if (event.target.id === "gm-calm") {
        const data = loadRewards();
        data.calm = event.target.checked;
        saveRewards(data);
      }
      if (event.target.id === "gm-mastery") {
        const data = loadRewards();
        data.masteryMode = event.target.checked;
        saveRewards(data);
      }
    };
  }

  function addFacts(item, right) {
    const data = loadTrail();
    recordFact(data, item, right);
    saveTrail(data);
  }

  function start(gameId) {
    const selected = GAMES.find((game) => game.id === gameId);
    if (!selected || (selected.grades && !selected.grades.includes(grade))) {
      renderMenu(t("Choose a game for your grade."));
      return;
    }
    stopJuice();
    const rewards = loadRewards();
    const scene = gameId === "picture" ? nextScene(rewards) : null;
    document.body.classList.add("trail-playing");
    container.onchange = null;
    try {
      stopGame = selected.run(container, {
        grade,
        stop,
        scene,
        calm: rewards.calm,
        onFact: (item, right) => {
          addFacts(item, right);
          juice?.answered(right);
        },
        onEvidence: (evidence) => {
          onEvidence(evidence);
          juice?.answered(evidence?.correct);
        },
        onAnswer: (right) => juice?.answered(right),
        finish: (result) => renderResult(result, gameId),
      });
    } catch {
      // A stop with too few distinct facts for this game: go back to the menu and say so.
      renderMenu(t("That set of facts is too small for this game. Try “Everything on my trail”."));
      return;
    }
    container.addEventListener("click", back);
    juice = mountJuice(container, { help: t(selected.blurb) });
    // Remember it even if the learner leaves before the end.
    const seen = loadRewards();
    seen.recent = [gameId, ...seen.recent.filter((id) => id !== gameId)].slice(0, 3);
    saveRewards(seen);
    focusHeading(".gm-bar b");
    container.scrollIntoView?.({ block: "start" });
  }

  // Re-rendering removes the button that was focused, so put focus on a heading in the new screen.
  function focusHeading(selector) {
    const heading = container.querySelector(selector);
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }

  function back(event) {
    if (!event.target.closest("[data-gm-menu]")) return;
    container.removeEventListener("click", back);
    renderMenu();
    focusHeading(".gm-head h2");
  }

  function renderResult({ game, stars, missed, line, scene }, played) {
    container.removeEventListener("click", back);
    stopJuice();
    stopGame?.();
    stopGame = null;
    const rewards = loadRewards();
    recordGame(rewards, game, stars, scene);
    const fresh = claimNewStickers(rewards, summarize(loadTrail(), rewards));
    saveRewards(rewards);
    if (game !== "flip" && missed.length) {
      const trail = loadTrail();
      for (const item of missed) recordMiss(trail, item, grade);
      saveTrail(trail);
    }
    const info = GAMES.find((entry) => entry.id === game);
    const coinsEarned = Math.max(0, Math.floor(stars));
    if (rewards.masteryMode && stars > 0) {
      stars = Math.max(stars, 3);
      line = `${line} · ${t("Deep Thinker Mode: Solved with persistence & strategy! 🌟")}`;
    }
    reviewItems = [...new Map(missed.map((item) => [item.question, item])).values()].slice(0, 4);
    container.innerHTML = `
      <div class="gm-result">
        <div class="bd-cheer">${buddySvg({ ...rewards.buddy, mood: moodFor(stars) })}<p class="bd-bubble" role="status">${reactionFor(stars)}</p></div>
        ${scene ? `<div class="gm-final" role="img" aria-label="${t(SCENES[scene].title)}"><svg viewBox="0 0 120 90" aria-hidden="true">${SCENES[scene].svg}</svg></div>` : ""}
        ${starRow(stars)}
        ${rewards.masteryMode ? `<div class="gm-mastery-badge" style="background:#eff6ff; color:#1e40af; border:1.5px solid #bfdbfe; border-radius:8px; padding:6px 12px; margin:8px auto; max-width:400px; font-size:0.9rem"><span>🧠</span> <strong>${t("Deep Thinker Achievement")}</strong>: ${t("Mastery earned through strategy steps, not speed!")}</div>` : ""}
        <h2>${stars === 3 ? t("Amazing!") : stars === 2 ? t("Great game!") : t("Nice work!")}</h2>
        <p class="tr-score">${esc(t(info.name))}: ${esc(line)}</p>
        ${coinsEarned ? `<p class="gm-coins" role="status"><span aria-hidden="true">🪙</span> ${t("+{n} coins for your Buddy shop", { n: coinsEarned })}</p>` : ""}
        ${languagePromptHtml({ grade, name: TRAILS[grade].focus }, { compact: true, heading: t("Tell someone how you knew") })}
        ${lastSteps ? `<p class="gm-moved">${lastSteps === 1 ? t("You moved 1 step on your adventure map.") : t("You moved {n} steps on your adventure map.", { n: lastSteps })}</p>` : ""}
        ${mapHtml(rewards.journey)}
        ${stickerToast(fresh)}
        ${reviewItems.length ? `<section class="gm-review"><h3>${t("Facts to look at again")}</h3><p>${t("Tap “Next step” to work through each one. Try to finish it before the last step.")}</p><div>${reviewItems.map((item, i) => `<article data-review="${i}">${reviewBody(item, `gm-review-${i}`, Math.max(1, peekCap(item)))}</article>`).join("")}</div></section>` : `<p class="tr-perfect">${t("No misses this game.")}</p>`}
        <div class="tr-done-actions">
          <button type="button" class="tr-go" data-again>${t("Play again")}</button>
          <button type="button" class="tr-go" data-surprise>🎲 ${t("Try a different game")}</button>
          <button type="button" class="tr-link" data-gm-menu>${t("Back to the Game Room")}</button>
        </div>
      </div>`;
    if (stars >= 2 || fresh.length) celebrate(container);
    container.onclick = (event) => {
      const next = event.target.closest("[data-step]");
      if (next) {
        const card = next.closest("[data-review]");
        const index = Number(card.dataset.review);
        card.innerHTML = reviewBody(
          reviewItems[index],
          `gm-review-${index}`,
          card.querySelectorAll("li").length + 1,
        );
        card.querySelector("[data-step]")?.focus();
      } else if (event.target.closest("[data-again]")) start(played);
      else if (event.target.closest("[data-surprise]")) surprise(played);
      else if (event.target.closest("[data-gm-menu]")) {
        renderMenu();
        focusHeading(".gm-head h2");
      }
    };
    container.querySelector("[data-again]").focus();
  }

  renderMenu();
  if (GAMES.some((game) => game.id === autostart)) start(autostart);
  return () => {
    stopJuice();
    stopGame?.();
    container.onclick = null;
    container.onchange = null;
    container.removeEventListener("click", back);
    document.body.classList.remove("trail-playing");
  };
}

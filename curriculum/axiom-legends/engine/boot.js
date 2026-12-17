import { miss, setMuted, succeed, unlockAudio } from "./audio.js";
import { missionById } from "./catalog.js";
import { ENGINES } from "./biomes.js";
import { generate, grade, roundCount } from "./math.js";
import { mountRig } from "./rig.js";
import { loadSave, missionSave, writeSave } from "./save.js";
import { createWorld } from "./world.js";

const root = document.getElementById("axiom-root");
const mission = missionById(root?.dataset.mission || "");
const save = loadSave();

if (!mission || !root) {
  root?.replaceChildren(text("p", "This mission is not on the map."));
} else {
  boot(root, mission, save);
}

function boot(host, mission, save) {
  const reduce =
    save.settings.motion === "reduce" ||
    (save.settings.motion !== "full" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const low = (navigator.deviceMemory || 8) <= 2;
  host.replaceChildren();
  const lang = save.lang === "es" ? "es" : "en";
  const bar = document.createElement("header");
  bar.className = "axiom-bar";
  const title = document.createElement("h1");
  title.textContent = mission.title[lang];
  const back = link(
    mission.lessonUrl,
    lang === "es" ? "Volver a la lección" : "Back to the lesson",
  );
  const controls = document.createElement("div");
  controls.className = "axiom-bar-actions";
  if (mission.id === "review-7") {
    controls.append(
      link(
        "/curriculum/unit-7-museum/",
        lang === "es" ? "Museo de la Unidad 7" : "Unit 7 Museum",
      ),
    );
  }
  const langBtn = action(lang === "es" ? "English" : "Español", () => {
    save.lang = save.lang === "es" ? "en" : "es";
    writeSave(save);
    location.reload();
  });
  const assistBtn = action(
    save.settings.assist
      ? lang === "es"
        ? "Ayuda: sí"
        : "Assist: on"
      : lang === "es"
        ? "Ayuda: no"
        : "Assist: off",
    () => {
      save.settings.assist = !save.settings.assist;
      writeSave(save);
      location.reload();
    },
  );
  const muteBtn = action(
    save.settings.mute
      ? lang === "es"
        ? "Sonido: no"
        : "Sound: off"
      : lang === "es"
        ? "Sonido: sí"
        : "Sound: on",
    () => {
      save.settings.mute = !save.settings.mute;
      setMuted(save.settings.mute);
      writeSave(save);
      muteBtn.textContent = save.settings.mute
        ? lang === "es"
          ? "Sonido: no"
          : "Sound: off"
        : lang === "es"
          ? "Sonido: sí"
          : "Sound: on";
    },
  );
  const speakBtn = action(
    save.settings.speak
      ? lang === "es"
        ? "Voz: sí"
        : "Voice: on"
      : lang === "es"
        ? "Voz: no"
        : "Voice: off",
    () => {
      save.settings.speak = !save.settings.speak;
      writeSave(save);
      speakBtn.textContent = save.settings.speak
        ? lang === "es"
          ? "Voz: sí"
          : "Voice: on"
        : lang === "es"
          ? "Voz: no"
          : "Voice: off";
    },
  );
  controls.append(langBtn, assistBtn, muteBtn, speakBtn);
  bar.append(title, back, controls);
  const stage = document.createElement("canvas");
  stage.className = "axiom-stage";
  stage.setAttribute("aria-hidden", "true");
  const live = document.createElement("p");
  live.className = "axiom-live";
  live.setAttribute("role", "status");
  const rigHost = document.createElement("div");
  rigHost.className = "axiom-rig-host";
  const stick = document.createElement("div");
  stick.className = "axiom-stick";
  host.append(bar, stage, live, rigHost, stick);
  setMuted(save.settings.mute);
  const world = createWorld(stage);
  const held = { x: 0, jump: false };
  const press = (x, jump, down) => {
    if (jump) held.jump = down;
    else held.x = down ? x : held.x === x ? 0 : held.x;
    world.setStick(held.x, held.jump);
  };
  stick.append(
    hold(lang === "es" ? "Izquierda" : "Left", (down) => press(-1, false, down)),
    hold(lang === "es" ? "Derecha" : "Right", (down) => press(1, false, down)),
    hold(lang === "es" ? "Saltar" : "Jump", (down) => press(0, true, down)),
  );
  world.setMission(mission, save.character, { low, reduce, assist: save.settings.assist });
  const progress = missionSave(save, mission.id);
  let round = progress.done ? 0 : progress.round;
  let hintLevel = 0;
  const total = roundCount(mission);

  const showLine = (line) => {
    live.textContent = line;
    if (save.settings.speak && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(line);
      utter.lang = lang === "es" ? "es-MX" : "en-US";
      window.speechSynthesis.speak(utter);
    }
  };

  const openRound = () => {
    const active = activeMission(mission, round);
    const problem = generate(active, mission.kind === "review" ? 0 : round, progress.salt + round);
    if (round === total - 1 && progress.finalMarked !== round) {
      progress.hintsAtFinal = progress.hints;
      progress.attemptsAtFinal = progress.attempts;
      progress.finalMarked = round;
    }
    world.setScene(problem);
    world.setPhase(save.settings.assist ? "idle" : "explore");
    rigHost.replaceChildren();
    const place = mission.place[lang];
    showLine(
      lang === "es"
        ? `Etapa ${round + 1} de ${total} en ${place}. Llega a la puerta o usa la ayuda.`
        : `Stage ${round + 1} of ${total} at ${place}. Reach the door, or turn assist on.`,
    );
    if (save.settings.assist) openRig(problem);
    else waitForDoor(problem);
  };

  const waitForDoor = (problem) => {
    const timer = window.setInterval(() => {
      if (world.nearDoor()) {
        window.clearInterval(timer);
        if (world.tookRelic()) progress.relic = true;
        openRig(problem);
      }
    }, 200);
  };

  const openRig = (problem) => {
    world.setPhase("idle");
    showLine(problem.prompt[lang]);
    mountRig(rigHost, problem, lang, {
      hint() {
        hintLevel += 1;
        progress.hints += 1;
        const hint = problemHint(problem, hintLevel, lang);
        showLine(hint);
        const note = rigHost.querySelector(".axiom-note");
        if (note) note.textContent = hint;
        persist();
      },
      submit(input, note) {
        progress.attempts += 1;
        const result = grade(problem, input);
        if (!result.ok) {
          miss();
          if (result.tag && result.tag !== "retry" && !progress.tags.includes(result.tag))
            progress.tags.push(result.tag);
          world.setPhase("fail", false);
          const hint =
            result.hint?.[lang] ||
            (lang === "es"
              ? "Revisa la relación y prueba otra vez."
              : "Check the relationship and try again.");
          note.textContent = hint;
          showLine(hint);
          persist();
          window.setTimeout(() => world.setPhase("idle"), reduce ? 400 : 900);
          return;
        }
        succeed();
        if (round === total - 1) {
          progress.transferClear =
            progress.hints === progress.hintsAtFinal &&
            progress.attempts === progress.attemptsAtFinal + 1;
        }
        note.textContent = lang === "es" ? "Funcionó." : "That worked.";
        world.setPhase("payoff", true);
        window.setTimeout(
          () => {
            round += 1;
            progress.round = round;
            if (round >= total) finish();
            else {
              hintLevel = 0;
              persist();
              openRound();
            }
          },
          reduce ? 700 : 1600,
        );
      },
    });
  };

  const finish = () => {
    progress.done = true;
    progress.round = total;
    persist();
    world.setPhase("idle");
    rigHost.replaceChildren();
    const report = document.createElement("section");
    report.className = "axiom-report";
    const heading = document.createElement("h2");
    heading.textContent = lang === "es" ? "Informe de la misión" : "Mission report";
    const body = document.createElement("p");
    body.textContent =
      lang === "es"
        ? `Terminaste ${mission.title.es}. Pistas: ${progress.hints}. Intentos: ${progress.attempts}. ${progress.transferClear ? "La última etapa salió sin pistas." : "La última etapa usó una pista o más de un intento."} Este informe no es una calificación.`
        : `You finished ${mission.title.en}. Hints: ${progress.hints}. Attempts: ${progress.attempts}. ${progress.transferClear ? "The last stage was solved with no hints." : "The last stage used a hint or more than one try."} This report is not a grade.`;
    const tags = document.createElement("p");
    tags.textContent = progress.tags.length
      ? (lang === "es" ? "Ideas para revisar: " : "Ideas to revisit: ") + progress.tags.join(", ")
      : lang === "es"
        ? "No se marcó un error común."
        : "No common miss was marked.";
    const again = action(lang === "es" ? "Jugar de nuevo" : "Play again", () => {
      save.missions[mission.id] = {
        round: 0,
        salt: progress.salt + 1,
        hints: 0,
        attempts: 0,
        transferClear: false,
        done: false,
        relic: progress.relic,
        tags: [],
      };
      writeSave(save);
      location.reload();
    });
    report.append(heading, body, tags, again);
    rigHost.append(report);
    showLine(body.textContent);
  };

  function persist() {
    save.missions[mission.id] = progress;
    writeSave(save);
  }

  host.addEventListener("pointerdown", () => unlockAudio(), { once: true });
  showLine(
    lang === "es"
      ? `${mission.title.es}. ${ENGINES[mission.engine].es}. ${mission.place.es}.`
      : `${mission.title.en}. ${ENGINES[mission.engine].en}. ${mission.place.en}.`,
  );
  openRound();
}

function activeMission(mission, round) {
  if (mission.kind !== "review") return mission;
  if (round >= mission.stages.length) return { ...mission, kind: "finale" };
  const stage = missionById(mission.stages[round]);
  return { ...stage, place: mission.place };
}

function problemHint(problem, level, lang) {
  if (level === 1) {
    return lang === "es"
      ? "Nombra los números que importan y la operación que los une."
      : "Name the numbers that matter and the operation that connects them.";
  }
  return lang === "es"
    ? "Prueba con números más pequeños de la misma relación y luego vuelve a estos."
    : "Try smaller numbers with the same relationship, then come back to these.";
}

function text(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function link(href, label) {
  const node = document.createElement("a");
  node.href = href;
  node.textContent = label;
  return node;
}

function action(label, onClick) {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = label;
  node.addEventListener("click", onClick);
  return node;
}

function hold(label, onDown) {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = label;
  node.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    onDown(true);
  });
  node.addEventListener("pointerup", () => onDown(false));
  node.addEventListener("pointerleave", () => onDown(false));
  return node;
}

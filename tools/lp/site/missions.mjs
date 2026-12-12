// Language Missions: /practice/<cluster>/missions/<slug>/ and the "Your next step" panel on the cluster page.
// The page is readable without JavaScript (situation, message, notice, words); lp/assets/mission.js turns it into the
// step-by-step mission. Contracts: docs/language-page/language-missions.md.
import { gardenMap } from "../../../lp/assets/mission-map.js";
import { onPageDisclaimer } from "./practice.mjs";
import { CLUSTERS, hashFile, html, raw } from "./util.mjs";

export const missionPath = (m) => `/practice/${m.cluster}/missions/${m.slug}/`;
const clusterOf = (m) => CLUSTERS.find((c) => c.slug === m.cluster);

/** The mission's row in the sets index, so playlists, My practice and resume read it like any set (pos:/done: keys). */
export const missionIndexEntry = (m) => ({
  id: m.id,
  t: m.title.en,
  u: missionPath(m),
  c: m.cluster,
  cl: clusterOf(m).label,
  d: "mission",
  dl: "Language mission",
  m: m.minutes,
  mc: false,
  n: m.steps.length,
});

const versioned = (f) =>
  `/lp/assets/${f}?v=${hashFile(new URL(`../../../lp/assets/${f}`, import.meta.url))}`;
export const missionAssets = () => ({
  script: versioned("mission.js"),
  style: versioned("mission.css"),
  entry: versioned("next-step.js"),
});

export const missionHero = (m) => ({
  eyebrow: `${clusterOf(m).label} · Language mission · about ${m.minutes} minutes`,
  title: [{ t: m.title.en }],
  size: "md",
  mini: true,
  noPrint: true,
});

export function missionPage(m) {
  const connected =
    m.id === "grades-6-8-mission-community-garden"
      ? html`data-connect-progress="${versioned("connect-progress.js")}" data-connect-voice="${versioned("connect-voice.js")}"`
      : "";
  const mates = Object.values(m.teammates);
  return html`<div class="wrap mission-wrap" data-mission="${m.id}">
<div class="mission-app" data-mission-app ${raw(connected)} hidden></div>
<article class="mission-static" data-mission-static lang="en">
  <p class="mission-sit">${m.situation.en}</p>
  <p class="mission-goal"><strong>${m.goal.en}</strong></p>
  <figure class="mission-map">${raw(gardenMap({}, { id: "map-static" }))}</figure>
  <h2>Two teammates need an answer</h2>
  <ul class="mission-mates">${mates.map((t) => html`<li><strong>${t.name}:</strong> "${t.need}"</li>`)}</ul>
  <h2>${m.voicemail.title}</h2>
  <p>${m.voicemail.setting.en}</p>
  <ol class="mission-transcript">${m.voicemail.lines.map((l) => html`<li>${l}</li>`)}</ol>
  <h2>${m.notice.title}</h2>
  <ul class="mission-notice">${m.notice.lines.map((l) => html`<li>${l.text}</li>`)}</ul>
  <h2>Words to know</h2>
  <dl class="mission-words">${m.vocabulary.map((w) => html`<div><dt>${w.term}</dt><dd>${w.def}</dd></div>`)}</dl>
  <p class="note" data-mission-noscript>${m.ui.noscript.en}</p>
</article>
${onPageDisclaimer()}
</div>`;
}

/** Client copy of the content: everything the runtime needs, nothing the build adds. */
export function missionClientData(m, cluster) {
  const { file, $comment, ...rest } = m;
  return {
    ...rest,
    path: missionPath(m),
    links: {
      explore: `/practice/${m.cluster}/`,
      lesson:
        "/access-practice-lab/learning-path?for=student&grades=6-8&unit=belong&week=4&support=guided",
      playlist: "/practice/playlist/",
    },
    clusterLabel: cluster.label,
  };
}

/** The cluster page's "Your next step": a recommended mission plus Explore, readable without script. lp/assets/next-step.js
 *  promotes an assigned playlist item or unfinished work to the main action when this device has one. */
export function nextStepPanel(missions, c) {
  const m = missions.find((x) => x.cluster === c.slug);
  if (!m) return "";
  return html`<section class="section next-step" aria-labelledby="next-step-h" data-next-step="${c.slug}">
<h2 id="next-step-h" data-ns-title>Your next step</h2>
<div class="next-step-card" data-ns-card>
  <p class="next-step-kicker" data-ns-kicker>Recommended mission · about ${m.minutes} minutes</p>
  <h3 class="next-step-name" data-ns-name>${m.title.en}</h3>
  <p data-ns-text>${m.card.en}</p>
  <p class="next-step-skill" data-ns-skill><strong>Skill:</strong> ${m.skill.en}</p>
  <p class="btn-row"><a class="btn" href="${missionPath(m)}" data-ns-primary>Start the mission</a><a class="btn secondary" href="#skills" data-ns-explore>Explore activities</a></p>
</div>
</section>`;
}

/** What next-step.js needs: the mission's two-language card and the panel's own words. */
export function nextStepData(missions, c) {
  const m = missions.find((x) => x.cluster === c.slug);
  if (!m) return null;
  return {
    mission: {
      id: m.id,
      href: missionPath(m),
      minutes: m.minutes,
      title: m.title,
      card: m.card,
      skill: m.skill,
      steps: m.steps.length,
    },
    ui: {
      title: { en: "Your next step", es: "Tu próximo paso" },
      kicker: {
        en: "Recommended mission · about {n} minutes",
        es: "Misión recomendada · unos {n} minutos",
      },
      skill: { en: "Skill:", es: "Habilidad:" },
      start: { en: "Start the mission", es: "Empezar la misión" },
      explore: { en: "Explore activities", es: "Explorar actividades" },
      assigned: { en: "Assigned by your teacher", es: "Asignado por tu maestro o maestra" },
      assignedText: {
        en: "Your playlist has {left} of {total} left. Pick up with the next one.",
        es: "A tu lista le quedan {left} de {total}. Sigue con la próxima.",
      },
      openAssigned: { en: "Continue: {t}", es: "Continuar: {t}" },
      resume: { en: "Pick up where you left off", es: "Sigue donde te quedaste" },
      resumeText: {
        en: "You started this on this device and have not finished it.",
        es: "Empezaste esto en este dispositivo y todavía no lo terminas.",
      },
      resumeStep: { en: "Step {n} of {total}", es: "Paso {n} de {total}" },
      resumeQuestion: { en: "Question {n} of {total}", es: "Pregunta {n} de {total}" },
      resumeGo: { en: "Continue: {t}", es: "Continuar: {t}" },
      orMission: { en: "Or try the mission: {t}", es: "O prueba la misión: {t}" },
      esDraft: {
        en: "",
        es: "Texto en español hecho con ayuda de una máquina; todavía no lo revisa una persona.",
      },
    },
  };
}

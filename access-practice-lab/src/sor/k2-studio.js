// Dedicated K–2 Science of Reading Studio Pages:
//   - /access-practice-lab/science-of-reading/k-2  (K–2 Foundational Phonics Hub)
//   - /access-practice-lab/science-of-reading/k    (Kindergarten Phonics Wonder Studio)
//   - /access-practice-lab/science-of-reading/1    (Grade 1 Decoding, Magic-E & Word Chains Studio)
//   - /access-practice-lab/science-of-reading/2    (Grade 2 Vowel Teams, Bossy-R & Syllable Bridge Studio)

import { canSpeak, speak, stop as stopSpeech } from "../speech.js";
import { BASE, esc, icon as rawIcon, raw, safeJson, storage } from "../util.js";
import {
  G1_MAGIC_E_PAIRS,
  G1_PATTERN_DECK,
  G1_WORD_CHAINS,
  G2_ED_SORTER,
  G2_SYLLABLE_BRIDGES,
  G2_VOWEL_PATTERNS,
  K2_GRADES,
  K2_READY_LESSONS,
  K2_STORAGE_KEY,
  K_BLENDING_WORDS,
  K_EAR_GYM,
  K_LETTER_CARDS,
} from "./k2-data.js";
import { mountPhonics3D, renderPhonics3DHTML, unmountPhonics3D } from "./phonics-3d.js";
import { loadReadingState, stateFor } from "./player.js";
import { READING_LESSONS } from "./sequence.js";
import { mountBlendingTrainRive, mountPhonicsMouthRive } from "./sor-rive.js";

const icon = (name) => {
  const marked = rawIcon(name);
  return marked[Object.getOwnPropertySymbols(marked)[0]];
};

export const K2_ROUTE_IDS = new Set(["k-2", "k", "1", "2"]);

const DEFAULT_PROGRESS = {
  soundsExplored: [],
  blendedWords: [],
  magicEDiscovered: [],
  chainsCompleted: [],
  edSorted: [],
  storiesRead: [],
};

export function loadK2Progress() {
  const parsed = safeJson(storage.get(K2_STORAGE_KEY), null);
  if (!parsed || typeof parsed !== "object") return { ...DEFAULT_PROGRESS };
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 60) : []);
  return {
    soundsExplored: arr(parsed.soundsExplored),
    blendedWords: arr(parsed.blendedWords),
    magicEDiscovered: arr(parsed.magicEDiscovered),
    chainsCompleted: arr(parsed.chainsCompleted),
    edSorted: arr(parsed.edSorted),
    storiesRead: arr(parsed.storiesRead),
  };
}

function recordK2Milestone(bucket, itemId) {
  const cur = loadK2Progress();
  if (!cur[bucket] || cur[bucket].includes(itemId)) return cur;
  const next = { ...cur, [bucket]: [...cur[bucket], itemId] };
  storage.set(K2_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearK2Progress() {
  storage.remove(K2_STORAGE_KEY);
}

// Interactive session state across K, 1, 2, and K–2 Hub
const ui = {
  boardMode: false,
  // Kindergarten state
  kLetterIdx: 0,
  kAlphaOrder: false,
  kEarIdx: 0,
  kEarChoice: null,
  kBlendIdx: 0,
  kBlendSlider: 0,
  // Grade 1 state
  g1MagicIdx: 0,
  g1MagicOn: false,
  g1ChainId: "chain-cvc",
  g1ChainStep: 0,
  g1ChainFeedback: "",
  g1ChainDone: false,
  g1PatternGroup: 0,
  // Grade 2 state
  g2PatternIdx: 0,
  g2EdBuckets: {},
  g2EdFeedback: "",
  g2BridgeIdx: 0,
  g2BridgeChoice: "",
  g2BridgeFeedback: "",
  // Shared decodable reader quiz per grade
  storyChoice: { k: null, 1: null, 2: null },
  // K-2 Hub teacher matcher
  hubNeed: "blending",
};

const TEACHER_MATCHER = {
  sounds: {
    label: "Hearing & isolating speech sounds",
    summary: "Start with oral phonemic awareness + mouth-cue cards before heavy print demands.",
    href: "/science-of-reading/k",
    cta: "Open Kindergarten Ear Gym & Living Letters",
    pathHref: "/science-of-reading/lesson/cvc-short-a?grades=K",
    pathCta: "Preview Lesson 1: Short-a Sound Boxes",
  },
  blending: {
    label: "Blending 3 sounds into CVC words",
    summary: "Hold continuous onset sounds (/s/, /m/, /f/, /r/) and slide smoothly through the vowel.",
    href: "/science-of-reading/k",
    cta: "Open Continuous Blending Slide & 3D CVC Cubes",
    pathHref: "/science-of-reading/path?grades=1#level-1",
    pathCta: "Start Phonics Path Level 1 (Closed Syllables)",
  },
  silentE: {
    label: "Digraphs, blends & Magic Silent-e",
    summary: "Contrast short closed CVC words with VCe long-vowel words and 1-phoneme swap chains.",
    href: "/science-of-reading/1",
    cta: "Open Grade 1 Magic-E Transformer & Word Chains",
    pathHref: "/science-of-reading/lesson/digraph-sh?grades=1",
    pathCta: "Open Digraph sh Lesson",
  },
  multisyllable: {
    label: "Vowel teams, -ed endings & 2-syllable words",
    summary: "Spot vowel teams first, test -ed voicing (/t/, /d/, /ɪd/), and bridge CLOVER syllable parts.",
    href: "/science-of-reading/2",
    cta: "Open Grade 2 Vowel Teams & Syllable Bridge",
    pathHref: "/science-of-reading/path?grades=2-3#level-2",
    pathCta: "Open Phonics Path Level 2",
  },
};

function renderMouthFallbackSvg(shape, voiced) {
  const wide = shape === "open_wide";
  const round = shape === "round" || shape === "pursed";
  const closed = shape === "closed_lips";
  return `
    <svg viewBox="0 0 180 120" class="sor-k2-mouth-svg" role="img" aria-label="Articulation diagram: ${esc(shape)} mouth posture, ${voiced ? "voiced throat buzz on" : "quiet unvoiced airflow"}">
      <rect x="4" y="4" width="172" height="112" rx="16" fill="#e3f1ee" stroke="#17324d" stroke-width="2.5"/>
      <circle cx="84" cy="54" r="38" fill="#f1c5a0" stroke="#17324d" stroke-width="2.5"/>
      <circle cx="72" cy="42" r="3.5" fill="#17324d"/>
      <circle cx="96" cy="42" r="3.5" fill="#17324d"/>
      ${closed
        ? `<line x1="68" y1="62" x2="100" y2="62" stroke="#c2452d" stroke-width="5" stroke-linecap="round"/>`
        : round
          ? `<circle cx="84" cy="62" r="${shape === "pursed" ? 8 : 12}" fill="#4a1e1b" stroke="#c2452d" stroke-width="4"/>`
          : `<ellipse cx="84" cy="62" rx="${shape === "smile" ? 19 : 15}" ry="${wide ? 13 : 8}" fill="#4a1e1b" stroke="#c2452d" stroke-width="4"/>`
      }
      <rect x="68" y="92" width="32" height="16" rx="8" fill="${voiced ? "#f2c15b" : "#ffffff"}" stroke="#17324d" stroke-width="2"/>
      <text x="138" y="54" font-size="10" font-weight="800" fill="#17324d" text-anchor="middle">${voiced ? "BUZZ ON" : "QUIET AIR"}</text>
    </svg>
  `;
}

function renderTopGradeRibbon(activeId, bandQuery) {
  const items = [
    { id: "k-2", label: "K–2 Hub", href: `${BASE}/science-of-reading/k-2?grades=${bandQuery}` },
    { id: "k", label: "Kindergarten", href: `${BASE}/science-of-reading/k?grades=K` },
    { id: "1", label: "Grade 1", href: `${BASE}/science-of-reading/1?grades=1` },
    { id: "2", label: "Grade 2", href: `${BASE}/science-of-reading/2?grades=2-3` },
    { id: "3-5", label: "Grades 3–5", href: `${BASE}/science-of-reading?grades=3-5` },
    { id: "6-8", label: "Grades 6–8", href: `${BASE}/science-of-reading?grades=6-8` },
  ];
  return `
    <div class="sor-k2-topbar">
      <nav class="sor-grade-ribbon" aria-label="Science of Reading grade studios">
        ${items.map((it) => `
          <a href="${it.href}" class="sor-ribbon-pill ${it.id === activeId ? "active" : ""}" ${it.id === activeId ? 'aria-current="page"' : ""}>
            ${esc(it.label)}
          </a>
        `).join("")}
      </nav>
      <div class="sor-k2-top-tools">
        <button type="button" class="sor-board-toggle ${ui.boardMode ? "is-on" : ""}" data-k2-board-toggle aria-pressed="${ui.boardMode}">
          ${icon("sparkle")} ${ui.boardMode ? "Carpet / Smartboard Size: ON" : "Carpet / Smartboard Mode"}
        </button>
        <a class="sor-path-pill" href="${BASE}/science-of-reading/path?grades=${bandQuery}">
          ${icon("reading")} Phonics Path Lessons
        </a>
      </div>
    </div>
  `;
}

function renderDecodableAndLesson(gradeKey, progress) {
  const plan = K2_READY_LESSONS[gradeKey];
  if (!plan) return "";
  const chosen = ui.storyChoice[gradeKey];
  const isRight = chosen === plan.decodable.answer;
  const storyDone = progress.storiesRead.includes(gradeKey);

  return `
    <section class="sor-k2-story-card" aria-labelledby="k2-story-title-${gradeKey}">
      <div class="sor-k2-story-head">
        <div>
          <span class="sor-kicker">${icon("reading")} CONNECTED DECODABLE READER · TAP ANY WORD TO HEAR IT</span>
          <h3 id="k2-story-title-${gradeKey}">${esc(plan.decodable.title)} ${storyDone ? `<span class="sor-done-pill">Read &amp; Answered</span>` : ""}</h3>
          <p class="sor-heart-preview">
            <strong>Heart Words to preview:</strong>
            ${plan.decodable.heartWords.map((hw) => `
              <button type="button" class="sor-heart-chip" data-k2-say="${esc(hw)}" aria-label="Hear heart word ${esc(hw)}">♥ ${esc(hw)} ${icon("volume")}</button>
            `).join("")}
          </p>
        </div>
        <button type="button" class="sor-primary-button" data-k2-say="${esc(plan.decodable.sentences.join(" "))}">
          ${icon("volume")} Read Story Aloud
        </button>
      </div>

      <div class="sor-k2-story-lines" lang="en">
        ${plan.decodable.sentences.map((line, sIdx) => `
          <div class="sor-k2-sentence-row">
            <button type="button" class="sor-mini-speak" data-k2-say="${esc(line)}" aria-label="Hear sentence ${sIdx + 1}">${icon("volume")}</button>
            <p class="sor-k2-tappable-line">
              ${line.split(/\s+/).map((tok) => {
                const clean = tok.replace(/[^a-zA-Z'-]/g, "");
                return `<button type="button" class="sor-word-tap" data-k2-say="${esc(clean || tok)}">${esc(tok)}</button>`;
              }).join(" ")}
            </p>
          </div>
        `).join("")}
      </div>

      <div class="sor-k2-story-check">
        <h4>Quick Meaning Check: ${esc(plan.decodable.question)}</h4>
        <div class="sor-k2-choice-row" role="group" aria-label="${esc(plan.decodable.question)}">
          ${plan.decodable.choices.map((c, idx) => `
            <button type="button" class="sor-k2-choice ${chosen === idx ? (isRight ? "is-correct" : "is-wrong") : ""}" data-k2-story-ans="${gradeKey}:${idx}" aria-pressed="${chosen === idx}">
              ${esc(c)}
            </button>
          `).join("")}
        </div>
        ${chosen !== null ? `
          <div class="sor-answer-feedback ${isRight ? "positive" : "coaching"}" role="status">
            <strong>${isRight ? "Meaning unlocked!" : "Reread the story clue:"}</strong>
            ${isRight ? esc(plan.decodable.feedback) : "Tap a sentence speaker above and point to the words that tell what happened."}
          </div>
        ` : ""}
      </div>
    </section>

    <details class="sor-k2-teacher-drawer" ${ui.boardMode ? "" : "open"}>
      <summary>
        <span>${icon("bulb")} <strong>${esc(plan.kicker)}:</strong> ${esc(plan.title)}</span>
        <small>${esc(plan.focus)}</small>
      </summary>
      <div class="sor-lesson-grid" style="margin-top:1.25rem">
        ${plan.steps.map((st) => `
          <article class="sor-lesson-step">
            <span class="sor-step-number">${st.n}</span>
            <div>
              <h3>${esc(st.title)}</h3>
              <p>${esc(st.body)}</p>
              <div class="sor-teacher-move"><strong>Teacher prompt:</strong> “${esc(st.say)}”</div>
            </div>
          </article>
        `).join("")}
      </div>
    </details>
  `;
}

// ============================================================================
// KINDERGARTEN PAGE (/science-of-reading/k)
// ============================================================================
function renderKindergartenHTML(progress) {
  const cards = ui.kAlphaOrder
    ? [...K_LETTER_CARDS].sort((a, b) => a.g.localeCompare(b.g))
    : K_LETTER_CARDS;
  const activeCard = cards[ui.kLetterIdx % cards.length] || K_LETTER_CARDS[0];
  const ear = K_EAR_GYM[ui.kEarIdx % K_EAR_GYM.length];
  const earRight = ui.kEarChoice === ear.answer;
  const blendWord = K_BLENDING_WORDS[ui.kBlendIdx % K_BLENDING_WORDS.length];
  const isFullyBlended = ui.kBlendSlider >= 85;

  return `
    <div class="sor-k2-hero is-grade-k">
      <div class="sor-k2-hero-main">
        <span class="sor-kicker">${icon("sparkle")} KINDERGARTEN · AUDIO-FIRST PHONICS WONDER STUDIO</span>
        <h1>Kindergarten Phonics Wonder Studio</h1>
        <p class="sor-lead">
          Play with speech sounds, see how your mouth shapes every letter-sound, slide continuous sounds together into real words, and spin 3D CVC blocks! Tap any speaker to hear friendly guidance.
        </p>
        <div class="sor-k2-badges">
          <span><strong>${progress.soundsExplored.length}</strong> / 26 letter-sounds explored</span>
          <span><strong>${progress.blendedWords.length}</strong> / ${K_BLENDING_WORDS.length} slide words blended</span>
          <span>No timers · Grown-up &amp; kid friendly</span>
        </div>
      </div>
      <div class="sor-k2-hero-actions">
        <button type="button" class="sor-primary-button" data-k2-say="Welcome to Kindergarten Phonics Wonder Studio! Tap a letter card, stretch a word on the slide, or spin the 3D blocks!">
          ${icon("volume")} Hear Welcome
        </button>
        <a class="sor-secondary-button" href="${BASE}/early?grades=K">My Kindergarten Home</a>
      </div>
    </div>

    <!-- 1. Living 26 Letter-Sound Wall + Rive Mouth Articulation Coach -->
    <section class="sor-k2-bench" aria-labelledby="k-letters-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 1 · SPEECH-TO-PRINT ALPHABET</span>
          <h2 id="k-letters-title">26 Living Letter-Sound Cards &amp; Mouth Coach</h2>
          <p>Tap any letter to hear its <strong>speech sound</strong> (not just its letter name!), watch how your mouth and throat make it, and connect it to a picture word.</p>
        </div>
        <div class="sor-forge3d-pillgroup" role="group" aria-label="Letter order">
          <button type="button" class="sor-pill-btn ${!ui.kAlphaOrder ? "active" : ""}" data-k-order="teach" aria-pressed="${!ui.kAlphaOrder}">High-Utility Order (m, s, a, t…)</button>
          <button type="button" class="sor-pill-btn ${ui.kAlphaOrder ? "active" : ""}" data-k-order="az" aria-pressed="${ui.kAlphaOrder}">A to Z Order</button>
        </div>
      </div>

      <div class="sor-k2-letter-grid" role="group" aria-label="Choose a letter-sound card">
        ${cards.map((c, idx) => `
          <button type="button" class="sor-k2-letter-tile is-${c.kind} ${idx === ui.kLetterIdx ? "active" : ""}" data-k-letter="${idx}" aria-pressed="${idx === ui.kLetterIdx}">
            <span class="sor-tile-pic" aria-hidden="true">${c.pic}</span>
            <strong>${esc(c.g)}</strong>
            <small>${esc(c.sound)}</small>
          </button>
        `).join("")}
      </div>

      <div class="sor-k2-letter-spotlight" data-k-mouth-card data-shape="${esc(activeCard.shape)}" data-airflow="${esc(activeCard.airflow)}" data-voiced="${activeCard.voiced}">
        <div class="sor-rive-mouth-host" data-sor-mouth-stage>
          <div class="sor-rive-mouth-fallback" data-sor-rive-fallback>
            ${renderMouthFallbackSvg(activeCard.shape, activeCard.voiced)}
          </div>
        </div>
        <div class="sor-k2-letter-detail">
          <div class="sor-k2-big-pair is-${activeCard.kind}">
            <span class="sor-andika-big">${esc(activeCard.upper)}</span>
            <span class="sor-big-pic" aria-hidden="true">${activeCard.pic}</span>
          </div>
          <h3>Sound: <strong>${esc(activeCard.sound)}</strong> as in <strong>${esc(activeCard.key)}</strong></h3>
          <div class="sor-k2-cue-chips">
            <span><strong>Voice check:</strong> ${activeCard.voiced ? "Throat buzzes ON 🐝" : "Quiet breath (no throat buzz) 🌬️"}</span>
            <span><strong>Hold or pop:</strong> ${activeCard.continuous ? "Continuous stretchy sound 〰️" : "Quick clipped pop sound 💥"}</span>
          </div>
          <p class="sor-k2-es-tip">${icon("bulb")} <strong>Language bridge:</strong> ${esc(activeCard.esNote)}</p>
          <div class="sor-k2-btn-row">
            <button type="button" class="sor-primary-button" data-k2-say-mouth="${esc(activeCard.say)}">${icon("volume")} Hear Sound &amp; Key Word</button>
            <button type="button" class="sor-secondary-button" data-k2-say-mouth="${esc(activeCard.key)}">${icon("volume")} Say "${esc(activeCard.key)}"</button>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Continuous Blending Slide + Rive Blending Train -->
    <section class="sor-k2-bench" aria-labelledby="k-slide-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 2 · CONTINUOUS BLENDING</span>
          <h2 id="k-slide-title">Stretch &amp; Slide Sound Coaster</h2>
          <p>Drag the golden slider (or tap <strong>Slide &amp; Blend!</strong>) to watch the sound carriages glide together smoothly with zero gaps.</p>
        </div>
        <div class="sor-k2-word-tabs" role="group" aria-label="Choose a CVC word to blend">
          ${K_BLENDING_WORDS.map((bw, idx) => `
            <button type="button" class="sor-pill-btn ${idx === ui.kBlendIdx ? "active" : ""}" data-k-blend-pick="${idx}" aria-pressed="${idx === ui.kBlendIdx}">
              ${bw.pic} ${esc(bw.word)}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sor-k2-blend-workbench" data-k-blend-bench data-blend-val="${ui.kBlendSlider}">
        <div class="sor-rive-train-host" data-sor-blend-stage>
          <div class="sor-rive-train-fallback" data-sor-rive-fallback>
            <div class="sor-k2-elkonin-row ${isFullyBlended ? "is-joined" : ""}">
              ${blendWord.units.map((u, i) => `
                <button type="button" class="sor-k2-box ${i === 1 ? "is-vowel" : "is-cons"}" data-k2-say="${esc(u)}" aria-label="Sound ${i + 1}: ${esc(blendWord.sounds[i])}">
                  <strong>${esc(u)}</strong>
                  <small>${esc(blendWord.sounds[i])}</small>
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="sor-k2-slider-zone">
          <label for="kContinuousSlider">
            <span>Slide your finger from separated sounds to a whole word:</span>
            <strong id="kBlendReadout">${isFullyBlended ? `${blendWord.pic} ${blendWord.word}! (${blendWord.meaning})` : ui.kBlendSlider > 35 ? `${blendWord.stretch}…` : blendWord.sounds.join("   ·   ")}</strong>
          </label>
          <input type="range" id="kContinuousSlider" class="sor-k2-range" min="0" max="100" value="${ui.kBlendSlider}" aria-label="Continuous blending slider for ${esc(blendWord.word)}"/>
          <div class="sor-k2-btn-row">
            <button type="button" class="sor-secondary-button" data-k-blend-step="0">1. Separate Sounds (${blendWord.sounds.join(" ")})</button>
            <button type="button" class="sor-primary-button" data-k-blend-step="100">${icon("sparkle")} 2. Slide &amp; Blend "${esc(blendWord.word)}"!</button>
          </div>
          <p class="sor-forge3d-es">Spanish meaning: <span lang="es"><strong>${esc(blendWord.es)}</strong></span> — ${esc(blendWord.meaning)}.</p>
        </div>
      </div>
    </section>

    <!-- 3. Phonemic Awareness Ear Gym -->
    <section class="sor-k2-bench" aria-labelledby="k-ear-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 3 · PHONEMIC AWARENESS EAR GYM</span>
          <h2 id="k-ear-title">Listen, Stretch &amp; Catch the Sound</h2>
        </div>
        <span class="sor-pill-badge">${esc(ear.skill)} · ${ui.kEarIdx + 1} of ${K_EAR_GYM.length}</span>
      </div>
      <div class="sor-k2-ear-card">
        <div class="sor-k2-ear-pic" aria-hidden="true">${ear.pic}</div>
        <div class="sor-k2-ear-body">
          <p class="sor-k2-ear-prompt">${esc(ear.prompt)}</p>
          <button type="button" class="sor-secondary-button" data-k2-say="${esc(ear.sayWord)}">${icon("volume")} Hear "${esc(ear.sayWord)}"</button>
          <div class="sor-k2-choice-row" role="group" aria-label="Choose the sound answer">
            ${ear.choices.map((ch, idx) => `
              <button type="button" class="sor-k2-choice ${ui.kEarChoice === idx ? (earRight ? "is-correct" : "is-wrong") : ""}" data-k-ear-choice="${idx}" aria-pressed="${ui.kEarChoice === idx}">
                ${esc(ch)}
              </button>
            `).join("")}
          </div>
          ${ui.kEarChoice !== null ? `
            <div class="sor-answer-feedback ${earRight ? "positive" : "coaching"}" role="status">
              <strong>${earRight ? "Great ear work!" : "Listen one more time:"}</strong>
              ${earRight ? esc(ear.coach) : `Tap Hear "${esc(ear.sayWord)}" and feel what your mouth does first.`}
              ${earRight ? `<button type="button" class="sor-primary-button" data-k-ear-next>Next Ear Game ${icon("arrow-right")}</button>` : ""}
            </div>
          ` : ""}
        </div>
      </div>
    </section>

    <!-- 4. Embedded 3D CVC Cube Forge -->
    ${renderPhonics3DHTML("forge-k", "k", { lockGrade: true })}

    <!-- 5. Connected Decodable Story + 15-Min Teacher Lesson -->
    ${renderDecodableAndLesson("k", progress)}
  `;
}

// ============================================================================
// GRADE 1 PAGE (/science-of-reading/1)
// ============================================================================
function renderGrade1HTML(progress) {
  const magic = G1_MAGIC_E_PAIRS[ui.g1MagicIdx % G1_MAGIC_E_PAIRS.length];
  const activeWord = ui.g1MagicOn ? magic.longWord : magic.shortWord;
  const activeUnits = ui.g1MagicOn ? magic.longUnits : magic.shortUnits;
  const activeSounds = ui.g1MagicOn ? magic.longSounds : magic.shortSounds;
  const activePic = ui.g1MagicOn ? magic.longPic : magic.shortPic;
  const activeMeaning = ui.g1MagicOn ? magic.shortMeaning && (ui.g1MagicOn ? magic.longMeaning : magic.shortMeaning) : magic.shortMeaning;

  const chain = G1_WORD_CHAINS.find((c) => c.id === ui.g1ChainId) || G1_WORD_CHAINS[0];
  const stepIdx = Math.min(ui.g1ChainStep, chain.steps.length - 1);
  const currentStep = chain.steps[stepIdx];
  const prevWord = ui.g1ChainStep === 0 ? chain.startWord : chain.steps[ui.g1ChainStep - 1].target;
  const prevUnits = ui.g1ChainStep === 0 ? chain.startUnits : chain.steps[ui.g1ChainStep - 1].units;
  const prevPic = ui.g1ChainStep === 0 ? chain.startPic : chain.steps[ui.g1ChainStep - 1].pic;
  const deckGroup = G1_PATTERN_DECK[ui.g1PatternGroup % G1_PATTERN_DECK.length];

  return `
    <div class="sor-k2-hero is-grade-1">
      <div class="sor-k2-hero-main">
        <span class="sor-kicker">${icon("sparkle")} GRADE 1 · DECODING, MAGIC SILENT-E &amp; WORD CHAINS STUDIO</span>
        <h1>Grade 1 Decoding &amp; Magic-E Studio</h1>
        <p class="sor-lead">
          Discover how digraphs team up for one sound, transform short vowels into long vowels with the glowing Magic Silent-e Arch, climb 1-sound-swap Word Chains, and build words in 3D!
        </p>
        <div class="sor-k2-badges">
          <span><strong>${progress.magicEDiscovered.length}</strong> / ${G1_MAGIC_E_PAIRS.length} Magic-e pairs transformed</span>
          <span><strong>${progress.chainsCompleted.length}</strong> / ${G1_WORD_CHAINS.length} word ladders climbed</span>
          <span>Aligned with Phonics Path Level 1</span>
        </div>
      </div>
      <div class="sor-k2-hero-actions">
        <a class="sor-primary-button" href="${BASE}/science-of-reading/path?grades=1#level-1">
          Open Grade 1 Phonics Path ${icon("arrow-right")}
        </a>
        <a class="sor-secondary-button" href="${BASE}/early?grades=1">My Grade 1 Home</a>
      </div>
    </div>

    <!-- 1. Magic Silent-E Transformer + Live Rive Golden Arch -->
    <section class="sor-k2-bench" aria-labelledby="g1-magice-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 1 · VOWEL-CONSONANT-E TRANSFORMER</span>
          <h2 id="g1-magice-title">Magic Silent-e Arch Lab</h2>
          <p>Tap <strong>Add Magic Silent-e!</strong> to watch final <strong>e</strong> reach back across the consonant and wake up the long vowel sound.</p>
        </div>
        <div class="sor-k2-word-tabs" role="group" aria-label="Choose a Magic-e word pair">
          ${G1_MAGIC_E_PAIRS.map((pair, idx) => `
            <button type="button" class="sor-pill-btn ${idx === ui.g1MagicIdx ? "active" : ""}" data-g1-magic-pick="${idx}" aria-pressed="${idx === ui.g1MagicIdx}">
              ${esc(pair.shortWord)} → ${esc(pair.longWord)}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sor-k2-magice-stage" data-g1-magic-bench data-magic-on="${ui.g1MagicOn}">
        <div class="sor-rive-train-host" data-sor-blend-stage>
          <div class="sor-rive-train-fallback" data-sor-rive-fallback>
            <div class="sor-k2-elkonin-row is-joined">
              ${activeUnits.map((u, idx) => `
                <div class="sor-k2-box ${idx === 1 ? "is-vowel" : idx === 3 ? "is-team" : "is-cons"}">
                  <strong>${esc(u)}</strong>
                  <small>${esc(activeSounds[idx])}</small>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="sor-k2-magice-card">
          <div class="sor-k2-big-pair ${ui.g1MagicOn ? "is-team" : "is-cons"}">
            <span class="sor-big-pic" aria-hidden="true">${activePic}</span>
            <span class="sor-andika-big">${esc(activeWord)}</span>
          </div>
          <p class="sor-k2-meaning"><strong>${esc(activeWord)}</strong> means ${esc(activeMeaning)}.</p>
          ${ui.g1MagicOn ? `<p class="sor-magice-callout">${icon("sparkle")} <strong>${esc(magic.vowelRule)}</strong> Notice: 4 letters, still 3 spoken sounds!</p>` : `<p class="sor-magice-callout">Closed syllable: the vowel is closed in by <strong>${esc(magic.shortUnits[2])}</strong>, so it says its short sound <strong>${esc(magic.shortSounds[1])}</strong>.</p>`}
          <div class="sor-k2-btn-row">
            <button type="button" class="sor-primary-button" data-g1-magic-toggle aria-pressed="${ui.g1MagicOn}">
              ${icon("sparkle")} ${ui.g1MagicOn ? `Remove Silent-e (Back to "${magic.shortWord}")` : `Add Magic Silent-e → "${magic.longWord}"!`}
            </button>
            <button type="button" class="sor-secondary-button" data-k2-say="${esc(activeWord)}">
              ${icon("volume")} Hear "${esc(activeWord)}"
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 1-Sound-Swap Word Chain Ladder -->
    <section class="sor-k2-bench" aria-labelledby="g1-chain-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 2 · ORTHOGRAPHIC MAPPING LADDER</span>
          <h2 id="g1-chain-title">1-Sound Swap Word Chain</h2>
          <p>Climb the ladder by changing <strong>only one sound</strong> at each rung! Listen carefully to see whether the first, middle, or ending sound changed.</p>
        </div>
        <div class="sor-forge3d-pillgroup" role="group" aria-label="Choose word chain">
          ${G1_WORD_CHAINS.map((c) => `
            <button type="button" class="sor-pill-btn ${c.id === chain.id ? "active" : ""}" data-g1-chain-id="${esc(c.id)}" aria-pressed="${c.id === chain.id}">
              ${esc(c.title)}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sor-k2-chain-track" aria-label="Word chain rungs">
        <div class="sor-chain-rung is-done">
          <span>Start</span>
          <strong>${chain.startPic} ${esc(chain.startWord)}</strong>
        </div>
        ${chain.steps.map((st, idx) => {
          const done = ui.g1ChainDone || idx < ui.g1ChainStep;
          const active = !ui.g1ChainDone && idx === ui.g1ChainStep;
          return `
            <div class="sor-chain-rung ${done ? "is-done" : active ? "is-current" : ""}">
              <span>Rung ${idx + 1}</span>
              <strong>${done ? `${st.pic} ${esc(st.target)}` : "? ? ?"}</strong>
            </div>
          `;
        }).join("")}
      </div>

      ${ui.g1ChainDone ? `
        <div class="sor-game-complete" role="status">
          <span class="sor-complete-mark">${icon("check")}</span>
          <div>
            <h3>You climbed the entire ${esc(chain.title)}!</h3>
            <p>${esc(chain.startWord)} → ${chain.steps.map((s) => esc(s.target)).join(" → ")}</p>
            <button type="button" class="sor-primary-button" data-g1-chain-reset>Climb again</button>
          </div>
        </div>
      ` : `
        <div class="sor-k2-chain-play">
          <div class="sor-chain-current">
            <span class="sor-kicker">CURRENT WORD</span>
            <div class="sor-k2-elkonin-row is-joined">
              ${prevUnits.map((u, idx) => `
                <span class="sor-k2-box ${idx === currentStep.changedSlot ? "is-changing" : idx === 1 ? "is-vowel" : "is-cons"}">
                  <strong>${esc(u)}</strong>
                  <small>${idx === currentStep.changedSlot ? "Swap me!" : "Keep"}</small>
                </span>
              `).join("")}
            </div>
            <p><strong>${prevPic} ${esc(prevWord)}</strong></p>
          </div>
          <div class="sor-chain-question">
            <h3>${esc(currentStep.prompt)}</h3>
            <div class="sor-k2-choice-row" role="group" aria-label="Choose the next word in the chain">
              ${currentStep.choices.map((w) => `
                <button type="button" class="sor-k2-choice" data-g1-chain-pick="${esc(w)}">${esc(w)}</button>
              `).join("")}
            </div>
            ${ui.g1ChainFeedback ? `<p class="sor-answer-feedback coaching" role="status">${esc(ui.g1ChainFeedback)}</p>` : ""}
          </div>
        </div>
      `}
    </section>

    <!-- 3. Digraphs, Blends & Glued Sounds Interactive Deck -->
    <section class="sor-k2-bench" aria-labelledby="g1-deck-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 3 · INTERACTIVE PATTERN CARDS</span>
          <h2 id="g1-deck-title">Digraphs, Blends &amp; Glued Sounds</h2>
        </div>
        <div class="sor-forge3d-pillgroup" role="group" aria-label="Pattern group">
          ${G1_PATTERN_DECK.map((grp, idx) => `
            <button type="button" class="sor-pill-btn ${idx === ui.g1PatternGroup ? "active" : ""}" data-g1-deck="${idx}" aria-pressed="${idx === ui.g1PatternGroup}">
              ${esc(grp.group.split(" (")[0])}
            </button>
          `).join("")}
        </div>
      </div>
      <div class="sor-k2-pattern-cards">
        ${deckGroup.cards.map((c) => `
          <article class="sor-k2-pattern-card is-${deckGroup.tag}">
            <div class="sor-pattern-top">
              <span class="sor-pattern-grapheme">${esc(c.pattern)}</span>
              <span class="sor-pattern-pic" aria-hidden="true">${c.pic}</span>
            </div>
            <strong>${esc(c.sound)} · ${esc(c.word)}</strong>
            <p>${esc(c.rule)}</p>
            <button type="button" class="sor-audio-btn" data-k2-say="${esc(c.word)}">${icon("volume")} Hear "${esc(c.word)}"</button>
          </article>
        `).join("")}
      </div>
    </section>

    <!-- 4. Embedded 3D Grade 1 Cube Forge -->
    ${renderPhonics3DHTML("forge-1", "1", { lockGrade: true })}

    <!-- 5. Connected Decodable Reader + 15-Min Teacher Plan -->
    ${renderDecodableAndLesson("1", progress)}
  `;
}

// ============================================================================
// GRADE 2 PAGE (/science-of-reading/2)
// ============================================================================
function renderGrade2HTML(progress) {
  const pat = G2_VOWEL_PATTERNS[ui.g2PatternIdx % G2_VOWEL_PATTERNS.length];
  const unsortedEd = G2_ED_SORTER.filter((item) => !ui.g2EdBuckets[item.word]);
  const bridge = G2_SYLLABLE_BRIDGES[ui.g2BridgeIdx % G2_SYLLABLE_BRIDGES.length];
  const bridgeOptions = [bridge.partB, ...bridge.distractors].sort((a, b) => a.localeCompare(b));
  const bridgeSolved = ui.g2BridgeChoice === bridge.partB;

  return `
    <div class="sor-k2-hero is-grade-2">
      <div class="sor-k2-hero-main">
        <span class="sor-kicker">${icon("sparkle")} GRADE 2 · VOWEL TEAMS, BOSSY-R &amp; TWO-SYLLABLE BRIDGE STUDIO</span>
        <h1>Grade 2 Vowel Teams &amp; Syllable Bridge Studio</h1>
        <p class="sor-lead">
          Unlock vowel teams and r-controlled patterns, test why past-tense <strong>-ed</strong> makes three different sounds, snap two-syllable CLOVER words together, and spin 3D suffix cubes!
        </p>
        <div class="sor-k2-badges">
          <span><strong>${Object.keys(ui.g2EdBuckets).length}</strong> / ${G2_ED_SORTER.length} -ed words sorted</span>
          <span>Vowel Teams + Bossy-R + CLOVER</span>
          <span>Aligned with Phonics Path Level 2</span>
        </div>
      </div>
      <div class="sor-k2-hero-actions">
        <a class="sor-primary-button" href="${BASE}/science-of-reading/path?grades=2-3#level-2">
          Open Grade 2 Phonics Path ${icon("arrow-right")}
        </a>
        <a class="sor-secondary-button" href="${BASE}/early?grades=2-3">My Grades 2–3 Home</a>
      </div>
    </div>

    <!-- 1. Vowel Teams & Bossy-R Explorer + Live Rive Mouth Coach -->
    <section class="sor-k2-bench" aria-labelledby="g2-teams-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 1 · VOWEL TEAMS &amp; R-CONTROLLED VOWELS</span>
          <h2 id="g2-teams-title">Vowel Team &amp; Bossy-R Sound Studio</h2>
          <p>Select a pattern to inspect where it appears in a word, watch the mouth posture, and tap example words to hear them.</p>
        </div>
        <div class="sor-k2-word-tabs" role="group" aria-label="Choose a Grade 2 vowel pattern">
          ${G2_VOWEL_PATTERNS.map((vp, idx) => `
            <button type="button" class="sor-pill-btn ${idx === ui.g2PatternIdx ? "active" : ""}" data-g2-pat="${idx}" aria-pressed="${idx === ui.g2PatternIdx}">
              ${esc(vp.pattern)}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="sor-k2-letter-spotlight" data-k-mouth-card data-shape="${esc(pat.mouth)}" data-airflow="stream" data-voiced="true">
        <div class="sor-rive-mouth-host" data-sor-mouth-stage>
          <div class="sor-rive-mouth-fallback" data-sor-rive-fallback>
            ${renderMouthFallbackSvg(pat.mouth, true)}
          </div>
        </div>
        <div class="sor-k2-letter-detail">
          <span class="sor-kicker">${esc(pat.category)}</span>
          <h3>Pattern: <strong>${esc(pat.pattern)}</strong></h3>
          <p><strong>Position clue:</strong> ${esc(pat.cue)}</p>
          <div class="sor-k2-word-chips">
            ${pat.words.map((w) => {
              const clean = w.replace(/[^a-zA-Z]/g, "");
              return `<button type="button" class="sor-k2-word-chip" data-k2-say-mouth="${esc(clean)}">${esc(w)} ${icon("volume")}</button>`;
            }).join("")}
          </div>
          <p class="sor-k2-es-tip">${icon("bulb")} <strong>Multilingual connection:</strong> ${esc(pat.esBridge)}</p>
        </div>
      </div>
    </section>

    <!-- 2. Two-Syllable CLOVER Bridge Builder + Rive Blending Train -->
    <section class="sor-k2-bench" aria-labelledby="g2-bridge-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 2 · MULTISYLLABIC DECODING</span>
          <h2 id="g2-bridge-title">Two-Syllable CLOVER Bridge Builder</h2>
          <p>Read the first syllable, choose the second syllable that completes the meaning, and watch both parts lock together across the bridge!</p>
        </div>
        <button type="button" class="sor-secondary-button" data-g2-bridge-next>Next 2-Syllable Word ${icon("arrow-right")}</button>
      </div>

      <div class="sor-k2-blend-workbench" data-k-blend-bench data-blend-val="${bridgeSolved ? 100 : 25}" data-boxes-total="2">
        <div class="sor-rive-train-host" data-sor-blend-stage>
          <div class="sor-rive-train-fallback" data-sor-rive-fallback>
            <div class="sor-k2-elkonin-row ${bridgeSolved ? "is-joined" : ""}">
              <div class="sor-k2-box is-cons"><strong>${esc(bridge.partA)}</strong><small>${esc(bridge.typeA)}</small></div>
              <div class="sor-k2-box is-team"><strong>${bridgeSolved ? esc(bridge.partB) : "?"}</strong><small>${esc(bridge.typeB)}</small></div>
            </div>
          </div>
        </div>
        <div class="sor-k2-slider-zone">
          <h3>${bridge.pic} Clue: <strong>${esc(bridge.meaning)}</strong></h3>
          <p>Syllable 1 is <strong>${esc(bridge.partA)}-</strong> (${esc(bridge.typeA)}). Pick Syllable 2 (${esc(bridge.typeB)}):</p>
          <div class="sor-k2-choice-row" role="group" aria-label="Choose second syllable">
            ${bridgeOptions.map((opt) => `
              <button type="button" class="sor-k2-choice ${ui.g2BridgeChoice === opt ? (opt === bridge.partB ? "is-correct" : "is-wrong") : ""}" data-g2-bridge-pick="${esc(opt)}">
                -${esc(opt)}
              </button>
            `).join("")}
          </div>
          ${ui.g2BridgeFeedback ? `<div class="sor-answer-feedback ${bridgeSolved ? "positive" : "coaching"}" role="status">${esc(ui.g2BridgeFeedback)}</div>` : ""}
        </div>
      </div>
    </section>

    <!-- 3. Three Sounds of Suffix -ed Sorter (/t/, /d/, /ɪd/) -->
    <section class="sor-k2-bench" aria-labelledby="g2-ed-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">BENCH 3 · MORPHOLOGY MEETS PHONOLOGY</span>
          <h2 id="g2-ed-title">The 3 Sounds of Past-Tense <em>-ed</em></h2>
          <p>Every word below happened in the past and ends with spelling <strong>-ed</strong>—yet your mouth says <strong>/t/</strong>, <strong>/d/</strong>, or extra syllable <strong>/ɪd/</strong>! Hear each word and sort it into its sound bucket.</p>
        </div>
        ${Object.keys(ui.g2EdBuckets).length ? `<button type="button" class="sor-secondary-button" data-g2-ed-reset>Reset Sort</button>` : ""}
      </div>

      <div class="sor-k2-ed-buckets">
        ${[
          ["t", "Sounds like /t/", "After quiet unvoiced sounds (p, k, sh, s)"],
          ["d", "Sounds like /d/", "After buzzing voiced sounds & vowels"],
          ["id", "Adds syllable /ɪd/", "After base words ending in t or d"],
        ].map(([key, label, rule]) => `
          <div class="sor-ed-bucket">
            <h4>${esc(label)}</h4>
            <small>${esc(rule)}</small>
            <ul>
              ${G2_ED_SORTER.filter((item) => ui.g2EdBuckets[item.word] === key).map((item) => `<li>${icon("check")} <strong>${esc(item.word)}</strong></li>`).join("")}
            </ul>
          </div>
        `).join("")}
      </div>

      ${unsortedEd.length ? `
        <div class="sor-ed-pile">
          ${unsortedEd.map((item) => `
            <div class="sor-ed-item">
              <div class="sor-ed-word">
                <strong>${esc(item.word)}</strong>
                <button type="button" class="sor-mini-speak" data-k2-say="${esc(item.say)}" aria-label="Hear ${esc(item.word)}">${icon("volume")}</button>
              </div>
              <div class="sor-ed-btns" role="group" aria-label="Sort ${esc(item.word)} by ending sound">
                <button type="button" class="sor-pill-btn" data-g2-ed-sort="${esc(item.word)}:t">/t/</button>
                <button type="button" class="sor-pill-btn" data-g2-ed-sort="${esc(item.word)}:d">/d/</button>
                <button type="button" class="sor-pill-btn" data-g2-ed-sort="${esc(item.word)}:id">/ɪd/</button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : `
        <div class="sor-game-complete" role="status">
          <span class="sor-complete-mark">${icon("check")}</span>
          <div><h3>All 6 -ed words sorted accurately!</h3><p>Knowing that /t/, /d/, and /ɪd/ all spell past tense with <strong>-ed</strong> stops learners from spelling jumped as "jumpt"!</p></div>
        </div>
      `}
      ${ui.g2EdFeedback ? `<p class="sor-answer-feedback positive" role="status">${esc(ui.g2EdFeedback)}</p>` : ""}
    </section>

    <!-- 4. Embedded 3D Grade 2 Cube Forge -->
    ${renderPhonics3DHTML("forge-2", "2", { lockGrade: true })}

    <!-- 5. Connected Informational Text + 15-Min Teacher Plan -->
    ${renderDecodableAndLesson("2", progress)}
  `;
}

// ============================================================================
// K–2 FOUNDATIONAL HUB (/science-of-reading/k-2)
// ============================================================================
function renderK2HubHTML(progress, bandQuery) {
  const readingState = loadReadingState();
  const level12Lessons = READING_LESSONS.filter((l) => l.level <= 2);
  const completedLessons = level12Lessons.filter((l) => stateFor(readingState, l.id).doneAt).length;
  const match = TEACHER_MATCHER[ui.hubNeed] || TEACHER_MATCHER.blending;

  return `
    <div class="sor-k2-hero is-hub">
      <div class="sor-k2-hero-main">
        <span class="sor-kicker">${icon("reading")} KINDERGARTEN THROUGH GRADE 2 · STRUCTURED LITERACY</span>
        <h1>K–2 Science of Reading &amp; Phonics Hub</h1>
        <p class="sor-lead">
          Where foundational reading comes to life! Explore dedicated Kindergarten, Grade 1, and Grade 2 phonics studios featuring live Rive mouth-cue coaching, continuous sound-box blending, 3D tactile word cubes, decodable stories, and 15-minute teacher table guides.
        </p>
        <div class="sor-k2-badges">
          <span><strong>${progress.soundsExplored.length}</strong> letter-sounds explored</span>
          <span><strong>${progress.blendedWords.length + progress.magicEDiscovered.length}</strong> K–1 words blended/transformed</span>
          <span><strong>${completedLessons}</strong> of ${level12Lessons.length} K–2 Phonics Path lessons complete</span>
        </div>
      </div>
      <div class="sor-k2-hero-actions">
        <a class="sor-primary-button" href="${BASE}/science-of-reading/k?grades=K">Start in Kindergarten ${icon("arrow-right")}</a>
        <a class="sor-secondary-button" href="${BASE}/science-of-reading/path?grades=${bandQuery}">Full Phonics Path</a>
      </div>
    </div>

    <!-- 3 Big Grade Doors: Kindergarten, Grade 1, Grade 2 -->
    <section class="sor-k2-doors-grid" aria-label="Choose a K–2 grade studio">
      ${K2_GRADES.map((g) => `
        <article class="sor-k2-door-card is-${g.colorToken}">
          <div class="sor-door-badge">${esc(g.badge)}</div>
          <h2>${esc(g.title)}</h2>
          <p>${esc(g.subtitle)}</p>
          <ul class="sor-door-list">
            ${g.focusPillars.map((p) => `<li>${icon("check")} <span>${esc(p)}</span></li>`).join("")}
          </ul>
          <div class="sor-door-actions">
            <a class="sor-primary-button" href="${BASE}${g.route}?grades=${g.picker}">
              Open ${esc(g.badge)} Studio ${icon("arrow-right")}
            </a>
            <a class="sor-secondary-button" href="${BASE}/science-of-reading/path?grades=${g.picker}${g.phonicsPathAnchor}">
              ${esc(g.badge)} Lessons
            </a>
          </div>
        </article>
      `).join("")}
    </section>

    <!-- Teacher Small-Group Quick Matcher -->
    <section class="sor-k2-bench" aria-labelledby="k2-matcher-title">
      <div class="sor-k2-bench-head">
        <div>
          <span class="sor-kicker">TEACHER SMALL-GROUP LAUNCHER · 10 SECONDS TO START</span>
          <h2 id="k2-matcher-title">What are your readers working on right now?</h2>
          <p>Pick an observed classroom need to jump directly into the matching interactive manipulative and structured lesson.</p>
        </div>
      </div>
      <div class="sor-forge3d-pillgroup" role="group" aria-label="Observed foundational reading need" style="margin-bottom:1.25rem">
        ${Object.entries(TEACHER_MATCHER).map(([id, item]) => `
          <button type="button" class="sor-pill-btn ${ui.hubNeed === id ? "active" : ""}" data-k2-need="${id}" aria-pressed="${ui.hubNeed === id}">
            ${esc(item.label)}
          </button>
        `).join("")}
      </div>
      <div class="sor-k2-matcher-result">
        <div>
          <h3>${esc(match.label)}</h3>
          <p>${esc(match.summary)}</p>
        </div>
        <div class="sor-k2-btn-row">
          <a class="sor-primary-button" href="${BASE}${match.href}">${esc(match.cta)} ${icon("arrow-right")}</a>
          <a class="sor-secondary-button" href="${BASE}${match.pathHref}">${esc(match.pathCta)}</a>
        </div>
      </div>
    </section>

    <!-- Full K–2 3D Phonics Cube Forge right on the Hub -->
    ${renderPhonics3DHTML("forge-hub", "k", { lockGrade: false })}
  `;
}

export function renderK2Studio(ctx, routeId) {
  const id = K2_ROUTE_IDS.has(routeId) ? routeId : "k-2";
  const progress = loadK2Progress();
  const bandQuery = id === "k" ? "K" : id === "1" ? "1" : id === "2" ? "2-3" : (ctx.band || "1");
  const titleMap = {
    "k-2": "K–2 Phonics & Science of Reading Hub · Science of Reading Studio",
    k: "Kindergarten Phonics Wonder Studio · Science of Reading Studio",
    1: "Grade 1 Decoding & Magic-E Studio · Science of Reading Studio",
    2: "Grade 2 Vowel Teams & Syllable Bridge · Science of Reading Studio",
  };

  const inner =
    id === "k"
      ? renderKindergartenHTML(progress)
      : id === "1"
        ? renderGrade1HTML(progress)
        : id === "2"
          ? renderGrade2HTML(progress)
          : renderK2HubHTML(progress, bandQuery);

  const htmlString = `
    <div class="sor-container sor-k2-shell ${ui.boardMode ? "is-board-mode" : ""}" data-sor-k2-page="${esc(id)}">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="${BASE}/">The Language Page</a>
        <span aria-hidden="true">›</span>
        <a href="${BASE}/science-of-reading?grades=${bandQuery}">Science of Reading Studio</a>
        <span aria-hidden="true">›</span>
        <span aria-current="page">${id === "k-2" ? "K–2 Hub" : id === "k" ? "Kindergarten" : `Grade ${id}`}</span>
      </nav>
      ${renderTopGradeRibbon(id, bandQuery)}
      ${inner}
      <p class="sor-privacy-note" style="margin-top:2rem">
        Practice milestones stay strictly on this device. No student name, voice recording, or score is transmitted.
        <button type="button" class="sor-inline-reset" data-k2-reset-all>Clear K–2 device milestones</button>
      </p>
    </div>
  `;

  return {
    title: titleMap[id],
    html: raw(htmlString),
  };
}

export function mountK2Studio(root, ctx) {
  const host = root?.querySelector?.("[data-sor-k2-page]");
  if (!host) return;
  const say = (txt, rate = 0.82) => {
    if (txt && canSpeak()) speak(txt, { rate });
  };

  // Mount Rive Mouth Coach if present on page (Kindergarten & Grade 2)
  const mouthCard = host.querySelector("[data-k-mouth-card]");
  const mouthCtl = mouthCard
    ? mountPhonicsMouthRive(mouthCard, "[data-sor-mouth-stage]", {
        shape: mouthCard.dataset.shape || "open",
        airflow: mouthCard.dataset.airflow || "stream",
        voiced: mouthCard.dataset.voiced !== "false",
      })
    : null;

  // Mount Rive Blending Train if present on page (Kindergarten Slide, Grade 1 Magic-E, Grade 2 Bridge)
  const blendBench = host.querySelector("[data-k-blend-bench]");
  const magicBench = host.querySelector("[data-g1-magic-bench]");
  let trainCtl = null;
  if (blendBench) {
    const val = Number(blendBench.dataset.blendVal || 0);
    const total = Number(blendBench.dataset.boxesTotal || 3);
    trainCtl = mountBlendingTrainRive(blendBench, "[data-sor-blend-stage]", {
      boxesTotal: total,
      boxesFilled: total,
      blendProgress: val,
      magicE: false,
      wordComplete: val >= 85,
    });
  } else if (magicBench) {
    const on = magicBench.dataset.magicOn === "true";
    trainCtl = mountBlendingTrainRive(magicBench, "[data-sor-blend-stage]", {
      boxesTotal: on ? 4 : 3,
      boxesFilled: on ? 4 : 3,
      blendProgress: 90,
      magicE: on,
      wordComplete: on,
    });
  }

  // Mount 3D Phonics Cube Forge
  mountPhonics3D(host, ctx, {
    onRerender: () => {
      mouthCtl?.dispose();
      trainCtl?.dispose();
      unmountPhonics3D(host);
      ctx.rerender();
    },
  });

  const rerender = () => {
    mouthCtl?.dispose();
    trainCtl?.dispose();
    unmountPhonics3D(host);
    ctx.rerender();
  };

  // Kindergarten continuous blending slider live input (no full DOM teardown while dragging!)
  const kSlider = host.querySelector("#kContinuousSlider");
  if (kSlider) {
    kSlider.addEventListener("input", (ev) => {
      const val = Number(ev.target.value);
      ui.kBlendSlider = val;
      trainCtl?.set("blendProgress", val);
      trainCtl?.set("wordComplete", val >= 85);
      const bw = K_BLENDING_WORDS[ui.kBlendIdx % K_BLENDING_WORDS.length];
      const readout = host.querySelector("#kBlendReadout");
      if (readout) {
        readout.textContent =
          val >= 85
            ? `${bw.pic} ${bw.word}! (${bw.meaning})`
            : val > 35
              ? `${bw.stretch}…`
              : bw.sounds.join("   ·   ");
      }
      if (val >= 95 && !loadK2Progress().blendedWords.includes(bw.id)) {
        recordK2Milestone("blendedWords", bw.id);
        trainCtl?.fire("celebrate");
        say(bw.word, 0.82);
      }
    });
  }

  host.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button");
    if (!btn) return;

    if (btn.hasAttribute("data-k2-board-toggle")) {
      ui.boardMode = !ui.boardMode;
      rerender();
      return;
    }
    if (btn.hasAttribute("data-k2-reset-all")) {
      clearK2Progress();
      ui.g2EdBuckets = {};
      ui.storyChoice = { k: null, 1: null, 2: null };
      rerender();
      return;
    }
    if (btn.dataset.k2Say) {
      say(btn.dataset.k2Say, 0.84);
      return;
    }
    if (btn.dataset.k2SayMouth) {
      mouthCtl?.set("speaking", true);
      say(btn.dataset.k2SayMouth, 0.82);
      setTimeout(() => mouthCtl?.set("speaking", false), 900);
      return;
    }
    if (btn.dataset.k2Need) {
      ui.hubNeed = btn.dataset.k2Need;
      rerender();
      return;
    }

    // Decodable comprehension check
    if (btn.dataset.k2StoryAns) {
      const [gk, idxStr] = btn.dataset.k2StoryAns.split(":");
      const choice = Number(idxStr);
      ui.storyChoice[gk] = choice;
      if (choice === K2_READY_LESSONS[gk]?.decodable.answer) {
        recordK2Milestone("storiesRead", gk);
      }
      rerender();
      return;
    }

    // Kindergarten controls
    if (btn.dataset.kOrder) {
      ui.kAlphaOrder = btn.dataset.kOrder === "az";
      ui.kLetterIdx = 0;
      rerender();
      return;
    }
    if (btn.dataset.kLetter !== undefined) {
      ui.kLetterIdx = Number(btn.dataset.kLetter);
      const cards = ui.kAlphaOrder
        ? [...K_LETTER_CARDS].sort((a, b) => a.g.localeCompare(b.g))
        : K_LETTER_CARDS;
      const picked = cards[ui.kLetterIdx];
      if (picked) {
        recordK2Milestone("soundsExplored", picked.g);
        say(picked.say, 0.84);
      }
      rerender();
      return;
    }
    if (btn.dataset.kBlendPick !== undefined) {
      ui.kBlendIdx = Number(btn.dataset.kBlendPick);
      ui.kBlendSlider = 0;
      rerender();
      return;
    }
    if (btn.dataset.kBlendStep !== undefined) {
      const stepVal = Number(btn.dataset.kBlendStep);
      ui.kBlendSlider = stepVal;
      const bw = K_BLENDING_WORDS[ui.kBlendIdx % K_BLENDING_WORDS.length];
      if (stepVal >= 85) {
        recordK2Milestone("blendedWords", bw.id);
        say(bw.word, 0.8);
      } else {
        stopSpeech();
        say(bw.units.join(", "), 0.76);
      }
      rerender();
      return;
    }
    if (btn.dataset.kEarChoice !== undefined) {
      const idx = Number(btn.dataset.kEarChoice);
      ui.kEarChoice = idx;
      const ear = K_EAR_GYM[ui.kEarIdx % K_EAR_GYM.length];
      if (idx === ear.answer) say(ear.sayWord, 0.84);
      rerender();
      return;
    }
    if (btn.hasAttribute("data-k-ear-next")) {
      ui.kEarIdx = (ui.kEarIdx + 1) % K_EAR_GYM.length;
      ui.kEarChoice = null;
      rerender();
      return;
    }

    // Grade 1 controls
    if (btn.dataset.g1MagicPick !== undefined) {
      ui.g1MagicIdx = Number(btn.dataset.g1MagicPick);
      ui.g1MagicOn = false;
      rerender();
      return;
    }
    if (btn.hasAttribute("data-g1-magic-toggle")) {
      ui.g1MagicOn = !ui.g1MagicOn;
      const pair = G1_MAGIC_E_PAIRS[ui.g1MagicIdx % G1_MAGIC_E_PAIRS.length];
      if (ui.g1MagicOn) recordK2Milestone("magicEDiscovered", pair.id);
      say(ui.g1MagicOn ? pair.longWord : pair.shortWord, 0.82);
      rerender();
      return;
    }
    if (btn.dataset.g1ChainId) {
      ui.g1ChainId = btn.dataset.g1ChainId;
      ui.g1ChainStep = 0;
      ui.g1ChainDone = false;
      ui.g1ChainFeedback = "";
      rerender();
      return;
    }
    if (btn.hasAttribute("data-g1-chain-reset")) {
      ui.g1ChainStep = 0;
      ui.g1ChainDone = false;
      ui.g1ChainFeedback = "";
      rerender();
      return;
    }
    if (btn.dataset.g1ChainPick) {
      const chain = G1_WORD_CHAINS.find((c) => c.id === ui.g1ChainId) || G1_WORD_CHAINS[0];
      const cur = chain.steps[ui.g1ChainStep];
      const picked = btn.dataset.g1ChainPick;
      if (picked === cur.target) {
        say(picked, 0.82);
        ui.g1ChainFeedback = "";
        if (ui.g1ChainStep + 1 >= chain.steps.length) {
          ui.g1ChainDone = true;
          recordK2Milestone("chainsCompleted", chain.id);
        } else {
          ui.g1ChainStep++;
        }
      } else {
        ui.g1ChainFeedback = `You chose "${picked}". Check which single box says "Swap me!" and listen to the clue again.`;
      }
      rerender();
      return;
    }
    if (btn.dataset.g1Deck !== undefined) {
      ui.g1PatternGroup = Number(btn.dataset.g1Deck);
      rerender();
      return;
    }

    // Grade 2 controls
    if (btn.dataset.g2Pat !== undefined) {
      ui.g2PatternIdx = Number(btn.dataset.g2Pat);
      rerender();
      return;
    }
    if (btn.hasAttribute("data-g2-bridge-next")) {
      ui.g2BridgeIdx = (ui.g2BridgeIdx + 1) % G2_SYLLABLE_BRIDGES.length;
      ui.g2BridgeChoice = "";
      ui.g2BridgeFeedback = "";
      rerender();
      return;
    }
    if (btn.dataset.g2BridgePick) {
      const bridge = G2_SYLLABLE_BRIDGES[ui.g2BridgeIdx % G2_SYLLABLE_BRIDGES.length];
      const pick = btn.dataset.g2BridgePick;
      ui.g2BridgeChoice = pick;
      if (pick === bridge.partB) {
        ui.g2BridgeFeedback = `Bridge locked! ${bridge.partA} + ${bridge.partB} → ${bridge.word} (${bridge.meaning}).`;
        say(bridge.word, 0.82);
      } else {
        ui.g2BridgeFeedback = `Try blending "${bridge.partA}-${pick}" out loud—does that make the real word for "${bridge.meaning}"? Try another ending!`;
      }
      rerender();
      return;
    }
    if (btn.dataset.g2EdSort) {
      const [word, bucket] = btn.dataset.g2EdSort.split(":");
      const entry = G2_ED_SORTER.find((x) => x.word === word);
      if (!entry) return;
      if (entry.bucket === bucket) {
        ui.g2EdBuckets = { ...ui.g2EdBuckets, [word]: bucket };
        ui.g2EdFeedback = `Yes! ${entry.rule}`;
        recordK2Milestone("edSorted", word);
        say(entry.say, 0.84);
      } else {
        ui.g2EdFeedback = `Listen to the end of "${entry.base}" (${word}). Touch your throat on "${entry.base}" and try another sound bucket!`;
      }
      rerender();
      return;
    }
    if (btn.hasAttribute("data-g2-ed-reset")) {
      ui.g2EdBuckets = {};
      ui.g2EdFeedback = "";
      rerender();
    }
  });
}

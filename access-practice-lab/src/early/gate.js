// Which lab rooms a Kindergarten, Grade 1 or Grades 2–3 learner can open. The K–3 bands have their own home
// (/early) and the audio-first player; rooms written for grades 3–8 (missions, studios, reality engine, practice
// tests...) say so and offer the way back instead of showing older children's tasks under a K–3 label.
import { BAND_INFO } from "../bands.js";
import { ART, BASE, html } from "../util.js";

/** Route views that work for an early band. Everything else renders the gate panel below. */
export const EARLY_VIEWS = new Set([
  "home",
  "learning-path",
  "explore",
  "early",
  // English Essentials is a picture-first newcomer course (letters, greetings, classroom words); the K-3 hub links it.
  "essentials",
  "reading-path",
  "activity",
  "play",
  "room",
  // Access Prep now includes the K, 1, and 2-3 four-domain banks; older skill builders remain grade-gated in their view.
  "access-prep",
  "library",
  "passport",
  // The 22 studio games are written for grades 3-8; the games page for an early band lists that band's own
  // activities by skill instead (games/early-play.js).
  "games",
  "tools",
  "move",
  "family",
  "class",
  "class-quiz",
  "class-teacher",
  "launch",
  "launch-studio",
  "teacher-launch",
  "session-done",
  // The Student Hub sends K–3 to their own early hub (src/views/students.js).
  "students",
  "warmup",
  // Language Choice Boards and Talk Table carry their own K, 1 and 2-3 content (content/choice-boards.json,
  // content/talk-table.json), written to be read aloud by an adult.
  "choice-boards",
  "talk-table",
  "twr",
  // Grammar has its own Kindergarten to Grade 3 lessons with pictures and read-aloud (content/grammar/program/).
  "grammar",
  "goals",
  "search",
  "portfolio",
  "collection",
  // Pages for adults (teacher start and tour, family page, Site Guide): they show each grade's own activities.
  "start",
  "practice-together",
  "family-start",
  "site-guide",
  // Math Literacy Studio is a tool for adults that covers grades 1-8; it shows each grade's own content (src/views/math-literacy.js).
  "math-literacy",
  // Premium K-8 ELL Lab modules (all include K-2 content):
  "bridge",
  "architect",
  "simulator",
  "radar",
  "family-bridge",
  "pricing",
  // Vocabulary Academy covers Kindergarten to Grade 8 with its own band-aware type, targets and read-aloud (src/vocab-academy).
  "vocab-academy",
  // Curiosity Practice Loop covers Kindergarten (Picture Discovery), Grades 1-2 (Discovery Adventures), Grades 3-5 (Investigation Studio), and Grades 6-8.
  "curiosity",
  "museum",
  // Art Museum Tour has its own K and Grade 1 galleries, audio-first (src/art-museum).
  "art-museum",
  // Activity Studio is a builder for adults. K-2 starters lead its home for an early band (src/views/activity-studio.js).
  "activity-studio",
  "daily-discovery",
  // Future Language Lab covers K, 1, 2-3, 3-5, and 6-8 with grade-band-tailored experiences and audio-first early paths.
  "future-language",
  "future-quick",
  // Book Studio has a K–2 program (Little Authors, src/book/programs.js) and the Book Maker writes K–2 books with
  // picture words, one-sentence pages, read-aloud and voice recording (src/book/maker-ideas.js).
  "book-studio",
  // Science of Reading Studio covers Kindergarten through Grade 8 with dedicated K, Grade 1, Grade 2, and K–2 Hub
  // audio-first phonics studios, 3D word cubes, Rive articulation/blending stages, and the Phonics Path (src/sor/).
  "science-of-reading",
]);

/**
 * Whether an early band may open this route. The Phonics Path (Levels 1-3, written for Grades 1-3) is the one part of
 * the Science of Reading room that belongs to K-3 learners; the rest of that room stays a grades 3-8 room.
 */
export const earlyCanOpen = (route) =>
  EARLY_VIEWS.has(route.view) ||
  (route.view === "simulations" && (!route.id || route.id === "city-that-stopped-talking")) ||
  // Grades 2–3 have their own six-lesson Learn Hub; its next steps return to the early-grade pathways.
  (route.view === "learn" && route.grades === "2-3") ||
  // Quick write is pictures and questions read aloud, with no checking and nothing recorded: it suits K-3. The
  // Writing Studio's source-based tasks stay a grades 3-8 room.
  (route.view === "write" && !route.id && route.tab === "quick");

/**
 * The way from the Writing Studio to Picture to Sentence (/early/picture-writing), the K-2 writing track. Shown on this
 * gate for /write and on the quick-write chooser for an early band (src/views/write.js); the track itself is an /early
 * page, which every early band can already open, so no Writing Studio URL changes what it answers.
 */
export const pictureWritingLinkHTML = (ctx, I) =>
  html`<a
    class="btn btn-primary"
    href="${BASE}/early/picture-writing?grades=${BAND_INFO[ctx.band]?.picker || ctx.band}"
    >${I.T("Picture to Sentence: say it, build it, write it", "Del dibujo a la oración: dilo, constrúyelo, escríbelo")}</a
  >`;

export function earlyGateHTML(ctx, I) {
  const info = BAND_INFO[ctx.band];
  const q = `?grades=${info?.picker || ctx.band}`;
  return {
    title: I.S("Made for older grades", "Hecho para grados mayores"),
    html: html`<section class="panel empty-state early-gate" aria-labelledby="earlyGateTitle">
      <img src="${ART}/empty.svg" width="480" height="300" alt="" />
      <h1 id="earlyGateTitle" tabindex="-1">
        ${I.T("This room is made for grades 3–8.", "Esta sala está hecha para los grados 3 a 8.")}
      </h1>
      <p>
        ${I.T(
          `You chose ${info?.label || ctx.band}. Your practice has its own home with pictures and read-aloud help.`,
          `Elegiste ${info?.labelEs || ctx.band}. Tu práctica tiene su propia página con dibujos y lectura en voz alta.`,
        )}
      </p>
      <p class="early-gate-actions">
        <a class="btn btn-primary" href="${BASE}/early${q}"
          >${I.T("Go to my practice home", "Ir a mi página de práctica")}</a
        >
        ${
          ctx.route?.view === "write"
            ? html`${pictureWritingLinkHTML(ctx, I)}<a
                  class="btn btn-primary"
                  href="${BASE}/write?tab=quick&grades=${ctx.band}"
                  >${I.T("Try a picture quick write", "Probar una escritura rápida con imágenes")}</a
                >`
            : ""
        }
        <a class="btn" href="${location.pathname}?grades=4-5"
          >${I.T("Open this room for grades 4–5", "Abrir esta sala para los grados 4–5")}</a
        >
      </p>
    </section>`,
  };
}

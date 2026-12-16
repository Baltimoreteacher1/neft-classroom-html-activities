// Rules for the generated lab SEO table (tools/generate-language-page-lab-seo.mjs). Shared with the test, because the
// generator opens a browser as soon as it is imported.

/**
 * Routes with no row, each with the reason. A route listed here falls back to the shell's own head, as before; nothing
 * is invented for it. A route whose heading or lead depends on the visitor's band, or whose first screen is a language
 * chooser, cannot be summarised honestly from one render.
 */
export const DROP = {
  "/family-tour":
    "A static page with its own head and a bilingual language chooser, not the lab shell.",
  "/practice-together":
    "Opens on a bilingual language chooser, so there is no English heading or lead to summarise.",
  "/videos": "A static page with its own head; the shell never renders it.",
  "/vocabulary/mastery":
    "Renders the same view as /vocab-curriculum; one title and description per view.",
  "/early/story":
    "Heading and lead change with the learner's band, and the lead is a tag line, not a sentence.",
  "/early/words": "Heading and lead change with the learner's band.",
  "/reading-path": "The lead is the shell's disclaimer, not a description of the page.",
};

/**
 * Rows where the app's own words are not fit to publish. `title`, `description` or both replace what the route rendered.
 * `why` says what was wrong with the rendered words; every replacement uses only what the route itself says.
 */
export const OVERRIDES = {
  "/subjects/math": {
    title: "Math: English for math class",
    description:
      "The words, sentence starters and practice for explaining math in English, with questions to talk about at home.",
    why: "the heading is one word, and the first paragraph read is the frame instructions",
  },
  "/subjects/science": {
    title: "Science: English for science class",
    description:
      "Sentence starters, science words and practice for explaining what you observe and arguing a claim with evidence, with questions to talk about at home.",
    why: "the heading is one word",
  },
  "/subjects/social-studies": {
    title: "Social Studies: English for social studies class",
    description:
      "Sentence starters, social studies words and practice for explaining causes and effects and using sources, with questions to talk about at home.",
    why: "the heading is two words with no context",
  },
  "/subjects/ela": {
    title: "English Language Arts: language for reading and writing class",
    description:
      "Sentence starters, words and practice for retelling stories and explaining a text with evidence, with questions to talk about at home.",
    why: "the heading names the subject only",
  },
  "/diagnostic": {
    description:
      "An optional check-in of about four minutes that suggests a place to begin. It stays in this browser. It is a starting suggestion, not a score or a level.",
    why: "the first paragraph read is the time and privacy tag line, not a description",
  },
  "/twr": {
    title: "Sentence-to-paragraph writing routines",
    why: "the heading is the acronym TWR",
  },
  "/grammar": {
    title: "Grammar lessons for Kindergarten to Grade 8",
    description:
      "Eight short grammar lessons for each grade, with pictures, read-aloud, practice and writing. Directions in English and Spanish. Printable pages included.",
    why: "the heading is one word",
  },
  "/units": { title: "Thematic language units", why: "the heading is one word" },
  "/class": {
    title: "Join your teacher's class",
    why: "the heading is a possessive with no context",
  },
  "/early": {
    title: "Kindergarten to Grade 3: practice home",
    why: "the heading names whichever band the visitor last chose",
  },
  "/move": {
    title: "Move my saved work to another address",
    description:
      "Your practice is saved on this device for one web address only. Move it across to use it on the other address. Nothing is deleted and nothing goes to a server.",
    why: "the lead names the address the page was opened from",
  },
  "/language-studios": {
    description:
      "Visual manipulatives for academic discourse, sentence and clause transformation, and word parts across languages, for multilingual learners.",
    why: "the lead is one long list that clips mid-phrase; this keeps three of its named topics",
  },
  "/reading-room": {
    description:
      "Read the text. Find the proof. Then tell what it means. Short texts for grades 3 to 8 that can be read aloud.",
    why: "the lead alone is too short to describe the page in a search result",
  },
  "/science-of-reading/1": {
    description:
      "Grade 1 phonics practice: digraphs, long vowels with silent e, and word chains that change one sound at a time.",
    why: "the lead clips mid-list; this keeps the first three parts of it in plain words",
  },
  "/science-of-reading/2": {
    description:
      "Grade 2 phonics practice: vowel teams, r-controlled vowels, the three sounds of -ed, and two-syllable words.",
    why: "the lead clips mid-list; this keeps the first four parts of it in plain words",
  },
  "/science-of-reading/k-2": {
    description:
      "Phonics studios for Kindergarten, Grade 1 and Grade 2, with sounds, words and reading practice.",
    why: "the lead clips mid-phrase",
  },
  "/science-of-reading/path": {
    description:
      "Three levels of explicit, systematic phonics. Every lesson teaches one pattern with a clear model, sound boxes, word reading, a word sort and spelling.",
    why: "the lead clips mid-list; this keeps only the parts of the list the lead states in full",
  },
  "/start/explore": {
    description:
      "Choose one focus (listening, speaking, reading or writing), then try an activity, adapt it for your class and use it.",
    why: "the lead is one short sentence, under the length a result needs",
  },
  "/start/guide": {
    title: "Quick guide for teachers",
    description:
      "A short guide to using The Language Page, with a page and downloads for each grade band.",
    why: "the heading and lead describe whichever band is selected",
  },
  "/access-prep": {
    description:
      "Practice for Grades 6–8. Work in every domain with ACCESS-style prompt formats, tiered scaffolds, and classroom studios.",
    why: "the first paragraph read is the grade-band tag line, which clips mid-list; this is the page's own practice paragraph, cut at a sentence",
  },
  "/early/progression": {
    description:
      "Tap each sound box, then build the word from left to right. No timer and no points to lose.",
    why: "the lead ends in the live counter (0 of 10 words built); this keeps its instruction and the page's own no-timer note",
  },
};

/** Words that mean a description was taken from a test or a local run, not from the product. */
export const BAD_DESCRIPTION = /127\.0\.0\.1|localhost|^Showing\b/i;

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
  "/twr": {
    title: "Sentence-to-paragraph writing routines",
    why: "the heading is the acronym TWR",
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
};

/** Words that mean a description was taken from a test or a local run, not from the product. */
export const BAD_DESCRIPTION = /127\.0\.0\.1|localhost|^Showing\b/i;

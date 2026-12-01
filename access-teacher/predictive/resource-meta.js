// Canonical resource metadata for the Studio. The Language Page already has one list of pages
// (access-practice-lab/src/sitemap.js, plus the Access Prep skill list). This module does NOT make a second
// list: it reads those entries and adds the teaching tags the Studio needs (language domain, Key Language Use,
// instructional skill, support level, minutes) in one authored table keyed by the same ids. A tag for an id
// that does not exist is an error caught by the tests, so a renamed or removed page cannot linger here.
// Tags are editorial judgments about what each activity practices, made from its title and description on
// 2026-12-01; they are not WIDA classifications. Links carry the grade band only, never a student.
import { PREP_SKILL_LIST } from "../../access-practice-lab/src/prep/registry.js";
import { DEST_BY_ID } from "../../access-practice-lab/src/sitemap.js";
import { bandForGrade } from "./practice.js";

export const RESOURCE_META_VERSION = "2026-12-01.1";
const BASE = "/access-practice-lab";
export const KLUS = Object.freeze(["Narrate", "Inform", "Explain", "Argue"]);
const ALL_BANDS = Object.freeze(["K", "1", "2-3", "3-5", "6-8"]);

/**
 * id -> tags. `support`: build (more scaffolding), bridge (some), stretch (little). `minutes` is a typical
 * single sitting. `skills` use the Studio's own vocabulary so groups, plans and documents can match on it.
 */
export const RESOURCE_TAGS = Object.freeze({
  listening: {
    domains: ["Listening"],
    klu: ["Inform", "Narrate"],
    skills: ["main-idea", "key-details"],
    support: ["build", "bridge"],
    minutes: 10,
  },
  voice: {
    domains: ["Listening", "Speaking"],
    klu: ["Narrate", "Inform"],
    skills: ["retell", "oral-rehearsal", "pronunciation"],
    support: ["build", "bridge"],
    minutes: 10,
  },
  conversation: {
    domains: ["Listening", "Speaking"],
    klu: ["Argue", "Explain"],
    skills: ["academic-discussion", "responding-to-ideas"],
    support: ["bridge", "stretch"],
    minutes: 15,
  },
  speaking: {
    domains: ["Speaking"],
    klu: ["Narrate", "Inform"],
    skills: ["oral-rehearsal", "self-recording"],
    support: ["build", "bridge"],
    minutes: 10,
  },
  speak: {
    domains: ["Speaking"],
    klu: ["Explain", "Inform"],
    skills: ["oral-explanation", "oral-rehearsal"],
    support: ["build", "bridge", "stretch"],
    minutes: 15,
  },
  scenarios: {
    domains: ["Speaking", "Listening"],
    klu: ["Narrate", "Inform"],
    skills: ["everyday-talk", "oral-rehearsal"],
    support: ["build", "bridge"],
    minutes: 15,
  },
  arena: {
    domains: ["Speaking"],
    klu: ["Argue"],
    skills: ["claim-reasons", "rebuttal", "academic-discussion"],
    support: ["stretch"],
    minutes: 15,
  },
  "partner-talk": {
    domains: ["Speaking", "Listening"],
    klu: ["Explain", "Inform"],
    skills: ["academic-discussion", "oral-rehearsal"],
    support: ["build", "bridge"],
    minutes: 10,
  },
  "reading-practice": {
    domains: ["Reading"],
    klu: ["Inform", "Narrate"],
    skills: ["text-evidence", "main-idea"],
    support: ["build", "bridge"],
    minutes: 15,
  },
  ladder: {
    domains: ["Reading"],
    klu: ["Inform", "Narrate"],
    skills: ["scaffolded-reading", "text-evidence"],
    support: ["build", "bridge"],
    minutes: 15,
  },
  "science-of-reading": {
    domains: ["Reading"],
    klu: [],
    skills: ["word-study", "decoding"],
    support: ["build"],
    minutes: 10,
  },
  "reading-room": {
    domains: ["Reading"],
    klu: ["Narrate", "Inform"],
    skills: ["extended-reading", "text-evidence"],
    support: ["bridge", "stretch"],
    minutes: 20,
  },
  mentor: {
    domains: ["Reading", "Writing"],
    klu: ["Inform", "Explain", "Argue"],
    skills: ["mentor-text", "text-structure"],
    support: ["bridge", "stretch"],
    minutes: 20,
  },
  writing: {
    domains: ["Writing"],
    klu: ["Narrate", "Inform"],
    skills: ["sentence-writing", "self-checking"],
    support: ["build", "bridge"],
    minutes: 15,
  },
  sentences: {
    domains: ["Writing"],
    klu: ["Inform", "Explain"],
    skills: ["sentence-combining", "sentence-expansion", "because-but-so"],
    support: ["build", "bridge", "stretch"],
    minutes: 10,
  },
  scaffold: {
    domains: ["Writing"],
    klu: ["Inform", "Explain"],
    skills: ["sentence-frames", "word-banks"],
    support: ["build"],
    minutes: 15,
  },
  write: {
    domains: ["Writing"],
    klu: ["Explain", "Argue", "Inform"],
    skills: ["plan-draft-revise", "revision"],
    support: ["bridge", "stretch"],
    minutes: 25,
  },
  evidence: {
    domains: ["Writing", "Reading"],
    klu: ["Explain", "Argue"],
    skills: ["evidence-based-writing", "text-evidence"],
    support: ["bridge", "stretch"],
    minutes: 20,
  },
  "book-studio": {
    domains: ["Writing", "Reading", "Speaking"],
    klu: ["Narrate", "Inform"],
    skills: ["authoring", "read-aloud", "revision"],
    support: ["build", "bridge", "stretch"],
    minutes: 30,
  },
  twr: {
    domains: ["Writing"],
    klu: ["Inform", "Explain", "Argue"],
    skills: ["sentence-expansion", "because-but-so", "sentence-combining", "appositives"],
    support: ["build", "bridge", "stretch"],
    minutes: 15,
  },
  vocabulary: {
    domains: ["Reading", "Writing", "Speaking", "Listening"],
    klu: [],
    skills: ["academic-vocabulary", "vocabulary-in-context"],
    support: ["build", "bridge"],
    minutes: 10,
  },
  flashcards: {
    domains: ["Reading", "Speaking"],
    klu: [],
    skills: ["academic-vocabulary", "partner-talk"],
    support: ["build"],
    minutes: 10,
  },
  wordlab: {
    domains: ["Reading", "Writing"],
    klu: [],
    skills: ["word-families", "vocabulary-in-context"],
    support: ["bridge", "stretch"],
    minutes: 15,
  },
  "math-literacy": {
    domains: ["Reading", "Writing", "Speaking", "Listening"],
    klu: ["Explain", "Inform"],
    skills: ["math-language", "academic-vocabulary", "explaining-reasoning"],
    support: ["build", "bridge", "stretch"],
    minutes: 15,
    curriculum: ["mathematics"],
  },
  "prep:notes": {
    domains: ["Listening"],
    klu: ["Inform"],
    skills: ["note-taking", "key-details"],
    support: ["bridge", "stretch"],
    minutes: 15,
  },
  "prep:data-talk": {
    domains: ["Writing", "Speaking"],
    klu: ["Inform", "Explain"],
    skills: ["describing-data", "evidence-based-explanation"],
    support: ["bridge", "stretch"],
    minutes: 15,
  },
  "prep:raters-eye": {
    domains: ["Speaking"],
    klu: ["Explain", "Argue"],
    skills: ["self-assessment", "oral-explanation"],
    support: ["stretch"],
    minutes: 15,
  },
  "prep:word-meanings": {
    domains: ["Reading"],
    klu: [],
    skills: ["word-meaning-in-context", "academic-vocabulary"],
    support: ["bridge", "stretch"],
    minutes: 10,
  },
  "prep:text-structures": {
    domains: ["Reading"],
    klu: ["Inform", "Explain", "Argue"],
    skills: ["text-structure"],
    support: ["bridge", "stretch"],
    minutes: 15,
  },
  "prep:task-words": {
    domains: ["Writing", "Reading"],
    klu: ["Explain", "Argue"],
    skills: ["task-words", "evidence-based-writing"],
    support: ["bridge", "stretch"],
    minutes: 15,
  },
  "prep:extempore-speak": {
    domains: ["Speaking"],
    klu: ["Explain", "Argue"],
    skills: ["oral-rehearsal", "oral-explanation"],
    support: ["stretch"],
    minutes: 10,
  },
});

const prepOf = (id) =>
  id.startsWith("prep:") ? PREP_SKILL_LIST.find((p) => p.slug === id.slice(5)) : null;
const titleOf = (t) => (Array.isArray(t) ? t[0] : t) || "";

/** The full canonical record for one id, or null when the page no longer exists. */
export function resourceById(id) {
  const tags = RESOURCE_TAGS[id];
  if (!tags) return null;
  const prep = prepOf(id);
  if (id.startsWith("prep:")) {
    if (!prep) return null;
    return {
      id,
      source: "access-prep",
      title: prep.title,
      bands: prep.bands || ["3-5", "6-8"],
      href: `${BASE}/access-prep/${prep.slug}`,
      ...tags,
      curriculum: tags.curriculum || [],
    };
  }
  const d = DEST_BY_ID[id];
  if (!d) return null;
  const href = d.href.startsWith("/") ? d.href : `${BASE}/${d.href}`;
  return {
    id,
    source: "language-page",
    title: titleOf(d.title),
    bands: d.bands || ALL_BANDS,
    href,
    ...tags,
    curriculum: tags.curriculum || [],
  };
}

export const allResources = () => Object.keys(RESOURCE_TAGS).map(resourceById).filter(Boolean);

/** Ids tagged here that no longer exist in the site map or prep list (an empty list is the healthy state). */
export const missingResourceIds = () =>
  Object.keys(RESOURCE_TAGS).filter((id) => !resourceById(id));

/**
 * Real resources that match a need. Every filter is optional; `skill` and `klu` narrow when given.
 * Returns records with a deep link carrying only the grade band, ranked by number of matching tags.
 */
export function findResources({
  domain = null,
  grade = null,
  band = null,
  klu = null,
  skill = null,
  support = null,
  max = 6,
} = {}) {
  const b = band || (grade == null ? null : bandForGrade(grade));
  return allResources()
    .filter(
      (r) =>
        (!domain || r.domains.includes(domain)) &&
        (!b || r.bands.includes(b)) &&
        (!klu || r.klu.includes(klu)) &&
        (!skill || r.skills.includes(skill)) &&
        (!support || r.support.includes(support)),
    )
    .map((r) => ({
      ...r,
      href: b ? `${r.href}${r.href.includes("?") ? "&" : "?"}grades=${b}` : r.href,
      score:
        (domain && r.domains[0] === domain ? 1 : 0) +
        (skill ? 2 : 0) +
        (klu && r.klu[0] === klu ? 1 : 0),
    }))
    .sort((a, b2) => b2.score - a.score || a.minutes - b2.minutes || a.id.localeCompare(b2.id))
    .slice(0, max);
}

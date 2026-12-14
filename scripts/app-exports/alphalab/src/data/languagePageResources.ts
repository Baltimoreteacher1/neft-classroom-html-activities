import type { GradeBand } from '../types/research';

export type ResourceDomain =
  | 'Listening'
  | 'Speaking'
  | 'Reading'
  | 'Writing'
  | 'Vocabulary'
  | 'All';

export interface LanguagePageResourceItem {
  id: string;
  title: string;
  section: 'ACCESS Practice Lab' | 'Teacher Hub' | 'Language Studios' | 'ESOL Bridges';
  href: string;
  domains: ResourceDomain[];
  gradeBands: GradeBand[];
  timeLabel: string;
  summary: string;
  teacherMove: string;
}

export const LANGUAGE_PAGE_RESOURCES: LanguagePageResourceItem[] = [
  {
    id: 'res-access-lab-home',
    title: 'ACCESS Practice Lab — Domain Pathways',
    section: 'ACCESS Practice Lab',
    href: '/access-practice-lab/',
    domains: ['Listening', 'Speaking', 'Reading', 'Writing', 'All'],
    gradeBands: ['K-2', '3-5', '6-8', '9-12'],
    timeLabel: '10–20 min',
    summary: 'Self-paced, scaffolded ACCESS-aligned practice across all four WIDA domains with zero student login friction.',
    teacherMove: 'Assign the target domain pathway for independent station work or warm-up retrieval.',
  },
  {
    id: 'res-language-studios',
    title: 'Language Studios — Domain-Specific Immersion',
    section: 'Language Studios',
    href: '/access-practice-lab/language-studios.html',
    domains: ['Speaking', 'Writing', 'Reading', 'Listening'],
    gradeBands: ['3-5', '6-8', '9-12'],
    timeLabel: '15–25 min',
    summary: 'Focused studio rooms with modeled academic frames, sentence builders, and structured discourse prompts.',
    teacherMove: 'Project a studio prompt for whole-class modeling before releasing students to pairs.',
  },
  {
    id: 'res-living-evidence',
    title: 'Living Evidence Worlds — Text Evidence & Writing',
    section: 'ACCESS Practice Lab',
    href: '/access-practice-lab/living-evidence/',
    domains: ['Reading', 'Writing'],
    gradeBands: ['3-5', '6-8', '9-12'],
    timeLabel: '20–30 min',
    summary: 'Interactive evidence-gathering worlds that bridge close reading into structured academic writing.',
    teacherMove: 'Use during small-group guided reading to practice citing text evidence with Because/But/So frames.',
  },
  {
    id: 'res-audio-practice',
    title: 'Audio & Oral Rehearsal Studio',
    section: 'ACCESS Practice Lab',
    href: '/access-practice-lab/audio-practice/',
    domains: ['Listening', 'Speaking'],
    gradeBands: ['K-2', '3-5', '6-8', '9-12'],
    timeLabel: '10–15 min',
    summary: 'Targeted listening comprehension and low-anxiety oral rehearsal with playback and speaking prompts.',
    teacherMove: 'Run as a 10-minute oral rehearsal routine before students draft written responses.',
  },
  {
    id: 'res-today-kit',
    title: "Today's Lesson Kit — Frames, Word Cards & Student Link",
    section: 'Teacher Hub',
    href: '/access-teacher/classroom/',
    domains: ['Listening', 'Speaking', 'Reading', 'Writing', 'Vocabulary', 'All'],
    gradeBands: ['K-2', '3-5', '6-8', '9-12'],
    timeLabel: '5 min prep',
    summary: 'Instant classroom kit generator with printable/projectable sentence frames, vocabulary cards, and a student link.',
    teacherMove: 'Generate today’s frames and word cards in 60 seconds right before small-group instruction.',
  },
  {
    id: 'res-vocab-scrambler',
    title: 'Academic Vocabulary Scrambler & Retrieval',
    section: 'ESOL Bridges',
    href: '/esol-vocab-scrambler/',
    domains: ['Vocabulary', 'Reading', 'Writing'],
    gradeBands: ['3-5', '6-8', '9-12'],
    timeLabel: '8–12 min',
    summary: 'Spaced-retrieval Tier-2 academic vocabulary practice built for rapid classroom warm-ups.',
    teacherMove: 'Use 3×/week as a 5-minute bell-ringer to build automaticity with transition and content words.',
  },
  {
    id: 'res-esol-rw',
    title: 'ESOL Reading & Writing Workshop',
    section: 'ESOL Bridges',
    href: '/esol-reading-writing/',
    domains: ['Reading', 'Writing'],
    gradeBands: ['3-5', '6-8', '9-12'],
    timeLabel: '15–25 min',
    summary: 'Structured reading passages paired with sentence-expansion and paragraph-building scaffolds.',
    teacherMove: 'Pair with a Single-Paragraph Outline (SPO) conference for Developing/Expanding writers.',
  },
  {
    id: 'res-practice-arcade',
    title: 'Practice Arcade — Fluency & Language Games',
    section: 'ACCESS Practice Lab',
    href: '/access-practice-lab/arcade/',
    domains: ['Vocabulary', 'Reading', 'Listening', 'All'],
    gradeBands: ['K-2', '3-5', '6-8'],
    timeLabel: '10–15 min',
    summary: 'No-timer, low-stress interactive language games that reinforce academic syntax and vocabulary.',
    teacherMove: 'Use as an independent rotation station while leading a targeted teacher table.',
  },
  {
    id: 'res-teacher-maker',
    title: 'Printable & Activity Maker',
    section: 'Teacher Hub',
    href: '/access-teacher/maker/',
    domains: ['Reading', 'Writing', 'Speaking', 'Listening', 'All'],
    gradeBands: ['K-2', '3-5', '6-8', '9-12'],
    timeLabel: '5–10 min prep',
    summary: 'Build custom printable packets and classroom activities aligned to WIDA domains.',
    teacherMove: 'Export a take-home or small-group packet matched to this week’s focus domain.',
  },
  {
    id: 'res-wida-data-studio',
    title: 'WIDA Data Studio — Local Class Analytics',
    section: 'Teacher Hub',
    href: '/access-teacher/predictive/',
    domains: ['All'],
    gradeBands: ['K-2', '3-5', '6-8', '9-12'],
    timeLabel: 'Planning',
    summary: 'Import your real class ACCESS score reports 100% locally in your browser to group students and plan.',
    teacherMove: 'Switch here whenever you are ready to analyze your actual roster without uploading any student data.',
  },
  {
    id: 'res-mstar',
    title: 'MSTAR Predictions & Planning Lab',
    section: 'Teacher Hub',
    href: '/access-teacher/predictive/mstar/',
    domains: ['Reading', 'Writing', 'All'],
    gradeBands: ['3-5', '6-8', '9-12'],
    timeLabel: 'Planning',
    summary: 'Map Maryland state assessment language demands to daily instructional routines.',
    teacherMove: 'Cross-check ELA, Math, and Science language demands for upcoming benchmark units.',
  },
];

export function resolveResourceHref(routeHint: string, targetDomain?: string): string {
  const d = (targetDomain || '').toLowerCase();
  if (routeHint.includes('writing') || d.includes('writing')) {
    return '/access-practice-lab/living-evidence/';
  }
  if (routeHint.includes('speaking') || routeHint.includes('listening') || d.includes('speaking') || d.includes('listening')) {
    return '/access-practice-lab/audio-practice/';
  }
  if (routeHint.includes('reading') || d.includes('reading')) {
    return '/esol-reading-writing/';
  }
  if (routeHint.includes('vocabulary') || routeHint.includes('curriculum-bridges')) {
    return '/esol-vocab-scrambler/';
  }
  if (routeHint.includes('teacher-hub') || routeHint.includes('progress-monitoring')) {
    return '/access-teacher/classroom/';
  }
  if (routeHint.includes('access-practice-lab')) {
    return '/access-practice-lab/';
  }
  return '/access-teacher/';
}

export function getResourcesForDomainAndBand(
  domain: string,
  gradeBand: GradeBand,
): LanguagePageResourceItem[] {
  const normalized = domain.toLowerCase();
  return [...LANGUAGE_PAGE_RESOURCES]
    .sort((a, b) => {
      const aDomainMatch = a.domains.some((d) => normalized.includes(d.toLowerCase())) ? 2 : a.domains.includes('All') ? 1 : 0;
      const bDomainMatch = b.domains.some((d) => normalized.includes(d.toLowerCase())) ? 2 : b.domains.includes('All') ? 1 : 0;
      const aBandMatch = a.gradeBands.includes(gradeBand) ? 1 : 0;
      const bBandMatch = b.gradeBands.includes(gradeBand) ? 1 : 0;
      return bDomainMatch + bBandMatch - (aDomainMatch + aBandMatch);
    });
}

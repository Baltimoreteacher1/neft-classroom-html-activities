import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  Layers,
  Maximize2,
  Printer,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { GradeBand, StudentForecastBundle } from '../types/research';
import { getResourcesForDomainAndBand } from '../data/languagePageResources';
import { DOMAIN_VOCAB_BANKS, type DomainKey } from '../data/teachingContent';

type ProficiencyTier = 'entering_emerging' | 'developing' | 'expanding_bridging';
type BlockLength = '15' | '30' | '45';

interface LessonPlannerViewProps {
  forecast: StudentForecastBundle;
  initialDomain?: DomainKey;
}

const DOMAIN_META: Record<
  DomainKey,
  { badgeBg: string; badgeText: string; border: string; accent: string; label: string }
> = {
  Listening: {
    badgeBg: 'bg-[#e6f6f6]',
    badgeText: 'text-[#0f8b8d]',
    border: 'border-[#0f8b8d]',
    accent: '#0f8b8d',
    label: 'Listening Comprehension',
  },
  Speaking: {
    badgeBg: 'bg-[#fef3c7]',
    badgeText: 'text-[#b45309]',
    border: 'border-[#b45309]',
    accent: '#b45309',
    label: 'Academic Speaking',
  },
  Reading: {
    badgeBg: 'bg-[#eff6ff]',
    badgeText: 'text-[#1d4ed8]',
    border: 'border-[#1d4ed8]',
    accent: '#1d4ed8',
    label: 'Close Reading & Text Evidence',
  },
  Writing: {
    badgeBg: 'bg-[#fff1ed]',
    badgeText: 'text-[#c2410c]',
    border: 'border-[#c2410c]',
    accent: '#c2410c',
    label: 'Academic Writing & Syntax',
  },
};

const QUICK_TOPICS = [
  'Ecosystems & Energy Flow',
  'Ratios, Rates & Proportions',
  'Primary Source Arguments',
  'Character Motivation & Theme',
];

function inferTier(score: number): ProficiencyTier {
  if (score < 2.5) return 'entering_emerging';
  if (score < 4.0) return 'developing';
  return 'expanding_bridging';
}

const TIER_LABELS: Record<ProficiencyTier, string> = {
  entering_emerging: 'Levels 1.0–2.4 (Extra Support)',
  developing: 'Levels 2.5–3.9 (Developing)',
  expanding_bridging: 'Levels 4.0+ (Challenge / Bridging)',
};

export const LessonPlannerView: React.FC<LessonPlannerViewProps> = ({
  forecast,
  initialDomain,
}) => {
  const defaultDomain: DomainKey = useMemo(() => {
    if (initialDomain) return initialDomain;
    const primary = forecast.domainPredictions.find(
      (d) =>
        d.priorityLevel === 'Primary Focus' &&
        (d.domain === 'Listening' || d.domain === 'Speaking' || d.domain === 'Reading' || d.domain === 'Writing'),
    );
    return (primary?.domain as DomainKey) || 'Writing';
  }, [forecast, initialDomain]);

  const [targetDomain, setTargetDomain] = useState<DomainKey>(defaultDomain);
  const domainScore =
    forecast.domainPredictions.find((d) => d.domain === targetDomain)?.currentScore ?? 3.0;

  const [tier, setTier] = useState<ProficiencyTier>(() => inferTier(domainScore));
  const [gradeBand, setGradeBand] = useState<GradeBand>(forecast.student.gradeBand);
  const [blockLength, setBlockLength] = useState<BlockLength>('30');
  const [topic, setTopic] = useState<string>('Ecosystems & Energy Flow');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkedFades, setCheckedFades] = useState<Record<string, boolean>>({});
  const [projectorOpen, setProjectorOpen] = useState(false);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const vocabBank = DOMAIN_VOCAB_BANKS[targetDomain];

  const languageObjective = useMemo(() => {
    const cleanTopic = topic.trim() || 'the grade-level unit text';
    const functionByDomain: Record<DomainKey, string> = {
      Listening: `identify key claims and supporting details from an oral explanation about ${cleanTopic}`,
      Speaking: `orally justify a claim about ${cleanTopic} using precise Tier-2 academic vocabulary`,
      Reading: `cite relevant text evidence from a grade-level passage on ${cleanTopic}`,
      Writing: `compose a structured explanation about ${cleanTopic} using complex sentences`,
    };
    const supportByTier: Record<ProficiencyTier, string> = {
      entering_emerging: 'using an illustrated word bank, partner rehearsal, and modeled sentence starters.',
      developing: 'using a Because/But/So transition bank and a guided graphic organizer.',
      expanding_bridging: 'using a Single-Paragraph Outline (SPO) and a self-editing precision checklist.',
    };
    return `Students will ${functionByDomain[targetDomain]} ${supportByTier[tier]}`;
  }, [targetDomain, tier, topic]);

  const twrFrames = useMemo(() => {
    const cleanTopic = topic.trim() || 'this topic';
    return [
      {
        id: 'twr-bbs',
        name: 'Because / But / So (Causal & Contrastive Reasoning)',
        purpose: 'Deepens comprehension and forces three distinct syntactic relationships on the same content.',
        prompt:
          tier === 'entering_emerging'
            ? `Model orally first, then complete with word bank:\n• In ${cleanTopic}, ___ happened because ___.\n• ___ is important, but ___.\n• ___, so ___.`
            : `Complete all three stems using evidence from ${cleanTopic}:\n• [Claim about ${cleanTopic}] because [cause/evidence].\n• [Claim about ${cleanTopic}], but [counterpoint or constraint].\n• [Claim about ${cleanTopic}], so [consequence or implication].`,
      },
      {
        id: 'twr-app',
        name: 'Sentence Expansion & Appositives',
        purpose: 'Builds compact academic noun phrases tested heavily in WIDA Reading & Writing and state ELA/Science.',
        prompt:
          tier === 'expanding_bridging'
            ? `Expand the kernel sentence by adding an appositive and a subordinating clause (Although / Since / While):\nKernel: "The pattern in ${cleanTopic} changed."\nExpanded: "___, [appositive], ___ because ___."`
            : `Answer who/what, where, and why to expand the kernel sentence about ${cleanTopic}:\nKernel: "The system changed."\nWho/What? ___  Where? ___  Why? ___\nFull sentence: "___."`,
      },
      {
        id: 'twr-spo',
        name: 'Single-Paragraph Outline (SPO) + Oral Rehearsal',
        purpose: 'Separates planning from drafting so multilingual learners hold grade-level ideas without cognitive overload.',
        prompt: `T.S. (Topic Sentence): _________________________________________\n1. Evidence / Detail: ___________________________________________\n2. Evidence / Detail: ___________________________________________\n3. Elaboration / Connection: ____________________________________\nC.S. (Concluding Sentence): _____________________________________`,
      },
    ];
  }, [tier, topic]);

  const threeTierScaffolds = useMemo(() => {
    const cleanTopic = topic.trim() || 'the unit text';
    return [
      {
        tier: 'Extra Support (1.0–2.4)',
        badge: 'bg-[#fff1ed] text-[#c2410c]',
        focus: 'Oral rehearsal + visual anchors',
        move: `Pre-teach 3 Tier-2 terms with visuals. Partner-rehearse "${cleanTopic}" orally before completing starter stems with a word bank.`,
      },
      {
        tier: 'Developing (2.5–3.9)',
        badge: 'bg-[#eff6ff] text-[#1d4ed8]',
        focus: 'Structured transitions + SPO',
        move: `Require all 3 Because/But/So stems on ${cleanTopic}, then organize 2 text-evidence details into a Single-Paragraph Outline.`,
      },
      {
        tier: 'Challenge (4.0+)',
        badge: 'bg-[#e6f6f6] text-[#0f8b8d]',
        focus: 'Precision + independent transfer',
        move: `Draft an unassisted response on ${cleanTopic} using an appositive + subordinating conjunction, then self-edit with the precision checklist.`,
      },
    ];
  }, [topic]);

  const lessonFlow = useMemo(() => {
    if (blockLength === '15') {
      return [
        { phase: 'Warm-Up & Oral Retrieval', mins: '3 min', move: `Review 3 Tier-2 words for ${topic} with quick partner turn-and-talk.` },
        { phase: 'Modeled Language Move', mins: '4 min', move: `Teacher thinks aloud on one ${targetDomain} model using the target TWR frame.` },
        { phase: 'Guided Practice', mins: '6 min', move: `Students complete 1–2 scaffolded ${targetDomain} items in pairs with immediate feedback.` },
        { phase: 'Unassisted Micro-Check', mins: '2 min', move: 'One independent sentence or oral exit check without starter frames.' },
      ];
    }
    if (blockLength === '45') {
      return [
        { phase: 'Activate & Vocab Retrieval', mins: '7 min', move: `Spaced retrieval warm-up (Academic Vocab Scrambler) on 4–5 key terms for ${topic}.` },
        { phase: 'Explicit Modeling (I Do)', mins: '10 min', move: `Unpack the WIDA ${targetDomain} demand and model a complete Because/But/So or SPO example.` },
        { phase: 'Collaborative Studio (We Do)', mins: '15 min', move: `Small-group or station rotation using The Language Page ${targetDomain} studio with partner rehearsal.` },
        { phase: 'Independent Transfer (You Do)', mins: '10 min', move: 'Students produce an independent response with faded scaffolds (checklist only for Developing+).' },
        { phase: 'Self-Check & Progress Note', mins: '3 min', move: 'Students highlight one academic transition used and log readiness for scaffold fading.' },
      ];
    }
    return [
      { phase: 'Warm-Up & Vocab Retrieval', mins: '5 min', move: `Quick retrieval of 3–4 Tier-2 words tied to ${topic}.` },
      { phase: 'Modeled Strategy (I Do)', mins: '7 min', move: `Model the ${targetDomain} task and think aloud through one Writing Revolution frame.` },
      { phase: 'Guided Station / Small Group', mins: '12 min', move: `Students practice on The Language Page ${targetDomain} pathway with partner oral rehearsal.` },
      { phase: 'Independent Exit Transfer', mins: '6 min', move: 'Collect a 3-minute unassisted sample to check whether starter frames can fade next week.' },
    ];
  }, [blockLength, targetDomain, topic]);

  const fadeChecklist = [
    { id: 'fade-oral', label: 'Keep 60-second partner oral rehearsal before independent writing or speaking.' },
    { id: 'fade-text', label: 'Keep grade-level text complexity intact (simplify the scaffold, never the thinking).' },
    {
      id: 'fade-stems',
      label:
        tier === 'entering_emerging'
          ? 'Keep illustrated word bank + starter stems visible during guided practice.'
          : 'Fade full sentence starters to transition-word banks on familiar genres.',
    },
    { id: 'fade-check', label: 'Log one 5-minute unassisted check every 3 weeks to verify readiness to fade.' },
  ];

  const matchedResources = useMemo(
    () => getResourcesForDomainAndBand(targetDomain, gradeBand).slice(0, 6),
    [targetDomain, gradeBand],
  );

  const fullPlanText = useMemo(() => {
    const flowLines = lessonFlow.map((s) => `- ${s.phase} (${s.mins}): ${s.move}`).join('\n');
    const vocabLines = vocabBank.map((v) => `- ${v.term} (${v.partOfSpeech}): ${v.plainDefinition} | Frame: "${v.frame}"`).join('\n');
    const frameLines = twrFrames.map((f) => `### ${f.name}\n${f.prompt}`).join('\n\n');
    const resLines = matchedResources.map((r) => `- ${r.title} (${r.section}): https://thelanguagepage.com${r.href}`).join('\n');
    return [
      `THE LANGUAGE PAGE — LESSON & RESOURCE PLAN`,
      `Target Domain: ${targetDomain} | Grade Band: ${gradeBand} | Proficiency: ${TIER_LABELS[tier]} | Block: ${blockLength} min`,
      `Content Topic: ${topic}`,
      ``,
      `LANGUAGE OBJECTIVE`,
      languageObjective,
      ``,
      `TIER-2 ACADEMIC WORD BANK`,
      vocabLines,
      ``,
      `TIMED LESSON FLOW (${blockLength} MIN)`,
      flowLines,
      ``,
      `THE WRITING REVOLUTION FRAMES`,
      frameLines,
      ``,
      `MATCHED LANGUAGE PAGE RESOURCES`,
      resLines,
    ].join('\n');
  }, [blockLength, gradeBand, languageObjective, lessonFlow, matchedResources, targetDomain, tier, topic, twrFrames, vocabBank]);

  const meta = DOMAIN_META[targetDomain];

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Harbor Hero Banner */}
      <section className="rounded-2xl bg-[#17324d] text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1fa6a2]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Instructional Planning Studio · Ready for Class</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Lesson &amp; Resource Planner
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Pre-filled from <span className="font-semibold text-white">{forecast.student.displayLabel}</span>. Customize domain, tier, block length, and topic to generate a board-ready objective, Tier-2 word bank, 3-tier differentiation, and Writing Revolution frames.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setProjectorOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-bold text-[#0b2337] bg-[#1fa6a2] hover:bg-[#33bfb9] rounded-lg transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
              <span>Project on Board</span>
            </button>
            <button
              type="button"
              onClick={() => copyText('full-plan', fullPlanText)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/25 rounded-lg transition-colors cursor-pointer"
            >
              {copiedId === 'full-plan' ? (
                <Check className="w-4 h-4 text-[#1fa6a2]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copiedId === 'full-plan' ? 'Copied Plan!' : 'Copy Complete Plan'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/25 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </section>

      {/* Planner Controls Card */}
      <section className="no-print atlas-card rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="planner-domain" className="block text-xs font-bold text-[#17324d] mb-1.5">
              Target WIDA Domain
            </label>
            <select
              id="planner-domain"
              value={targetDomain}
              onChange={(e) => setTargetDomain(e.target.value as DomainKey)}
              className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-[#17324d] font-semibold"
            >
              <option value="Listening">Listening</option>
              <option value="Speaking">Speaking</option>
              <option value="Reading">Reading</option>
              <option value="Writing">Writing</option>
            </select>
          </div>

          <div>
            <label htmlFor="planner-tier" className="block text-xs font-bold text-[#17324d] mb-1.5">
              Primary Group Tier
            </label>
            <select
              id="planner-tier"
              value={tier}
              onChange={(e) => setTier(e.target.value as ProficiencyTier)}
              className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-[#17324d] font-semibold"
            >
              <option value="entering_emerging">1.0–2.4 (Extra Support)</option>
              <option value="developing">2.5–3.9 (Developing)</option>
              <option value="expanding_bridging">4.0+ (Challenge / Bridging)</option>
            </select>
          </div>

          <div>
            <label htmlFor="planner-band" className="block text-xs font-bold text-[#17324d] mb-1.5">
              Grade Band
            </label>
            <select
              id="planner-band"
              value={gradeBand}
              onChange={(e) => setGradeBand(e.target.value as GradeBand)}
              className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-[#17324d] font-semibold"
            >
              <option value="K-2">Grades K–2</option>
              <option value="3-5">Grades 3–5</option>
              <option value="6-8">Grades 6–8</option>
              <option value="9-12">Grades 9–12</option>
            </select>
          </div>

          <div>
            <label htmlFor="planner-block" className="block text-xs font-bold text-[#17324d] mb-1.5">
              Instructional Block
            </label>
            <select
              id="planner-block"
              value={blockLength}
              onChange={(e) => setBlockLength(e.target.value as BlockLength)}
              className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-[#17324d] font-semibold"
            >
              <option value="15">15-min Small-Group Micro-Lesson</option>
              <option value="30">30-min Station / Guided Block</option>
              <option value="45">45-min Co-Taught Content Block</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="planner-topic" className="block text-xs font-bold text-[#17324d]">
            Today&apos;s Content Topic or Unit Focus (updates Objective &amp; Frames live)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="planner-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Ratios & Unit Rates, Ecosystems, Civil Rights..."
              className="flex-1 h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-lg text-[#17324d]"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_TOPICS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTopic(preset)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    topic === preset
                      ? 'bg-[#17324d] text-white border-[#17324d]'
                      : 'bg-white text-[#17324d]/85 border-[#e2ddd2] hover:bg-[#f1ede3]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-6">
          {/* Posted Language Objective */}
          <div className={`atlas-card rounded-xl p-6 space-y-3 border-l-4 ${meta.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${meta.badgeBg} ${meta.badgeText}`}>
                {meta.label} · {TIER_LABELS[tier]}
              </span>
              <button
                type="button"
                onClick={() => copyText('obj', languageObjective)}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#17324d] bg-[#f1ede3] hover:bg-[#e7e1d3] rounded-md transition-colors cursor-pointer"
              >
                {copiedId === 'obj' ? <Check className="w-3.5 h-3.5 text-[#0f8b8d]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'obj' ? 'Copied' : 'Copy Objective'}</span>
              </button>
            </div>
            <h2 className="text-base font-bold text-[#17324d]">Today&apos;s Posted Language Objective</h2>
            <p className="text-base text-[#17324d] leading-relaxed font-medium bg-white border border-[#e2ddd2] rounded-lg p-4">
              {languageObjective}
            </p>
          </div>

          {/* 3-Tier Small-Group Differentiation */}
          <div className="atlas-card rounded-xl p-6 space-y-4 print-break-inside-avoid">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#17324d]" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-[#17324d]">3-Tier Small-Group Differentiation</h2>
                <p className="text-xs text-slate-600">Keep the same grade-level topic across tables while tuning language supports.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {threeTierScaffolds.map((item) => (
                <div key={item.tier} className="bg-white border border-[#e2ddd2] rounded-lg p-4 space-y-2">
                  <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${item.badge}`}>
                    {item.tier}
                  </span>
                  <div className="text-xs font-bold text-[#17324d]">{item.focus}</div>
                  <p className="text-xs text-slate-700 leading-relaxed">{item.move}</p>
                </div>
              ))}
            </div>
          </div>

          {/* The Writing Revolution Frame Bank */}
          <div className="atlas-card rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#17324d]">
                  The Writing Revolution (TWR) Ready-to-Use Frames
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Copy any frame directly into your slide deck, Google Doc, or Today&apos;s Lesson Kit.
                </p>
              </div>
              <Layers className="w-5 h-5 text-[#17324d]/60 shrink-0" aria-hidden="true" />
            </div>

            <div className="space-y-4">
              {twrFrames.map((frame) => (
                <article key={frame.id} className="bg-white border border-[#e2ddd2] rounded-lg p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#17324d]">{frame.name}</h3>
                    <button
                      type="button"
                      onClick={() => copyText(frame.id, frame.prompt)}
                      className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#1d4ed8] bg-[#eff6ff] hover:bg-[#dbeafe] rounded-md transition-colors cursor-pointer"
                    >
                      {copiedId === frame.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === frame.id ? 'Copied!' : 'Copy Frame'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-600">{frame.purpose}</p>
                  <pre className="text-xs sm:text-sm font-mono whitespace-pre-wrap bg-[#f8f6f1] border border-[#e2ddd2] rounded-md p-3 text-[#17324d] leading-relaxed">
                    {frame.prompt}
                  </pre>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Tier-2 Word Bank + Pacing Guide + Fading Checklist */}
        <aside className="lg:col-span-5 space-y-6">
          {/* Tier-2 Academic Word Bank */}
          <div className="atlas-card rounded-xl p-6 space-y-4 print-break-inside-avoid">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#1d4ed8]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#17324d]">
                  Tier-2 Word Bank ({targetDomain})
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    'vocab-bank',
                    vocabBank.map((v) => `${v.term} (${v.partOfSpeech}): ${v.plainDefinition} — "${v.frame}"`).join('\n'),
                  )
                }
                className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1d4ed8] bg-[#eff6ff] hover:bg-[#dbeafe] rounded-md cursor-pointer"
              >
                {copiedId === 'vocab-bank' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'vocab-bank' ? 'Copied!' : 'Copy All'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {vocabBank.map((v) => (
                <div key={v.term} className="bg-white border border-[#e2ddd2] rounded-lg p-3 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#17324d]">{v.term}</span>
                    <span className="text-[11px] font-mono text-slate-500">{v.partOfSpeech}</span>
                  </div>
                  <p className="text-xs text-slate-600">{v.plainDefinition}</p>
                  <p className="text-xs font-medium text-[#1d4ed8] italic">&ldquo;{v.frame}&rdquo;</p>
                </div>
              ))}
            </div>
          </div>

          {/* Timed Pacing Guide */}
          <div className="atlas-card rounded-xl p-6 space-y-4 print-break-inside-avoid">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#17324d]">
                {blockLength}-Minute Pacing Guide
              </h2>
              <Clock className="w-5 h-5 text-[#0f8b8d]" aria-hidden="true" />
            </div>

            <ol className="space-y-3">
              {lessonFlow.map((step, idx) => (
                <li key={step.phase} className="bg-white border border-[#e2ddd2] rounded-lg p-3.5 flex gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#17324d] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#17324d]">{step.phase}</span>
                      <span className="text-xs font-mono font-semibold text-[#0f8b8d] bg-[#e6f6f6] px-2 py-0.5 rounded">
                        {step.mins}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{step.move}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Scaffold Fading Checklist */}
          <div className="atlas-card rounded-xl p-6 space-y-3 print-break-inside-avoid">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-[#b45309]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#17324d]">
                Scaffold Fading &amp; Quality Check
              </h2>
            </div>
            <ul className="space-y-2.5 pt-1">
              {fadeChecklist.map((item) => {
                const checked = Boolean(checkedFades[item.id]);
                return (
                  <li key={item.id}>
                    <label className="flex items-start gap-2.5 text-sm text-[#17324d] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedFades((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-[#17324d]"
                      />
                      <span className={checked ? 'line-through text-slate-500' : 'text-slate-800'}>
                        {item.label}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>

      {/* Matched Live Language Page Resources */}
      <section className="atlas-card rounded-xl p-6 space-y-4 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#17324d]">
              Matched Language Page Tools &amp; Student Activities
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Ranked for <span className="font-semibold text-[#17324d]">{targetDomain}</span> in Grades{' '}
              <span className="font-semibold text-[#17324d]">{gradeBand}</span>. Every link opens a live tool on The Language Page.
            </p>
          </div>
          <a
            href="/access-practice-lab/search?for=teacher"
            className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline whitespace-nowrap"
          >
            <span>Browse all teacher resources</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {matchedResources.map((res) => (
            <a
              key={res.id}
              href={res.href}
              className="group bg-white border border-[#e2ddd2] hover:border-[#17324d] rounded-xl p-4 flex flex-col justify-between gap-3 transition-all hover:shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0f8b8d]">{res.section}</span>
                  <span className="font-mono text-slate-500">{res.timeLabel}</span>
                </div>
                <h3 className="text-sm font-bold text-[#17324d] group-hover:text-[#1d4ed8] transition-colors flex items-start justify-between gap-2">
                  <span>{res.title}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0 mt-0.5 text-slate-400 group-hover:text-[#1d4ed8]" aria-hidden="true" />
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{res.summary}</p>
              </div>
              <div className="pt-2 border-t border-[#f1ede3] text-xs text-[#17324d]/85">
                <span className="font-semibold">Classroom move:</span> {res.teacherMove}
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Classroom Board Projection Modal */}
      {projectorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="projector-title"
          className="no-print fixed inset-0 z-50 bg-[#17324d] text-white overflow-y-auto p-6 sm:p-10 flex flex-col justify-between gap-8"
        >
          <div className="max-w-5xl mx-auto w-full space-y-8">
            <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#1fa6a2]">
                  The Language Page · Classroom Board View · {targetDomain}
                </div>
                <h2 id="projector-title" className="text-2xl sm:text-3xl font-bold mt-1">
                  {topic}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProjectorOpen(false)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-white/15 hover:bg-white/25 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close Board</span>
              </button>
            </div>

            <div className="bg-white/10 border border-white/20 rounded-2xl p-6 sm:p-8 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#f2c15b]">
                Today&apos;s Language Goal
              </div>
              <p className="text-xl sm:text-2xl font-semibold leading-snug text-white">
                {languageObjective}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-[#fffdf8] text-[#17324d] rounded-2xl p-6 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#c2410c]">
                  Sentence &amp; Writing Frame
                </div>
                <h3 className="text-lg font-bold">{twrFrames[0].name}</h3>
                <pre className="text-base sm:text-lg font-mono whitespace-pre-wrap leading-relaxed bg-[#f8f6f1] border border-[#e2ddd2] rounded-xl p-4">
                  {twrFrames[0].prompt}
                </pre>
              </div>

              <div className="lg:col-span-5 bg-[#fffdf8] text-[#17324d] rounded-2xl p-6 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#0f8b8d]">
                  Power Words to Use Today
                </div>
                <ul className="space-y-2.5">
                  {vocabBank.slice(0, 4).map((v) => (
                    <li key={v.term} className="border-b border-[#e2ddd2] pb-2 last:border-0">
                      <div className="text-base font-bold text-[#17324d]">{v.term}</div>
                      <div className="text-xs text-slate-600">{v.plainDefinition}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

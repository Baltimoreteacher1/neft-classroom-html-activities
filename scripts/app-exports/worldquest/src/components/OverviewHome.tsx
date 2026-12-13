import { ArrowRight, BookOpen, Compass, PenTool, Users, Layers } from 'lucide-react';
import { SITE_ASSETS } from '../data/assets';
import { GRADE_BANDS, type GradeBand } from '../data/museumAndTwrData';
import { ResilientImage } from './ResilientImage';
import type { MuseumLabId } from './LanguageMuseum';

export type AppSection = 'overview' | 'museum' | 'twr' | 'teacher' | 'family';

interface OverviewHomeProps {
  gradeBand: GradeBand;
  onGradeBandChange: (band: GradeBand) => void;
  onNavigate: (section: AppSection, lab?: MuseumLabId) => void;
}

export function OverviewHome({
  gradeBand,
  onGradeBandChange,
  onNavigate,
}: OverviewHomeProps) {
  return (
    <div className="space-y-20 pb-20">
      {/* 1. Balanced 2-Column Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div className="space-y-6">
              <p className="text-sm font-medium text-sky-700">
                K–8 Multilingual Learning Atelier · WIDA-Aligned &amp; TWR-Powered
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-[1.1] text-balance">
                Where Academic Language, Writing Craft, and Family Voices Thrive Together
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Built for multilingual learners, content-area teachers, ESOL specialists, and families. Step into interactive museum exhibits, master The Writing Revolution strategies, bridge core curricula, and spark joyful home-language conversations.
              </p>
            </div>

            <div className="mt-8 space-y-6">
              {/* Grade Band Quick Selector */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  Personalize activities for your grade band
                </p>
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
                  {GRADE_BANDS.map((band) => (
                    <button
                      key={band}
                      type="button"
                      onClick={() => onGradeBandChange(band)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        gradeBand === band
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Grades {band}
                    </button>
                  ))}
                </div>
              </div>

              {/* Single Dominant Primary CTA + Secondary Text Link */}
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => onNavigate('museum', 'flashlight')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Enter The Language Museum
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('twr')}
                  className="text-sm font-semibold text-slate-800 hover:text-sky-700 underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  Open TWR Writing Studio
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ResilientImage
              src={SITE_ASSETS.heroAtelier.src}
              alt={SITE_ASSETS.heroAtelier.alt}
              fallbackTitle={SITE_ASSETS.heroAtelier.caption}
              containerClassName="w-full h-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width 4-Column Platform Coverage Strip Below Hero Split */}
        <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">5 Exhibits</p>
            <p className="text-sm text-slate-600 mt-1">
              Flashlight Tour, Harbor Clues, Syntax Conservatory, Sound Signal, Word Machine
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">4 TWR Labs</p>
            <p className="text-sm text-slate-600 mt-1">
              Because/But/So, Sentence Expansion, Appositives &amp; Combining, SPO Builder
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">4 Core Bridges</p>
            <p className="text-sm text-slate-600 mt-1">
              Wit &amp; Wisdom ELA, Reveal Math, IQWST Science, and C3 Social Studies scaffolds
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">5 Languages</p>
            <p className="text-sm text-slate-600 mt-1">
              Asset-based Family Corner in English, Spanish, French, Haitian Creole &amp; Arabic
            </p>
          </div>
        </div>
      </section>

      {/* 2. Four Flagship Studios (Asymmetric Editorial Index) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">Four Integrated Studios</p>
            <h2 className="font-display text-3xl font-semibold text-slate-900 tracking-tight text-balance">
              Every Role in a Child’s Language Journey, Elevated
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            Each studio opens immediately into interactive practice—no logins blocking students, no static worksheets without guidance.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Card 1: Language Museum */}
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <ResilientImage
              src={SITE_ASSETS.lightAndMotion.src}
              alt={SITE_ASSETS.lightAndMotion.alt}
              fallbackTitle="The Language Museum"
              containerClassName="aspect-[16/9] w-full bg-slate-100"
              className="w-full h-full object-cover"
            />
            <div className="p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs text-slate-500">
                  01. Student Discovery · Listening, Speaking, Reading &amp; Morphology
                </p>
                <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1.5">
                  The Language Museum
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Sweep a museum flashlight across an oil painting to gather Tier 2 vocabulary, investigate Harbor Research Station clues, grow botanical sentences, record spoken summaries, and engineer Latin/Greek words.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('museum', 'flashlight')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" />
                  Launch Museum
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('museum', 'greenhouse')}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                >
                  Syntax Conservatory
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('museum', 'sound')}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                >
                  Speaking Booth
                </button>
              </div>
            </div>
          </article>

          {/* Card 2: TWR Studio */}
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <ResilientImage
              src={SITE_ASSETS.greenhouseSyntax.src}
              alt={SITE_ASSETS.greenhouseSyntax.alt}
              fallbackTitle="The Writing Revolution Studio"
              containerClassName="aspect-[16/9] w-full bg-slate-100"
              className="w-full h-full object-cover"
            />
            <div className="p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs text-slate-500">
                  02. Hochman Method · Sentence Craft to Structured Paragraphs
                </p>
                <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1.5">
                  TWR Writing &amp; Learning Studio
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Build deep content mastery through explicit writing craft: real-time Because / But / So diagnostics, Kernel Sentence Expansion, Appositive &amp; Subordinating Combiners, and printable Single-Paragraph Outlines (SPO).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('twr')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
                >
                  <PenTool className="w-4 h-4" />
                  Open TWR Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs text-slate-500">ELA · Math · Science · Social Studies</span>
              </div>
            </div>
          </article>

          {/* Card 3: Content-Teacher ESOL Bridge */}
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <ResilientImage
              src={SITE_ASSETS.harborClues.src}
              alt={SITE_ASSETS.harborClues.alt}
              fallbackTitle="Content-Teacher ESOL Bridge"
              containerClassName="aspect-[16/9] w-full bg-slate-100"
              className="w-full h-full object-cover"
            />
            <div className="p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs text-slate-500">
                  03. Educator Co-Planning · WIDA Key Language Uses &amp; ELD Tiers
                </p>
                <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1.5">
                  Content-Teacher ESOL Bridge
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Turn core lessons from Wit &amp; Wisdom, Reveal Math, IQWST, and Social Studies into differentiated, printable ESOL lesson kits with paired Language Objectives, 3-tier sentence frames, co-teaching routines, and 5-language cognate tables.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('teacher')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
                >
                  <Layers className="w-4 h-4" />
                  Build a Lesson Kit
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs text-slate-500">Print-ready · Save to Toolkit</span>
              </div>
            </div>
          </article>

          {/* Card 4: Family Corner & Talk Table */}
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <ResilientImage
              src={SITE_ASSETS.familyTalkTable.src}
              alt={SITE_ASSETS.familyTalkTable.alt}
              fallbackTitle="Family Corner and Talk Table"
              containerClassName="aspect-[16/9] w-full bg-slate-100"
              className="w-full h-full object-cover"
            />
            <div className="p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs text-slate-500">
                  04. Multilingual Home Partnership · English · Español · Français · Kreyòl · العربية
                </p>
                <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1.5">
                  Family Corner &amp; 2-Minute Talk Table
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Families never need to speak English at home to power academic growth. Switch the entire interface into five languages, spin a 2-minute dinner or commute prompt with a gentle timer, and share warm Language Stories with teachers.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('family')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
                >
                  <Users className="w-4 h-4" />
                  Visit Family Corner
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs text-slate-500">Zero homework stress</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 3. Pedagogical Architecture & Educator Voices (Claim-to-Proof Adjacency) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-sky-700">Classroom-Tested Design</p>
              <h2 className="font-display text-3xl font-semibold text-slate-900 tracking-tight text-balance">
                Designed Around Real Instructional Minutes
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every tool on The Language Page respects the pace of a real school day and a real family evening—combining high-ceiling academic rigor with welcoming, visual entry points.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('museum', 'wordmachine')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 hover:text-sky-700 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-sky-700" />
                  Try the Morphology Word Machine
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <figure className="p-5 bg-slate-50 border border-slate-200/80 rounded-xl flex flex-col justify-between gap-4">
                <blockquote className="text-sm text-slate-700 leading-relaxed">
                  “Before pairing our Reveal Math units with the Content-Teacher Bridge and TWR Because/But/So stems, my Entering-level fourth graders stayed silent during math talks. Within four weeks, every student was justifying fraction equivalence aloud.”
                </blockquote>
                <figcaption className="text-xs text-slate-500 pt-3 border-t border-slate-200">
                  <span className="font-semibold text-slate-900 block">Elena Morales</span>
                  Grade 4 Math &amp; ESOL Co-Teacher · Harbor View Elementary
                </figcaption>
              </figure>

              <figure className="p-5 bg-slate-50 border border-slate-200/80 rounded-xl flex flex-col justify-between gap-4">
                <blockquote className="text-sm text-slate-700 leading-relaxed">
                  “My grandmother speaks Haitian Creole and felt nervous about helping with schoolwork. With the 2-Minute Talk Table in Kreyòl, dinner became our favorite part of the evening—and my son’s teacher told us his story details doubled.”
                </blockquote>
                <figcaption className="text-xs text-slate-500 pt-3 border-t border-slate-200">
                  <span className="font-semibold text-slate-900 block">Nadine Baptiste</span>
                  Parent of Grade 3 &amp; Grade 6 Learners · Community Family Council
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

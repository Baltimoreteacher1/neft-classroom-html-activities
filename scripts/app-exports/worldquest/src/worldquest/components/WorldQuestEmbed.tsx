import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Contrast,
  Download,
  Filter,
  Globe2,
  Play,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { createDefaultAiAdapter, type WorldQuestAiAdapter } from '../aiClient';
import { worldQuestAudio } from '../ambientAudio';
import { setWorldQuestAssetBasePath, WORLDQUEST_ASSETS } from '../assets';
import { ALL_CONTINENTS, ALL_INTERESTS, ALL_SUBJECTS, WORLDQUEST_GUIDES } from '../guidesAndInterests';
import { recommendMissions } from '../missionEngine';
import { WORLDQUEST_MISSIONS } from '../missions';
import type { WorldQuestStorageAdapter } from '../storageAdapter';
import { useWorldQuestStore } from '../useWorldQuestStore';
import { GRADE_BAND_PROFILES } from '../widaEngine';
import type {
  AcademicSubject,
  Continent,
  GradeBand,
  InterestTag,
  WorldQuestMission,
} from '../types';
import { ExplorerPassport } from './ExplorerPassport';
import { FamilyMode } from './FamilyMode';
import { MissionRunner } from './MissionRunner';
import { QuickOnboarding } from './QuickOnboarding';
import { TeacherStudio } from './TeacherStudio';
import { WorldGlobeMap } from './WorldGlobeMap';

export type WorldQuestView = 'explore' | 'missions' | 'passport' | 'teachers' | 'families';

export interface WorldQuestEmbedProps {
  activeView?: WorldQuestView;
  onViewChange?: (view: WorldQuestView) => void;
  storageAdapter?: WorldQuestStorageAdapter;
  aiAdapter?: WorldQuestAiAdapter;
  assetBasePath?: string;
  /** Mission id to open on mount, so a teacher can link straight to one adventure. */
  initialMissionId?: string | null;
  showInternalTabs?: boolean;
  showExportBundleButton?: boolean;
  exportBundleHref?: string;
}

export const WorldQuestEmbed: React.FC<WorldQuestEmbedProps> = ({
  activeView: controlledView,
  onViewChange,
  storageAdapter,
  aiAdapter: providedAiAdapter,
  assetBasePath,
  initialMissionId = null,
  showInternalTabs = false,
  showExportBundleButton = false,
  exportBundleHref = '/exports/worldquest-language-adventures-import.zip',
}) => {
  if (assetBasePath !== undefined) {
    setWorldQuestAssetBasePath(assetBasePath);
  }

  const [internalView, setInternalView] = useState<WorldQuestView>(controlledView ?? 'explore');
  const activeView = controlledView ?? internalView;
  const setView = (next: WorldQuestView) => {
    setInternalView(next);
    onViewChange?.(next);
  };

  const aiAdapter = useMemo(() => providedAiAdapter ?? createDefaultAiAdapter(), [providedAiAdapter]);
  const {
    state,
    updateProfile,
    completeMission,
    addCustomMission,
    addTeacherAssignment,
    removeTeacherAssignment,
    recordFamilyMission,
    resetProgress,
  } = useWorldQuestStore(storageAdapter);

  const allMissions = useMemo(
    () => [...state.customMissions, ...WORLDQUEST_MISSIONS],
    [state.customMissions]
  );

  const [activeMissionId, setActiveMissionId] = useState<string | null>(
    initialMissionId && WORLDQUEST_MISSIONS.some((m) => m.id === initialMissionId)
      ? initialMissionId
      : null
  );
  const [selectedGlobeMissionId, setSelectedGlobeMissionId] = useState<string | null>(
    WORLDQUEST_MISSIONS[0]?.id ?? null
  );
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

  // Mission explorer filters
  const [gradeFilter, setGradeFilter] = useState<GradeBand | 'ALL'>('ALL');
  const [continentFilter, setContinentFilter] = useState<Continent | 'ALL'>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<AcademicSubject | 'ALL'>('ALL');
  const [interestFilter, setInterestFilter] = useState<InterestTag | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (state.profile.ambientAudioEnabled) {
      worldQuestAudio.start();
    } else {
      worldQuestAudio.stop();
    }
    return () => {
      worldQuestAudio.stop();
    };
  }, [state.profile.ambientAudioEnabled]);

  // Choosing another top-level tab leaves the open mission, so the nav is never a dead end.
  const lastView = useRef(controlledView);
  useEffect(() => {
    if (controlledView !== undefined && lastView.current !== controlledView) {
      lastView.current = controlledView;
      setActiveMissionId(null);
      if (typeof window !== 'undefined' && new URL(window.location.href).searchParams.has('mission')) {
        const url = new URL(window.location.href);
        url.searchParams.delete('mission');
        window.history.replaceState(null, '', url);
      }
    }
  }, [controlledView]);

  const activeMission = useMemo(
    () => allMissions.find((m) => m.id === activeMissionId) ?? null,
    [allMissions, activeMissionId]
  );

  const selectedGlobeMission = useMemo(
    () => allMissions.find((m) => m.id === selectedGlobeMissionId) ?? allMissions[0] ?? null,
    [allMissions, selectedGlobeMissionId]
  );

  const recommended = useMemo(
    () => recommendMissions(allMissions, state.profile, state.completedMissionIds),
    [allMissions, state.profile, state.completedMissionIds]
  );

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMissions.filter((m) => {
      if (gradeFilter !== 'ALL' && m.gradeBand !== gradeFilter) return false;
      if (continentFilter !== 'ALL' && m.continent !== continentFilter) return false;
      if (subjectFilter !== 'ALL' && !m.subjects.includes(subjectFilter)) return false;
      if (interestFilter !== 'ALL' && !m.interests.includes(interestFilter)) return false;
      if (
        q &&
        !`${m.title} ${m.city} ${m.country} ${m.continent} ${m.subtitle} ${m.code}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allMissions, gradeFilter, continentFilter, subjectFilter, interestFilter, searchQuery]);

  const completedSet = useMemo(() => new Set(state.completedMissionIds), [state.completedMissionIds]);

  // Each mission has its own address (?mission=<id>), so Back, refresh and a shared link all land on the right activity.
  const writeMissionUrl = (missionId: string | null) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (missionId) url.searchParams.set('mission', missionId);
    else url.searchParams.delete('mission');
    if (url.href !== window.location.href) window.history.pushState({ wqMission: missionId }, '', url);
  };

  const launchMission = (mission: WorldQuestMission) => {
    setSelectedGlobeMissionId(mission.id);
    setActiveMissionId(mission.id);
    writeMissionUrl(mission.id);
  };

  const closeMission = () => {
    setActiveMissionId(null);
    writeMissionUrl(null);
  };

  // The browser's Back and Forward buttons open or close the mission the address names.
  useEffect(() => {
    const onPop = () => {
      const id = new URLSearchParams(window.location.search).get('mission');
      setActiveMissionId(id && WORLDQUEST_MISSIONS.some((m) => m.id === id) ? id : null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const containerClasses = [
    'worldquest-embed space-y-6',
    state.profile.highContrast ? 'wq-high-contrast' : '',
    state.profile.reducedMotion ? 'wq-reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={containerClasses}>
      {/* Optional Chrome-Free Internal Tabs (when embedded directly inside an existing host page without a standalone header) */}
      {showInternalTabs && !activeMission && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {(
              [
                ['explore', 'Explore'],
                ['missions', `Missions (${allMissions.length})`],
                ['passport', 'Passport'],
                ['teachers', 'Teachers'],
                ['families', 'Families'],
              ] as [WorldQuestView, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeView === id}
                onClick={() => setView(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  activeView === id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Accessibility & Workspace Utility Strip (lives cleanly inside workspace, never cluttering the top nav) */}
      {!activeMission && (
        <details className="no-print rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
          <summary className="cursor-pointer font-semibold text-slate-700">
            My settings: {state.profile.codename} · Grades {state.profile.gradeBand} · {state.collectedStamps.length} stamps
          </summary>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            <span className="font-semibold text-slate-900">{state.profile.codename}</span>
            <span>·</span>
            <span>
              Grades {state.profile.gradeBand} ({GRADE_BAND_PROFILES[state.profile.gradeBand].name})
            </span>
            <span>·</span>
            <span>WIDA L{state.profile.widaLevel}</span>
            <span>·</span>
            <span className="font-mono tabular-nums">{state.collectedStamps.length} stamps</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Sliders className="h-3.5 w-3.5" />
              Quick Setup
            </button>
            <button
              type="button"
              onClick={() => updateProfile({ highContrast: !state.profile.highContrast })}
              aria-pressed={state.profile.highContrast}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold ${
                state.profile.highContrast
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Contrast className="h-3.5 w-3.5" />
              High Contrast
            </button>
            <button
              type="button"
              onClick={() =>
                updateProfile({ ambientAudioEnabled: !state.profile.ambientAudioEnabled })
              }
              aria-pressed={state.profile.ambientAudioEnabled}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold ${
                state.profile.ambientAudioEnabled
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {state.profile.ambientAudioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              Soundscape
            </button>
          </div>
          </div>
        </details>
      )}

      {/* Quick 3-Step Onboarding Overlay/Section */}
      {showOnboarding && !activeMission && (
        <QuickOnboarding
          profile={state.profile}
          onComplete={(patch) => {
            updateProfile(patch);
            setShowOnboarding(false);
          }}
          onSkip={() => {
            updateProfile({ onboardingComplete: true });
            setShowOnboarding(false);
          }}
        />
      )}

      {/* ACTIVE PLAYABLE MISSION RUNNER */}
      {activeMission && (
        <MissionRunner
          key={activeMission.id}
          mission={activeMission}
          allMissions={allMissions}
          completedIds={state.completedMissionIds}
          profile={state.profile}
          aiAdapter={aiAdapter}
          onToggleLightweight={(next) => updateProfile({ lightweightMapMode: next })}
          onExit={closeMission}
          onOpenMission={launchMission}
          onComplete={completeMission}
        />
      )}

      {/* VIEW: EXPLORE (Hero + Interactive Globe + Personalized Adventures) */}
      {!activeMission && !showOnboarding && activeView === 'explore' && (
        <div className="space-y-8">
          {/* Editorial Expedition Hero */}
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 text-white shadow-md">
            <div className="grid lg:grid-cols-12">
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-300">
                    Future of Language Learning · 7 Continents · {allMissions.length} Live Missions
                  </p>
                  <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-[42px] text-balance">
                    WorldQuest: The Global Language Adventure
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                    Pick a mission. Each one takes about 15 minutes: listen, read, decide, speak, then
                    write your report and earn a passport stamp.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const topMission = recommended[0]?.mission ?? allMissions[0];
                      if (topMission) launchMission(topMission);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300"
                  >
                    <Play className="h-4 w-4" />
                    Start: {(recommended[0]?.mission ?? allMissions[0])?.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('missions')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Choose a different mission
                  </button>
                  {showExportBundleButton && (
                    <a
                      href={exportBundleHref}
                      download="worldquest-language-adventures-import.zip"
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-950/60 px-4 py-3 text-sm font-semibold text-emerald-100 hover:bg-emerald-900/70"
                    >
                      <Download className="h-4 w-4" />
                      Download WorldQuest Integration Bundle (.zip)
                    </a>
                  )}
                </div>
              </div>

              <div className="relative min-h-[260px] lg:col-span-5">
                <img
                  src={WORLDQUEST_ASSETS.heroExpedition.src}
                  alt={WORLDQUEST_ASSETS.heroExpedition.alt}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-transparent to-transparent lg:block hidden" />
              </div>
            </div>
          </section>

          {/* Personalized Recommendations */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  Recommended For Your Expedition
                </h2>
                <p className="text-xs text-slate-600">
                  Matched to Grades {state.profile.gradeBand}, WIDA Level {state.profile.widaLevel},
                  and your chosen interests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('missions')}
                className="text-xs font-semibold text-sky-800 underline underline-offset-4 hover:text-sky-950"
              >
                Browse all {allMissions.length} missions →
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.slice(0, 6).map(({ mission, reasons }) => (
                <article
                  key={mission.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-sky-300 hover:shadow-xs"
                >
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {mission.code} · {mission.city}, {mission.country} · Grades {mission.gradeBand}
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                      {mission.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {mission.subtitle}
                    </p>
                    <p className="mt-3 text-xs text-sky-800">
                      {reasons.slice(0, 2).join(' · ') || `${mission.widaKeyUse} · ${mission.twrTask.strategy}`}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">
                      {completedSet.has(mission.id) ? 'Stamp Earned' : `~${mission.estimatedMinutes} min`}
                    </span>
                    <button
                      type="button"
                      onClick={() => launchMission(mission)}
                      className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Start this mission
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive World Globe + Selected Mission Launch Card */}
          <section aria-labelledby="wq-map-title" className="space-y-3">
            <h2 id="wq-map-title" className="font-display text-2xl font-semibold text-slate-900">
              Or pick a place on the map
            </h2>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <WorldGlobeMap
                missions={allMissions}
                selectedMission={selectedGlobeMission}
                completedIds={state.completedMissionIds}
                lightweightMode={state.profile.lightweightMapMode}
                onToggleLightweight={(next) => updateProfile({ lightweightMapMode: next })}
                onSelectMission={(m) => setSelectedGlobeMissionId(m.id)}
                reducedMotion={state.profile.reducedMotion}
              />
            </div>

            {selectedGlobeMission && (
              <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
                <div>
                  <img
                    src={WORLDQUEST_ASSETS[selectedGlobeMission.artworkKey].src}
                    alt={WORLDQUEST_ASSETS[selectedGlobeMission.artworkKey].alt}
                    className="h-40 w-full rounded-xl object-cover"
                  />
                  <p className="mt-3 font-mono text-xs text-sky-800">
                    {selectedGlobeMission.code} · {selectedGlobeMission.city},{' '}
                    {selectedGlobeMission.country}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                    {selectedGlobeMission.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {selectedGlobeMission.briefing}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Grades {selectedGlobeMission.gradeBand} · {selectedGlobeMission.widaKeyUse} ·{' '}
                    {selectedGlobeMission.twrTask.strategy}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">
                    Guide: {WORLDQUEST_GUIDES[selectedGlobeMission.guideId].name}
                  </span>
                  <button
                    type="button"
                    onClick={() => launchMission(selectedGlobeMission)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Play Mission
                  </button>
                </div>
              </aside>
            )}
          </div>
          </section>

          {/* Meet the 3 Original Expedition Guides */}
          <details className="rounded-2xl border border-slate-200 bg-white p-6">
            <summary className="cursor-pointer font-display text-xl font-semibold text-slate-900">
              Meet your expedition guides
            </summary>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {Object.values(WORLDQUEST_GUIDES).map((g) => (
                <div key={g.id} className="flex gap-3.5 rounded-xl border border-slate-100 bg-stone-50 p-4">
                  <img
                    src={WORLDQUEST_ASSETS[g.portraitAsset].src}
                    alt={WORLDQUEST_ASSETS[g.portraitAsset].alt}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover object-top"
                  />
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">{g.name}</h3>
                    <p className="text-xs font-medium text-sky-800">{g.role}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{g.bio}</p>
                    <p className="mt-1.5 text-[11px] text-slate-500">{g.languages.join(' · ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* VIEW: ALL 40+ MISSIONS ATLAS */}
      {!activeMission && !showOnboarding && activeView === 'missions' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-2xl font-semibold text-slate-900">
                  Global Mission Atlas ({filteredMissions.length} of {allMissions.length})
                </h1>
                <p className="text-xs text-slate-600">
                  Filter across all 7 continents, 4 grade bands, 4 academic subjects, and 14
                  student interests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGradeFilter('ALL');
                  setContinentFilter('ALL');
                  setSubjectFilter('ALL');
                  setInterestFilter('ALL');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:underline"
              >
                <Filter className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, country, topic…"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value as GradeBand | 'ALL')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">All Grade Bands</option>
                {(['K-2', '3-5', '6-8', '9-12'] as GradeBand[]).map((b) => (
                  <option key={b} value={b}>
                    Grades {b}
                  </option>
                ))}
              </select>
              <select
                value={continentFilter}
                onChange={(e) => setContinentFilter(e.target.value as Continent | 'ALL')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">All 7 Continents</option>
                {ALL_CONTINENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value as AcademicSubject | 'ALL')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">All Subjects</option>
                {ALL_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={interestFilter}
                onChange={(e) => setInterestFilter(e.target.value as InterestTag | 'ALL')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALL">All 14 Interests</option>
                {ALL_INTERESTS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMissions.map((mission) => (
              <article
                key={mission.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-sky-300"
              >
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {mission.code} · {mission.continent} · Grades {mission.gradeBand}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                    {mission.title}
                  </h2>
                  <p className="text-xs font-medium text-sky-800">
                    {mission.city}, {mission.country}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{mission.subtitle}</p>
                  <p className="mt-3 text-[11px] text-slate-500">
                    {mission.widaKeyUse} · {mission.twrTask.strategy} · {mission.subjects.join(', ')}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-mono text-xs text-emerald-700">
                    {completedSet.has(mission.id) ? `✓ ${mission.stampCode}` : mission.stampCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => launchMission(mission)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    Play
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* VIEW: PASSPORT */}
      {!activeMission && !showOnboarding && activeView === 'passport' && (
        <ExplorerPassport
          state={state}
          totalMissionsCount={allMissions.length}
          onUpdateProfile={updateProfile}
          onResetProgress={resetProgress}
        />
      )}

      {/* VIEW: TEACHER STUDIO */}
      {!activeMission && !showOnboarding && activeView === 'teachers' && (
        <TeacherStudio
          missions={allMissions}
          state={state}
          onLaunchMission={launchMission}
          onAddAssignment={addTeacherAssignment}
          onRemoveAssignment={removeTeacherAssignment}
          onCreateCustomMission={addCustomMission}
        />
      )}

      {/* VIEW: MULTILINGUAL FAMILY MODE */}
      {!activeMission && !showOnboarding && activeView === 'families' && (
        <FamilyMode
          missions={allMissions}
          state={state}
          onChangeLanguage={(homeLanguage) => updateProfile({ homeLanguage })}
          onCompleteFamilyAdventure={recordFamilyMission}
        />
      )}
    </div>
  );
};

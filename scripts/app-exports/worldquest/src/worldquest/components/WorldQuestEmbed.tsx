import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Contrast, Sliders, Volume2, VolumeX } from 'lucide-react';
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
import { AllCredits, PlacePhoto } from './PlacePhoto';
import { WorldMap } from './WorldMap';

const GRADE_BANDS: GradeBand[] = ['K-2', '3-5', '6-8', '9-12'];

/** One place as a photo card. The whole card is one button. */
const PlaceCard: React.FC<{ mission: WorldQuestMission; done: boolean; onOpen: () => void }> = ({ mission, done, onOpen }) => (
  <li>
    <button type="button" onClick={onOpen} className="wq-place-card">
      <span className="wq-place-pic">
        <PlacePhoto mission={mission} decorative />
        {done && (
          <span className="wq-got">
            <Check aria-hidden="true" /> Stamp
          </span>
        )}
      </span>
      <span className="wq-place-text">
        <b>
          {mission.city}, {mission.country}
        </b>
        <span>{mission.title}</span>
      </span>
    </button>
  </li>
);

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
}

export const WorldQuestEmbed: React.FC<WorldQuestEmbedProps> = ({
  activeView: controlledView,
  onViewChange,
  storageAdapter,
  aiAdapter: providedAiAdapter,
  assetBasePath,
  initialMissionId = null,
  showInternalTabs = false,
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
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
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

  // The front page shows one grade band at a time. The suggested place is picked first; a tap on a pin changes it.
  const bandMissions = useMemo(
    () => recommendMissions(allMissions, state.profile, state.completedMissionIds).map((r) => r.mission).filter((m) => m.gradeBand === state.profile.gradeBand),
    [allMissions, state.profile, state.completedMissionIds]
  );
  const selectedPlace = bandMissions.find((m) => m.id === selectedPlaceId) ?? bandMissions[0] ?? null;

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
    setSelectedPlaceId(mission.id);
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
          onExit={closeMission}
          onOpenMission={launchMission}
          onComplete={completeMission}
        />
      )}

      {/* VIEW: EXPLORE. Choose your grades, tap a place, start. */}
      {!activeMission && !showOnboarding && activeView === 'explore' && (
        <div className="wq-home">
          <header className="wq-home-head">
            <h1>Where in the world will you go?</h1>
            <p>
              Tap a place on the map. <span className="wq-phone">Slide the map to see more. </span>Then start your mission.
            </p>
            <div className="wq-grades" role="group" aria-label="Choose your grades">
              {GRADE_BANDS.map((b) => (
                <button key={b} type="button" aria-pressed={state.profile.gradeBand === b} onClick={() => updateProfile({ gradeBand: b })} className="wq-chip">
                  Grades {b}
                </button>
              ))}
            </div>
          </header>

          <div className="wq-stage">
            <WorldMap missions={bandMissions} selectedId={selectedPlace?.id ?? null} completedIds={state.completedMissionIds} onSelect={(m) => setSelectedPlaceId(m.id)} />
            {selectedPlace && (
              <section className="wq-picked" aria-label="Your place" aria-live="polite">
                <PlacePhoto key={selectedPlace.id} mission={selectedPlace} eager className="wq-picked-pic" />
                <div>
                  <p className="wq-note">
                    {selectedPlace.city}, {selectedPlace.country}
                  </p>
                  <h2>{selectedPlace.title}</h2>
                  <p>{selectedPlace.subtitle}</p>
                  <button type="button" onClick={() => launchMission(selectedPlace)} className="wq-btn is-main is-big">
                    Start this mission <ArrowRight aria-hidden="true" />
                  </button>
                </div>
              </section>
            )}
          </div>

          <section aria-labelledby="wq-places-title">
            <h2 id="wq-places-title" className="wq-h2">
              Places for grades {state.profile.gradeBand}
            </h2>
            <ul className="wq-grid">
              {bandMissions.map((m) => (
                <PlaceCard key={m.id} mission={m} done={completedSet.has(m.id)} onOpen={() => launchMission(m)} />
              ))}
            </ul>
            <button type="button" onClick={() => setView('missions')} className="wq-btn is-plain">
              See all {allMissions.length} places <ArrowRight aria-hidden="true" />
            </button>
          </section>

          <details className="wq-fold">
          <summary>
            My settings
          </summary>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            <span className="font-semibold text-slate-900">{state.profile.codename}</span>
            <span>·</span>
            <span>
              Grades {state.profile.gradeBand} ({GRADE_BAND_PROFILES[state.profile.gradeBand].name})
            </span>
            <span>·</span>
            <span>Help level {state.profile.widaLevel}</span>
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
              Change my level and interests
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
              Sounds
            </button>
          </div>
          </div>
        </details>
          <details className="wq-fold">
            <summary>About WorldQuest</summary>
            <h2 className="wq-h3">Meet your guides</h2>
            <ul className="wq-guides">
              {Object.values(WORLDQUEST_GUIDES).map((g) => (
                <li key={g.id}>
                  <img src={WORLDQUEST_ASSETS[g.portraitAsset].src} alt="" loading="lazy" />
                  <div>
                    <h3 className="wq-h3">{g.name}</h3>
                    <p>{g.bio}</p>
                  </div>
                </li>
              ))}
            </ul>
            <AllCredits missions={allMissions} />
          </details>
        </div>
      )}

      {/* VIEW: ALL PLACES. Grade chips and search in the open; the other filters fold away. */}
      {!activeMission && !showOnboarding && activeView === 'missions' && (
        <div className="wq-home">
          <header className="wq-home-head">
            <h1>All places</h1>
            <p>Choose your grades. Then pick a place.</p>
            <div className="wq-grades" role="group" aria-label="Choose grades">
              <button type="button" aria-pressed={gradeFilter === 'ALL'} onClick={() => setGradeFilter('ALL')} className="wq-chip">
                All grades
              </button>
              {GRADE_BANDS.map((b) => (
                <button key={b} type="button" aria-pressed={gradeFilter === b} onClick={() => setGradeFilter(b)} className="wq-chip">
                  Grades {b}
                </button>
              ))}
            </div>
          </header>
          <details className="wq-fold">
            <summary>Search and filter</summary>
            <div className="wq-filters">
              <label>
                Search
                <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="City, country or topic" />
              </label>
              <label>
                Continent
                <select value={continentFilter} onChange={(e) => setContinentFilter(e.target.value as Continent | 'ALL')}>
                  <option value="ALL">All</option>
                  {ALL_CONTINENTS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Subject
                <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value as AcademicSubject | 'ALL')}>
                  <option value="ALL">All</option>
                  {ALL_SUBJECTS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Interest
                <select value={interestFilter} onChange={(e) => setInterestFilter(e.target.value as InterestTag | 'ALL')}>
                  <option value="ALL">All</option>
                  {ALL_INTERESTS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
          </details>
          <p aria-live="polite" className="wq-note">
            {filteredMissions.length} {filteredMissions.length === 1 ? 'place' : 'places'}
          </p>
          <ul className="wq-grid">
            {filteredMissions.map((m) => (
              <PlaceCard key={m.id} mission={m} done={completedSet.has(m.id)} onOpen={() => launchMission(m)} />
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setGradeFilter('ALL');
              setContinentFilter('ALL');
              setSubjectFilter('ALL');
              setInterestFilter('ALL');
              setSearchQuery('');
            }}
            className="wq-btn is-plain"
          >
            Clear all filters
          </button>
          <AllCredits missions={allMissions} />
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

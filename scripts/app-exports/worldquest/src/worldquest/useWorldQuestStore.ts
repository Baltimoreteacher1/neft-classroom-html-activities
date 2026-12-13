import { useCallback, useEffect, useState } from 'react';
import { GRADE_BAND_PROFILES } from './widaEngine';
import {
  createWorldQuestLocalStorageAdapter,
  type WorldQuestStorageAdapter,
} from './storageAdapter';
import type {
  ExplorerProfile,
  JournalEntry,
  TeacherAssignment,
  WorldQuestMission,
  WorldQuestStoreState,
} from './types';

export const DEFAULT_EXPLORER_PROFILE: ExplorerProfile = {
  codename: 'Atlas Explorer',
  avatarColor: '#0369A1',
  favoriteGuide: 'maya',
  gradeBand: '3-5',
  widaLevel: 3,
  autoFadeScaffolds: true,
  homeLanguage: 'en',
  interests: ['Mysteries & Detective Stories', 'Animals & Wildlife', 'Global Cultures'],
  highContrast: false,
  reducedMotion: false,
  lightweightMapMode: false,
  ambientAudioEnabled: false,
  onboardingComplete: false,
};

export const DEFAULT_WORLDQUEST_STATE: WorldQuestStoreState = {
  profile: DEFAULT_EXPLORER_PROFILE,
  completedMissionIds: [],
  collectedStamps: [],
  collectedEvidence: [],
  unlockedBadges: ['WorldQuest Compass Initiate'],
  journalEntries: [],
  customMissions: [],
  teacherAssignments: [],
  domainCounts: {
    listening: 0,
    speaking: 0,
    reading: 0,
    writing: 0,
    geography: 0,
  },
  familyMissionsCompleted: 0,
};

function mergeState(saved: Partial<WorldQuestStoreState> | null): WorldQuestStoreState {
  if (!saved) return DEFAULT_WORLDQUEST_STATE;
  return {
    ...DEFAULT_WORLDQUEST_STATE,
    ...saved,
    profile: {
      ...DEFAULT_EXPLORER_PROFILE,
      ...(saved.profile ?? {}),
    },
    domainCounts: {
      ...DEFAULT_WORLDQUEST_STATE.domainCounts,
      ...(saved.domainCounts ?? {}),
    },
    completedMissionIds: Array.isArray(saved.completedMissionIds) ? saved.completedMissionIds : [],
    collectedStamps: Array.isArray(saved.collectedStamps) ? saved.collectedStamps : [],
    collectedEvidence: Array.isArray(saved.collectedEvidence) ? saved.collectedEvidence : [],
    unlockedBadges:
      Array.isArray(saved.unlockedBadges) && saved.unlockedBadges.length > 0
        ? saved.unlockedBadges
        : DEFAULT_WORLDQUEST_STATE.unlockedBadges,
    journalEntries: Array.isArray(saved.journalEntries) ? saved.journalEntries : [],
    customMissions: Array.isArray(saved.customMissions) ? saved.customMissions : [],
    teacherAssignments: Array.isArray(saved.teacherAssignments) ? saved.teacherAssignments : [],
  };
}

export interface MissionCompletionPayload {
  mission: WorldQuestMission;
  decisionChosen: string;
  evidenceCollected: string;
  writingDraft: string;
  speakingCompleted: boolean;
  domainsCompleted: ('Listening' | 'Reading' | 'Geography' | 'Speaking' | 'Writing')[];
}

export function useWorldQuestStore(adapter?: WorldQuestStorageAdapter) {
  const [storage] = useState<WorldQuestStorageAdapter>(
    () => adapter ?? createWorldQuestLocalStorageAdapter()
  );

  const [state, setState] = useState<WorldQuestStoreState>(() => mergeState(storage.load()));

  useEffect(() => {
    storage.save(state);
  }, [state, storage]);

  const updateProfile = useCallback((patch: Partial<ExplorerProfile>) => {
    setState((prev) => {
      const nextGradeBand = patch.gradeBand ?? prev.profile.gradeBand;
      const shouldSetK2Default =
        patch.gradeBand !== undefined &&
        patch.lightweightMapMode === undefined &&
        patch.gradeBand !== prev.profile.gradeBand;

      return {
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
          lightweightMapMode: shouldSetK2Default
            ? GRADE_BAND_PROFILES[nextGradeBand].defaultLightweightMap
            : (patch.lightweightMapMode ?? prev.profile.lightweightMapMode),
        },
      };
    });
  }, []);

  const completeMission = useCallback((payload: MissionCompletionPayload) => {
    setState((prev) => {
      const { mission, decisionChosen, evidenceCollected, writingDraft, speakingCompleted, domainsCompleted } = payload;

      const completedMissionIds = prev.completedMissionIds.includes(mission.id)
        ? prev.completedMissionIds
        : [...prev.completedMissionIds, mission.id];

      const collectedStamps = prev.collectedStamps.includes(mission.stampCode)
        ? prev.collectedStamps
        : [...prev.collectedStamps, mission.stampCode];

      const collectedEvidence =
        evidenceCollected && !prev.collectedEvidence.includes(evidenceCollected)
          ? [...prev.collectedEvidence, evidenceCollected]
          : prev.collectedEvidence;

      const nextBadges = new Set(prev.unlockedBadges);
      nextBadges.add(mission.badgeName);
      if (completedMissionIds.length >= 3) nextBadges.add('Continental Trailblazer');
      if (completedMissionIds.length >= 7) nextBadges.add('Global Ambassador');
      if (speakingCompleted) nextBadges.add('Field Correspondent Voice');

      const entry: JournalEntry = {
        id: `journal-${Date.now().toString(36)}`,
        missionId: mission.id,
        missionTitle: mission.title,
        city: mission.city,
        country: mission.country,
        decisionChosen,
        evidenceCollected,
        twrStrategy: mission.twrTask.strategy,
        writingDraft,
        speakingCompleted,
        domainsCompleted,
        completedAt: new Date().toISOString(),
      };

      const domainCounts = {
        listening: prev.domainCounts.listening + (domainsCompleted.includes('Listening') ? 1 : 0),
        reading: prev.domainCounts.reading + (domainsCompleted.includes('Reading') ? 1 : 0),
        geography: prev.domainCounts.geography + (domainsCompleted.includes('Geography') ? 1 : 0),
        speaking: prev.domainCounts.speaking + (domainsCompleted.includes('Speaking') ? 1 : 0),
        writing: prev.domainCounts.writing + (domainsCompleted.includes('Writing') ? 1 : 0),
      };

      return {
        ...prev,
        completedMissionIds,
        collectedStamps,
        collectedEvidence,
        unlockedBadges: Array.from(nextBadges),
        journalEntries: [entry, ...prev.journalEntries],
        domainCounts,
      };
    });
  }, []);

  const addCustomMission = useCallback((mission: WorldQuestMission) => {
    setState((prev) => ({
      ...prev,
      customMissions: [mission, ...prev.customMissions],
    }));
  }, []);

  const addTeacherAssignment = useCallback(
    (assignment: Omit<TeacherAssignment, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        teacherAssignments: [
          {
            ...assignment,
            id: `assign-${Date.now().toString(36)}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.teacherAssignments,
        ],
      }));
    },
    []
  );

  const removeTeacherAssignment = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      teacherAssignments: prev.teacherAssignments.filter((item) => item.id !== id),
    }));
  }, []);

  const recordFamilyMission = useCallback(() => {
    setState((prev) => {
      const nextCount = prev.familyMissionsCompleted + 1;
      const nextBadges = new Set(prev.unlockedBadges);
      nextBadges.add('Multilingual Family Explorer');
      return {
        ...prev,
        familyMissionsCompleted: nextCount,
        unlockedBadges: Array.from(nextBadges),
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    storage.clear?.();
    setState(DEFAULT_WORLDQUEST_STATE);
  }, [storage]);

  return {
    state,
    updateProfile,
    completeMission,
    addCustomMission,
    addTeacherAssignment,
    removeTeacherAssignment,
    recordFamilyMission,
    resetProgress,
  };
}

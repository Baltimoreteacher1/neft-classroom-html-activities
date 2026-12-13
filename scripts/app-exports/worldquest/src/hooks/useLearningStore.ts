import { useState, useEffect, useCallback, useRef } from 'react';
import {
  createLocalStorageAdapter,
  DEFAULT_STORAGE_KEY,
  type LearningStorageAdapter,
} from '../integration/storageAdapter';

export interface SavedTwrWork {
  id: string;
  strategy: 'Because / But / So' | 'Sentence Expansion' | 'Appositives & Combining' | 'Single-Paragraph Outline';
  subject: string;
  gradeBand: string;
  content: string;
  createdAt: string;
}

export interface SavedLessonKit {
  id: string;
  title: string;
  subject: string;
  curriculum: string;
  gradeBand: string;
  keyUse: string;
  eldLevel: string;
  contentObjective: string;
  languageObjective: string;
  savedAt: string;
}

export interface SavedLanguageStory {
  id: string;
  childName: string;
  homeLanguage: string;
  setting: string;
  storyText: string;
  newWords: string;
  createdAt: string;
}

export interface LearningStoreState {
  discoveredHotspots: string[];
  solvedHarborClues: string[];
  grownSentences: string[];
  completedListeningIds: string[];
  builtWords: string[];
  twrWorks: SavedTwrWork[];
  savedLessonKits: SavedLessonKit[];
  languageStories: SavedLanguageStory[];
  talkTableSessions: number;
}

export const DEFAULT_LEARNING_STATE: LearningStoreState = {
  discoveredHotspots: [],
  solvedHarborClues: [],
  grownSentences: [],
  completedListeningIds: [],
  builtWords: [],
  twrWorks: [],
  savedLessonKits: [],
  languageStories: [],
  talkTableSessions: 0,
};

export interface UseLearningStoreOptions {
  adapter?: LearningStorageAdapter;
  storageKey?: string;
  initialState?: Partial<LearningStoreState>;
  onStateChange?: (state: LearningStoreState) => void;
}

export function useLearningStore(options: UseLearningStoreOptions = {}) {
  const { adapter, storageKey = DEFAULT_STORAGE_KEY, initialState, onStateChange } = options;

  const resolvedAdapterRef = useRef<LearningStorageAdapter>(
    adapter ?? createLocalStorageAdapter(storageKey)
  );

  useEffect(() => {
    resolvedAdapterRef.current = adapter ?? createLocalStorageAdapter(storageKey);
  }, [adapter, storageKey]);

  const [state, setState] = useState<LearningStoreState>(() => {
    const loaded = resolvedAdapterRef.current.load();
    return {
      ...DEFAULT_LEARNING_STATE,
      ...(loaded ?? {}),
      ...(initialState ?? {}),
    };
  });

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  useEffect(() => {
    resolvedAdapterRef.current.save(state);
    onStateChangeRef.current?.(state);
  }, [state]);

  const recordHotspot = useCallback((id: string) => {
    setState((prev) =>
      prev.discoveredHotspots.includes(id)
        ? prev
        : { ...prev, discoveredHotspots: [...prev.discoveredHotspots, id] }
    );
  }, []);

  const recordHarborClue = useCallback((id: string) => {
    setState((prev) =>
      prev.solvedHarborClues.includes(id)
        ? prev
        : { ...prev, solvedHarborClues: [...prev.solvedHarborClues, id] }
    );
  }, []);

  const recordGrownSentence = useCallback((id: string) => {
    setState((prev) =>
      prev.grownSentences.includes(id)
        ? prev
        : { ...prev, grownSentences: [...prev.grownSentences, id] }
    );
  }, []);

  const recordListening = useCallback((id: string) => {
    setState((prev) =>
      prev.completedListeningIds.includes(id)
        ? prev
        : { ...prev, completedListeningIds: [...prev.completedListeningIds, id] }
    );
  }, []);

  const recordBuiltWord = useCallback((word: string) => {
    setState((prev) =>
      prev.builtWords.includes(word)
        ? prev
        : { ...prev, builtWords: [...prev.builtWords, word] }
    );
  }, []);

  const saveTwrWork = useCallback((work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      twrWorks: [
        {
          ...work,
          id: `twr-${Date.now()}`,
          createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        },
        ...prev.twrWorks,
      ].slice(0, 24),
    }));
  }, []);

  const deleteTwrWork = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      twrWorks: prev.twrWorks.filter((item) => item.id !== id),
    }));
  }, []);

  const saveLessonKit = useCallback((kit: Omit<SavedLessonKit, 'id' | 'savedAt'>) => {
    setState((prev) => ({
      ...prev,
      savedLessonKits: [
        {
          ...kit,
          id: `kit-${Date.now()}`,
          savedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        },
        ...prev.savedLessonKits,
      ].slice(0, 20),
    }));
  }, []);

  const deleteLessonKit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedLessonKits: prev.savedLessonKits.filter((item) => item.id !== id),
    }));
  }, []);

  const saveLanguageStory = useCallback((story: Omit<SavedLanguageStory, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      languageStories: [
        {
          ...story,
          id: `story-${Date.now()}`,
          createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        },
        ...prev.languageStories,
      ].slice(0, 20),
    }));
  }, []);

  const incrementTalkTable = useCallback(() => {
    setState((prev) => ({
      ...prev,
      talkTableSessions: prev.talkTableSessions + 1,
    }));
  }, []);

  const hydrateState = useCallback((partial: Partial<LearningStoreState>) => {
    setState((prev) => ({
      ...prev,
      ...partial,
    }));
  }, []);

  const resetProgress = useCallback(() => {
    resolvedAdapterRef.current.clear?.();
    setState(DEFAULT_LEARNING_STATE);
  }, []);

  const totalMilestones =
    state.discoveredHotspots.length +
    state.solvedHarborClues.length +
    state.grownSentences.length +
    state.completedListeningIds.length +
    state.builtWords.length +
    state.twrWorks.length +
    state.savedLessonKits.length +
    state.languageStories.length +
    state.talkTableSessions;

  return {
    state,
    totalMilestones,
    recordHotspot,
    recordHarborClue,
    recordGrownSentence,
    recordListening,
    recordBuiltWord,
    saveTwrWork,
    deleteTwrWork,
    saveLessonKit,
    deleteLessonKit,
    saveLanguageStory,
    incrementTalkTable,
    hydrateState,
    resetProgress,
  };
}

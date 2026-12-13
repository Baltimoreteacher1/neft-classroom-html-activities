import type { WorldQuestStoreState } from './types';

export interface WorldQuestStorageAdapter {
  load: () => Partial<WorldQuestStoreState> | null;
  save: (state: WorldQuestStoreState) => void;
  clear?: () => void;
}

export const WORLDQUEST_STORAGE_KEY = 'worldquest_language_adventures_v1';

export function createWorldQuestLocalStorageAdapter(
  storageKey: string = WORLDQUEST_STORAGE_KEY
): WorldQuestStorageAdapter {
  return {
    load() {
      if (typeof window === 'undefined') return null;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return null;
        return JSON.parse(raw) as Partial<WorldQuestStoreState>;
      } catch {
        return null;
      }
    },
    save(state: WorldQuestStoreState) {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        // Ignore private browsing quota limits
      }
    },
    clear() {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore clear failures
      }
    },
  };
}

export function createWorldQuestMemoryAdapter(
  initial: Partial<WorldQuestStoreState> | null = null
): WorldQuestStorageAdapter {
  let snapshot = initial;
  return {
    load: () => snapshot,
    save: (next) => {
      snapshot = next;
    },
    clear: () => {
      snapshot = null;
    },
  };
}

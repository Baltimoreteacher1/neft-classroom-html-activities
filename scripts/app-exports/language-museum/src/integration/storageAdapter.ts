import type { LearningStoreState } from '../hooks/useLearningStore';

/**
 * Pluggable persistence adapter so host sites (such as thelanguagepage.com)
 * can connect Language Page modules directly to existing save/resume stores
 * (localStorage keys, IndexedDB, URL state, or classroom teacher sync APIs).
 */
export interface LearningStorageAdapter {
  load: () => Partial<LearningStoreState> | null;
  save: (state: LearningStoreState) => void;
  clear?: () => void;
}

export const DEFAULT_STORAGE_KEY = 'the_language_page_portfolio_v1';

export function createLocalStorageAdapter(
  storageKey: string = DEFAULT_STORAGE_KEY
): LearningStorageAdapter {
  return {
    load() {
      if (typeof window === 'undefined') return null;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return null;
        return JSON.parse(raw) as Partial<LearningStoreState>;
      } catch {
        return null;
      }
    },
    save(state: LearningStoreState) {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        // Ignore storage quota restrictions in private browsing modes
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

/**
 * In-memory adapter useful for unit testing, ephemeral classroom kiosks,
 * or wrapping a host app's existing React/Redux state via onStateChange.
 */
export function createMemoryStorageAdapter(
  initial: Partial<LearningStoreState> | null = null
): LearningStorageAdapter {
  let snapshot: Partial<LearningStoreState> | null = initial;
  return {
    load() {
      return snapshot;
    },
    save(state: LearningStoreState) {
      snapshot = state;
    },
    clear() {
      snapshot = null;
    },
  };
}

/**
 * Helper for host save/resume bridges that serialize state into JSON strings
 * (e.g. student resume codes, teacher export files, or URL-safe payloads).
 */
export function serializePortfolioState(state: LearningStoreState): string {
  return JSON.stringify(state, null, 2);
}

export function deserializePortfolioState(json: string): Partial<LearningStoreState> | null {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as Partial<LearningStoreState>;
  } catch {
    return null;
  }
}

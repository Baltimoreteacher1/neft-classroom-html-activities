import type { GradeBand, WidaLevel } from './types';

export type GuideAiMode =
  | 'character_interview'
  | 'writing_feedback'
  | 'adaptive_hint'
  | 'multilingual_glossary';

export interface GuideAiRequest {
  mode: GuideAiMode;
  missionTitle: string;
  locationName: string;
  characterName?: string;
  characterRole?: string;
  gradeBand: GradeBand;
  widaLevel: WidaLevel;
  studentInput: string;
  homeLanguage?: string;
  twrStrategy?: string;
}

export interface GuideAiResult {
  ok: boolean;
  source?: string;
  text?: string;
  remainingQuota?: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface WorldQuestAiAdapter {
  checkStatus: () => Promise<{ aiAvailable: boolean }>;
  requestGuide: (payload: GuideAiRequest) => Promise<GuideAiResult>;
}

/**
 * Default client adapter talking strictly to our server-side /api/worldquest/* proxy.
 * Never exposes API keys in browser code, and transparently reports server status
 * so the UI cleanly presents offline deterministic scaffolds when AI is unconfigured.
 */
export function createDefaultAiAdapter(apiBaseUrl = ''): WorldQuestAiAdapter {
  const base = apiBaseUrl.replace(/\/+$/, '');
  return {
    async checkStatus() {
      try {
        const res = await fetch(`${base}/api/worldquest/status`);
        if (!res.ok) return { aiAvailable: false };
        const data = (await res.json()) as { aiAvailable?: boolean };
        return { aiAvailable: Boolean(data.aiAvailable) };
      } catch {
        return { aiAvailable: false };
      }
    },
    async requestGuide(payload: GuideAiRequest): Promise<GuideAiResult> {
      try {
        const res = await fetch(`${base}/api/worldquest/guide`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          source?: string;
          text?: string;
          remainingQuota?: number;
          error?: string;
          message?: string;
        };
        if (!res.ok) {
          return {
            ok: false,
            errorCode: data.error || `HTTP_${res.status}`,
            errorMessage:
              data.message ||
              'Live AI guide is unavailable right now. Use the built-in expedition scaffolds below.',
          };
        }
        return {
          ok: true,
          source: data.source || 'gemini-4-hydrogen',
          text: data.text,
          remainingQuota: data.remainingQuota,
        };
      } catch {
        return {
          ok: false,
          errorCode: 'NETWORK_OFFLINE',
          errorMessage:
            'Unable to reach the live AI endpoint (static or offline mode). Offline expedition scaffolds remain fully functional.',
        };
      }
    },
  };
}

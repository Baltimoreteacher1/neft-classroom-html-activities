import type { AuthSessionStatus } from '../../../scripts/app-exports/alphalab/src/types/research.ts';

/**
 * Researcher sessions for the AlphaLab sandbox on Cloudflare Workers.
 *
 * No public admin registration exists. A researcher session is a stateless HMAC-signed token (8 hours),
 * issued only to a caller who presents the site's existing TEACHER_KEY secret, or RESEARCH_ADMIN_PASSCODE when that
 * secret is set. Tokens are signed with TEACHER_KEY, so rotating the key revokes every session. Nothing is stored.
 */
export interface AlphaLabEnv {
  TEACHER_KEY?: string;
  RESEARCH_ADMIN_PASSCODE?: string;
  PLAN_DOCS?: { get(k: string): Promise<string | null>; put(k: string, v: string): Promise<void> };
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 8;
const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))));
}

/** Constant-time comparison of two strings by comparing HMACs of each. */
async function safeEqual(a: string, b: string, secret: string): Promise<boolean> {
  const [x, y] = await Promise.all([hmac(secret, a), hmac(secret, b)]);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.min(x.length, y.length); i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

/** The secret that signs tokens. Absent means researcher controls are not configured (503, never open). */
function signingSecret(env: AlphaLabEnv): string | null {
  return env.TEACHER_KEY && env.TEACHER_KEY.length >= 8 ? env.TEACHER_KEY : null;
}

export function isAdminConfigured(env: AlphaLabEnv): boolean {
  return signingSecret(env) !== null;
}

export async function loginResearcher(
  env: AlphaLabEnv,
  passcode: string
): Promise<{ ok: true; token: string } | { ok: false; error: string; status: number }> {
  const secret = signingSecret(env);
  if (!secret) return { ok: false, status: 503, error: 'Researcher controls are not configured on this server.' };
  const given = passcode.trim();
  if (!given) return { ok: false, status: 400, error: 'Passcode is required.' };
  const expected = env.RESEARCH_ADMIN_PASSCODE?.trim() || secret;
  if (!(await safeEqual(given, expected, secret))) {
    return { ok: false, status: 401, error: 'Invalid researcher passcode.' };
  }
  const payload = `researcher.${Date.now() + SESSION_TTL_MS}`;
  return { ok: true, token: `${payload}.${await hmac(secret, payload)}` };
}

export async function resolveRole(env: AlphaLabEnv, request: Request): Promise<'teacher' | 'researcher'> {
  const secret = signingSecret(env);
  const header = request.headers.get('authorization');
  if (!secret || !header?.startsWith('Bearer ')) return 'teacher';
  const token = header.slice(7).trim();
  const i = token.lastIndexOf('.');
  if (i < 0) return 'teacher';
  const payload = token.slice(0, i);
  const [role, exp] = payload.split('.');
  if (role !== 'researcher' || !(Number(exp) > Date.now())) return 'teacher';
  return (await safeEqual(token.slice(i + 1), await hmac(secret, payload), secret)) ? 'researcher' : 'teacher';
}

export async function getAuthStatus(env: AlphaLabEnv, request: Request): Promise<AuthSessionStatus> {
  const role = await resolveRole(env, request);
  return {
    role,
    adminConfiguredViaEnv: isAdminConfigured(env),
    adminClaimed: isAdminConfigured(env),
    canLaunchCampaigns: role === 'researcher',
    canManageModels: role === 'researcher',
  };
}

/**
 * FERPA / COPPA PII Scanner & Guardrail
 * Inspects any text payload, hypothesis, or uploaded CSV sample for personally identifiable
 * student information before it can enter AlphaLab workspaces or external AI calls.
 */
export interface PiiScanResult {
  clean: boolean;
  findings: Array<{ category: string; matchPreview: string; guidance: string }>;
}

const PII_PATTERNS: Array<{ category: string; regex: RegExp; guidance: string }> = [
  {
    category: 'Email Address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    guidance: 'Remove all student, parent, or staff email addresses before research ingestion.',
  },
  {
    category: 'SSN / Government ID Pattern',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    guidance: 'Government ID patterns are strictly prohibited in research workspaces.',
  },
  {
    category: 'Phone Number',
    regex: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g,
    guidance: 'Remove phone numbers and contact metadata.',
  },
  {
    category: 'Date of Birth / Full Date Marker',
    regex: /\b(?:dob|birth\s*date|born)\s*[:=]\s*\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\b/gi,
    guidance: 'Replace exact dates of birth with grade band (K-2, 3-5, 6-8, 9-12).',
  },
  {
    category: 'Direct Student Name Header or Key',
    regex: /\b(?:student_name|first_name|last_name|full_name|guardian_name|parent_name|home_address|sasid|state_student_id)\b/gi,
    guidance: 'Strip all direct name, address, and state student ID columns; use synthetic IDs (SYN-xxxx) only.',
  },
];

export function scanForEducationalPii(text: string): PiiScanResult {
  const findings: PiiScanResult['findings'] = [];
  for (const rule of PII_PATTERNS) {
    const matches = text.match(rule.regex);
    if (matches && matches.length > 0) {
      findings.push({
        category: rule.category,
        matchPreview: `${matches[0].slice(0, 4)}*** (${matches.length} occurrence${matches.length > 1 ? 's' : ''})`,
        guidance: rule.guidance,
      });
    }
  }
  return {
    clean: findings.length === 0,
    findings,
  };
}

/**
 * Automatic Research Suitability Classifier
 * Used both by the UI and the shared MCP wrapper so Claude Code / Codex / Antigravity
 * invoke AlphaLab only when measurable experimentation materially improves results
 * and never for ordinary coding, copywriting, or routine debugging.
 */
export interface SuitabilityAssessment {
  recommendedForAlphaLab: boolean;
  confidence: 'High' | 'Moderate';
  matchedSignals: string[];
  estimatedCostUsd: number;
  recommendedTier: 'Do Not Invoke AlphaLab (Direct Tooling)' | 'Local CPU Exploratory Run' | 'Full Adversarial AlphaLab Campaign';
  rationale: string;
}

const RESEARCH_SIGNALS: Array<{ keyword: RegExp; label: string }> = [
  { keyword: /\b(predict|forecast|trajectory|wida|access|composite|proficiency)\b/i, label: 'Predictive Modeling' },
  { keyword: /\b(regression|bayesian|mixed-effects|conformal|calibrat|quantile|gam|boosting)\b/i, label: 'Statistical / ML Architecture' },
  { keyword: /\b(bkt|irt|elo|spaced repetition|adaptive|mastery|scaffold fading)\b/i, label: 'Adaptive Learning Optimization' },
  { keyword: /\b(hypothesis|benchmark|ablat|validation|leakage|subgroup|propensity|intervention)\b/i, label: 'Hypothesis Testing & Validation' },
  { keyword: /\b(compare models|competing implementation|hyperparameter|evaluation framework)\b/i, label: 'Competing Model Comparison' },
];

const NON_RESEARCH_SIGNALS: Array<{ keyword: RegExp; label: string }> = [
  { keyword: /\b(css|button color|typo|fix navbar|rename variable|format json|write email|simple math)\b/i, label: 'Routine UI / Copy / Simple Calculation' },
  { keyword: /\b(crud endpoint|add route|debug null|lint error|update readme)\b/i, label: 'Ordinary Engineering / Debugging' },
];

export function assessResearchSuitability(taskDescription: string): SuitabilityAssessment {
  const matchedResearch = RESEARCH_SIGNALS.filter((s) => s.keyword.test(taskDescription)).map((s) => s.label);
  const matchedRoutine = NON_RESEARCH_SIGNALS.filter((s) => s.keyword.test(taskDescription)).map((s) => s.label);

  if (matchedResearch.length === 0 || (matchedRoutine.length > 0 && matchedResearch.length < 2)) {
    return {
      recommendedForAlphaLab: false,
      confidence: 'High',
      matchedSignals: matchedRoutine.length > 0 ? matchedRoutine : ['No measurable experimental objective detected'],
      estimatedCostUsd: 0,
      recommendedTier: 'Do Not Invoke AlphaLab (Direct Tooling)',
      rationale:
        'Routine coding, debugging, copywriting, or simple calculations should run directly in the host coding agent without invoking autonomous research campaigns.',
    };
  }

  if (matchedResearch.length === 1) {
    return {
      recommendedForAlphaLab: true,
      confidence: 'Moderate',
      matchedSignals: matchedResearch,
      estimatedCostUsd: 0.0,
      recommendedTier: 'Local CPU Exploratory Run',
      rationale:
        'Measurable statistical analysis detected. Start with a zero-cost local CPU baseline and dataset audit before authorizing multi-model LLM-assisted exploration.',
    };
  }

  return {
    recommendedForAlphaLab: true,
    confidence: 'High',
    matchedSignals: matchedResearch,
    estimatedCostUsd: 0.35,
    recommendedTier: 'Full Adversarial AlphaLab Campaign',
    rationale:
      'Multi-model hypothesis testing, uncertainty calibration, or adaptive optimization materially benefits from AlphaLab’s 6-agent adversarial evaluation loop.',
  };
}

import { sha256Hex } from './hash.ts';
import type {
  AuditLogEntry,
  BudgetAndSafetyConfig,
  CampaignStageLog,
  ModelEvaluationResult,
  PlaybookEntry,
  ResearchCampaign,
} from '../../../scripts/app-exports/alphalab/src/types/research.ts';
import { getStatisticalEngine } from './statisticalEngine.ts';
import { scanForEducationalPii } from './authAndSecurity.ts';

let modelsRegistry: ModelEvaluationResult[] = [];
let campaignsStore: ResearchCampaign[] = [];
let playbookStore: PlaybookEntry[] = [];
let auditLogStore: AuditLogEntry[] = [];

let safetyConfig: BudgetAndSafetyConfig = {
  perCampaignLimitUsd: 2.5,
  monthlyCumulativeLimitUsd: 25.0,
  currentMonthlySpendUsd: 0,
  requireApprovalAboveUsd: 1.0,
  paidCampaignsApproved: false,
  cloudGpuProvisioningAllowed: false,
  externalRestrictedDataTransmissionAllowed: false,
  emergencyKillSwitchActive: false,
  sandboxIsolationMode: 'Isolated Synthetic Workspace (No Host Filesystem / No Outbound Restricted Data)',
  maxExecutionTimeoutSeconds: 180,
  providerRoutingPolicy: [
    {
      tier: 'Tier 1 — Zero-Cost Local CPU & Statistical Core',
      taskScope: 'Dataset profiling, Ridge/Mixed/GAM fitting, conformal intervals, leakage audits, BKT/IRT simulations',
      preferredModel: 'Local CPU TypeScript / Python 3.11 (No API spend)',
      fallbackModel: 'Ollama / MLX Local Model (macOS Apple Silicon)',
      costProfile: '$0.00 / campaign',
      subscriptionNote: 'Runs 100% locally with deterministic reproducibility.',
    },
    {
      tier: 'Tier 2 — Economical Exploration & Teacher Summaries',
      taskScope: 'Plain-language teacher briefs, hypothesis drafting, playbook deduplication',
      preferredModel: 'Not connected (no paid provider is configured on this site)',
      fallbackModel: 'AWS Bedrock Claude Haiku (when AWS credits authorized)',
      costProfile: '~$0.02 – $0.12 / campaign',
      subscriptionNote: 'Requires API billing or credits; consumer ChatGPT Plus / Claude Pro plans do not include API credits.',
    },
    {
      tier: 'Tier 3 — Independent Critic & Deep Validation',
      taskScope: 'Adversarial Critic review, complex experimental methodology audits (approval-gated)',
      preferredModel: 'Claude Sonnet / OpenAI Reasoning / Gemini Pro (Requires Explicit Paid Approval)',
      fallbackModel: 'Disabled when Paid Campaigns Approval is OFF',
      costProfile: '~$0.45 – $2.00 / campaign (capped)',
      subscriptionNote: 'Hard-blocked unless Per-Campaign Limit & Paid Approval toggle are explicitly authorized.',
    },
  ],
};

let initialized = false;

export function ensureAlphaLabInitialized(): void {
  if (initialized) return;
  const engine = getStatisticalEngine();
  modelsRegistry = engine.models.map((m) => ({ ...m }));

  playbookStore = [
    {
      id: 'pb-001',
      createdAt: '2026-12-10T14:15:00Z',
      domain: 'WIDA ACCESS Predictive Intelligence',
      outcome: 'validated',
      title: 'Split-Conformal Calibration Over Hierarchical Mixed-Effects + GAM Splines',
      methodology: 'Student-grouped time-aware split (Y1→Y2 train, Y2→Y3 held-out test); piecewise knots at 3.0 and 4.5 + Empirical Bayes grade-band shrinkage.',
      keyFinding: 'Reduced held-out RMSE over Persistence + Mean Growth baseline while maintaining empirical 80% conformal interval coverage inside the 72%–92% validation band.',
      statisticalAssumptions: [
        'Exchangeability of residual magnitudes between calibration and held-out synthetic cohorts within grade bands.',
        'Official WIDA composite weights (35% R, 35% W, 15% L, 15% S) held constant across assessment cycles.',
      ],
      datasetLimitations: [
        'Trained exclusively on synthetic 240-student benchmark data; requires district-authorized de-identified longitudinal calibration before production deployment on live records.',
      ],
      nextRecommendation: 'Evaluate missing-domain imputation under irregular newcomer assessment histories.',
      fingerprint: 'wida_access::conformal_mixed_gam_v3',
    },
    {
      id: 'pb-002',
      createdAt: '2026-12-11T09:40:00Z',
      domain: 'WIDA ACCESS Predictive Intelligence',
      outcome: 'rejected',
      title: 'Deep Unregularized Gradient Boosted Trees (Depth 6, 120 Rounds) on Small Grade Bands',
      methodology: 'High-capacity tree ensemble trained without grade-band shrinkage on N=144 synthetic learners.',
      keyFinding: 'Critic and Tester rejected candidate: severe overfitting on K–2 and 9–12 grade bands caused subgroup RMSE disparity to exceed 2.1x and collapsed 80% coverage below 61%.',
      statisticalAssumptions: ['Assumed large homogeneous sample sizes per grade band, which failed in small-sample K–2 slices.'],
      datasetLimitations: ['High variance when subgroup N < 60.'],
      nextRecommendation: 'Avoid deep trees on N < 500 cohorts; prefer regularized linear, hierarchical mixed-effects, or shallow stump ensembles with conformal wrappers.',
      fingerprint: 'wida_access::deep_gbdt_unregularized',
    },
    {
      id: 'pb-003',
      createdAt: '2026-12-11T16:20:00Z',
      domain: 'Instructional Intervention Research',
      outcome: 'inconclusive',
      title: 'Naive Correlation of Raw Practice Minutes with Annual ELP Gain',
      methodology: 'Unadjusted Pearson correlation between weekly login time and WIDA composite gain.',
      keyFinding: 'Critic flagged strong confounding by baseline proficiency and attendance. Switched to baseline-adjusted propensity stratification and explicitly barred causal claims.',
      statisticalAssumptions: ['Unadjusted correlation assumes zero omitted-variable confounding, which is violated in classroom practice data.'],
      datasetLimitations: ['Observational practice logs cannot isolate causal intervention efficacy without controlled trials.'],
      nextRecommendation: 'Focus on structured Writing Revolution frame completion and revision cycles while pairing findings with explicit non-causal notices.',
      fingerprint: 'instructional_interventions::naive_minutes_corr',
    },
    {
      id: 'pb-004',
      createdAt: '2026-12-12T11:05:00Z',
      domain: 'Adaptive Learning Optimization',
      outcome: 'validated',
      title: 'BKT + Spaced Retrieval + Gradual Scaffold Fading vs. Static Linear Sequencing',
      methodology: '30-session synthetic learner simulation (N=120) evaluating 14-day delayed transfer retention and cognitive demand balance.',
      keyFinding: 'BKT with spaced retrieval lifted simulated 14-day transfer retention from 54.2% (Static Linear) to 79.4% while keeping tasks inside grade-level cognitive demand.',
      statisticalAssumptions: ['BKT transition and forgetting parameters calibrated for synthetic academic syntax items.'],
      datasetLimitations: ['Simulation evidence only; requires small-scale supervised pilot before student-facing rollout on The Language Page or EduWonderLab.'],
      nextRecommendation: 'Test hint-timing thresholds to ensure students retain agency and productive struggle.',
      fingerprint: 'adaptive_learning::bkt_spaced_fading',
    },
  ];

  campaignsStore = [
    {
      id: 'camp-2026-001',
      title: 'WIDA ACCESS Longitudinal Conformal Ensemble Validation',
      targetDomain: 'wida_access',
      hypothesis: 'Blending Hierarchical Mixed-Effects with GAM ceiling splines and split-conformal intervals outperforms Persistence + Mean Growth while preserving grade-band equity.',
      status: 'completed',
      createdAt: '2026-12-12T18:10:00Z',
      updatedAt: '2026-12-12T18:30:00Z',
      estimatedCostUsd: 0.0,
      actualCostUsd: 0.0,
      executionMode: 'local_cpu',
      currentPhaseIndex: 5,
      duplicateWarning: null,
      candidateModelId: 'mod-conformal-v3',
      reproducibilityFingerprint: 'sha256:9f2c4e18b7a1',
      datasetNotice: 'Executed strictly on Synthetic Longitudinal Benchmark v2026.1 (N=240, 0 PII).',
      stages: [
        {
          role: 'Supervisor',
          status: 'completed',
          startedAt: '2026-12-12T18:10:00Z',
          completedAt: '2026-12-12T18:11:00Z',
          summary: 'Verified zero PII, sandbox isolation, and $0.00 local CPU execution budget.',
          findings: ['FERPA PII Scan: 0 violations', 'Spend Check: $0.00 <= $2.50 cap', 'Playbook deduplication: novel architecture'],
          modelUsed: 'Local Policy Guardrail',
        },
        {
          role: 'Explorer',
          status: 'completed',
          startedAt: '2026-12-12T18:11:00Z',
          completedAt: '2026-12-12T18:14:00Z',
          summary: 'Identified nonlinear growth deceleration above proficiency 4.5 and grade-band variance across K–12.',
          findings: ['K–2 annual growth averages +0.56 vs. 9–12 +0.27', 'Ceiling compression above 4.5 justifies spline knots'],
          modelUsed: 'Local Statistical Profiler',
        },
        {
          role: 'Builder',
          status: 'completed',
          startedAt: '2026-12-12T18:14:00Z',
          completedAt: '2026-12-12T18:19:00Z',
          summary: 'Trained 6 competing model families on Year 1→Year 2 synthetic transitions with strict student-ID partitioning.',
          findings: ['Baseline, Ridge, Mixed-Effects, GAM Spline, Q-GBDT, and Conformal Ensemble fitted deterministically'],
          modelUsed: 'Local CPU Statistical Engine',
        },
        {
          role: 'Critic',
          status: 'completed',
          startedAt: '2026-12-12T18:19:00Z',
          completedAt: '2026-12-12T18:23:00Z',
          summary: 'Audited split leakage, subgroup RMSE parity, and overfitting risk across small grade bands.',
          findings: ['0 student IDs shared between train and test', 'Confirmed future Year 3 targets never entered feature engineering', 'Warned against high-variance Q-GBDT on small bands'],
          modelUsed: 'Adversarial Audit Ruleset',
        },
        {
          role: 'Tester',
          status: 'completed',
          startedAt: '2026-12-12T18:23:00Z',
          completedAt: '2026-12-12T18:27:00Z',
          summary: 'Verified out-of-sample RMSE superiority, 80%/90% conformal interval coverage, and ≥4.5 Brier calibration.',
          findings: ['All 8 mandatory scientific validation gates passed on held-out N=60 synthetic cohort'],
          modelUsed: 'Held-Out Validation Suite',
        },
        {
          role: 'Strategist',
          status: 'completed',
          startedAt: '2026-12-12T18:27:00Z',
          completedAt: '2026-12-12T18:30:00Z',
          summary: 'Registered Conformal Calibrated Growth Ensemble v3.0.1-sandbox and updated the Persistent Playbook.',
          findings: ['Promoted after authorized researcher review; previous models retained for instant rollback'],
          modelUsed: 'Playbook Registry Engine',
        },
      ],
    },
  ];

  auditLogStore = [
    {
      id: 'aud-init',
      timestamp: new Date().toISOString(),
      actorRole: 'System Guardrail',
      action: 'SANDBOX_INITIALIZED',
      target: 'AlphaLab research sandbox',
      outcome: 'completed',
      details: 'Synthetic benchmark generated deterministically. No real student records were read.',
    },
  ];

  // Seeded playbook and campaign records are worked examples, never executed experiments.
  for (const entry of playbookStore) {
    entry.title = `Example · ${entry.title}`;
    entry.datasetLimitations = [
      'Illustrative example written for the sandbox; this experiment was not executed by this application.',
      ...entry.datasetLimitations,
    ];
  }
  for (const camp of campaignsStore) {
    camp.title = `Example · ${camp.title}`;
    camp.datasetNotice = 'Illustrative example record. Not an executed run; stage timestamps are placeholders.';
    camp.reproducibilityFingerprint = 'example-record';
  }

  initialized = true;
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
  ensureAlphaLabInitialized();
  auditLogStore.unshift({
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (auditLogStore.length > 100) {
    auditLogStore = auditLogStore.slice(0, 100);
  }
}

export function getModelsRegistry(): ModelEvaluationResult[] {
  ensureAlphaLabInitialized();
  return modelsRegistry;
}

export function getActivePromotedModel(): ModelEvaluationResult {
  ensureAlphaLabInitialized();
  return modelsRegistry.find((m) => m.status === 'promoted') ?? modelsRegistry[0];
}

export function promoteModelVersion(modelId: string): { ok: boolean; error?: string; model?: ModelEvaluationResult } {
  ensureAlphaLabInitialized();
  const target = modelsRegistry.find((m) => m.id === modelId);
  if (!target) {
    return { ok: false, error: 'Model ID not found in registry.' };
  }
  if (!target.allChecksPassed && target.status !== 'baseline') {
    appendAuditLog({
      actorRole: 'System Guardrail',
      action: 'MODEL_PROMOTION_BLOCKED',
      target: `${target.id} (${target.version})`,
      outcome: 'blocked',
      details: 'Blocked promotion because one or more mandatory scientific validation checks did not pass.',
    });
    return {
      ok: false,
      error: 'Cannot promote an unvalidated model. All 8 adversarial validation checks must pass first.',
    };
  }

  for (const m of modelsRegistry) {
    if (m.status === 'promoted') {
      m.status = 'archived';
    }
  }
  target.status = 'promoted';

  appendAuditLog({
    actorRole: 'District Researcher',
    action: 'MODEL_PROMOTED',
    target: `${target.id} (${target.version})`,
    outcome: 'completed',
    details: `Promoted ${target.name} to active Teacher View prediction engine.`,
  });

  return { ok: true, model: target };
}

export function rollbackToBaselineOrPrevious(): { ok: boolean; activeModel: ModelEvaluationResult } {
  ensureAlphaLabInitialized();
  const current = modelsRegistry.find((m) => m.status === 'promoted');
  const previous =
    modelsRegistry.find((m) => m.status === 'archived') ??
    modelsRegistry.find((m) => m.status === 'baseline') ??
    modelsRegistry[modelsRegistry.length - 1];

  if (current && current.id !== previous.id) {
    current.status = 'rolled_back';
  }
  previous.status = 'promoted';

  appendAuditLog({
    actorRole: 'District Researcher',
    action: 'MODEL_ROLLBACK',
    target: `${previous.id} (${previous.version})`,
    outcome: 'completed',
    details: `Rolled back active prediction engine to ${previous.name} (${previous.version}).`,
  });

  return { ok: true, activeModel: previous };
}

export function getCampaigns(): ResearchCampaign[] {
  ensureAlphaLabInitialized();
  return campaignsStore;
}

export function getPlaybook(): PlaybookEntry[] {
  ensureAlphaLabInitialized();
  return playbookStore;
}

export function getSafetyConfig(): BudgetAndSafetyConfig {
  ensureAlphaLabInitialized();
  return safetyConfig;
}

export function getAuditLog(): AuditLogEntry[] {
  ensureAlphaLabInitialized();
  return auditLogStore;
}

export function updateSafetyConfig(
  patch: Partial<Pick<BudgetAndSafetyConfig, 'perCampaignLimitUsd' | 'monthlyCumulativeLimitUsd' | 'paidCampaignsApproved' | 'emergencyKillSwitchActive'>>
): BudgetAndSafetyConfig {
  ensureAlphaLabInitialized();
  if (typeof patch.perCampaignLimitUsd === 'number' && patch.perCampaignLimitUsd >= 0 && patch.perCampaignLimitUsd <= 50) {
    safetyConfig.perCampaignLimitUsd = Math.round(patch.perCampaignLimitUsd * 100) / 100;
  }
  if (
    typeof patch.monthlyCumulativeLimitUsd === 'number' &&
    patch.monthlyCumulativeLimitUsd >= 0 &&
    patch.monthlyCumulativeLimitUsd <= 500
  ) {
    safetyConfig.monthlyCumulativeLimitUsd = Math.round(patch.monthlyCumulativeLimitUsd * 100) / 100;
  }
  if (typeof patch.paidCampaignsApproved === 'boolean') {
    safetyConfig.paidCampaignsApproved = patch.paidCampaignsApproved;
  }
  if (typeof patch.emergencyKillSwitchActive === 'boolean') {
    safetyConfig.emergencyKillSwitchActive = patch.emergencyKillSwitchActive;
    if (patch.emergencyKillSwitchActive) {
      // Immediately cancel all running campaigns
      for (const camp of campaignsStore) {
        if (camp.status === 'running' || camp.status === 'queued') {
          cancelCampaign(camp.id, 'Halted immediately by Emergency Kill Switch.');
        }
      }
    }
  }

  appendAuditLog({
    actorRole: 'District Researcher',
    action: patch.emergencyKillSwitchActive ? 'EMERGENCY_KILL_SWITCH_ENGAGED' : 'SAFETY_POLICY_UPDATED',
    target: 'Budget & Sandbox Controls',
    outcome: 'completed',
    details: `Per-campaign cap $${safetyConfig.perCampaignLimitUsd}, monthly cap $${safetyConfig.monthlyCumulativeLimitUsd}, paid approval=${safetyConfig.paidCampaignsApproved}, killSwitch=${safetyConfig.emergencyKillSwitchActive}.`,
  });

  return safetyConfig;
}

export interface LaunchCampaignInput {
  title: string;
  targetDomain: ResearchCampaign['targetDomain'];
  hypothesis: string;
  executionMode: 'local_cpu' | 'routed_hybrid';
}

export function launchResearchCampaign(
  input: LaunchCampaignInput
): { ok: boolean; error?: string; campaign?: ResearchCampaign } {
  ensureAlphaLabInitialized();

  const title = input.title.trim().slice(0, 140);
  const hypothesis = input.hypothesis.trim().slice(0, 600);
  if (!title || !hypothesis) {
    return { ok: false, error: 'Campaign title and scientific hypothesis are required.' };
  }

  // 1. Emergency kill switch check
  if (safetyConfig.emergencyKillSwitchActive) {
    appendAuditLog({
      actorRole: 'System Guardrail',
      action: 'CAMPAIGN_BLOCKED_KILL_SWITCH',
      target: title,
      outcome: 'blocked',
      details: 'Emergency kill switch is active. Disengage kill switch before launching campaigns.',
    });
    return { ok: false, error: 'Emergency kill switch is active. All autonomous research execution is halted.' };
  }

  // 2. FERPA / COPPA PII scan on hypothesis & title
  const piiCheck = scanForEducationalPii(`${title}\n${hypothesis}`);
  if (!piiCheck.clean) {
    appendAuditLog({
      actorRole: 'System Guardrail',
      action: 'CAMPAIGN_BLOCKED_PII',
      target: title,
      outcome: 'blocked',
      details: `Blocked potential educational PII: ${piiCheck.findings.map((f) => f.category).join(', ')}.`,
    });
    return {
      ok: false,
      error: `Blocked by Privacy Guardrail: detected ${piiCheck.findings.map((f) => f.category).join(', ')}. Remove all student identifiers before running research.`,
    };
  }

  if (input.executionMode === 'routed_hybrid') {
    return { ok: false, error: 'Routed (paid) campaigns are disabled: no paid provider is configured on this site.' };
  }

  // 3. Cost estimation & enforceable spending controls
  const estimatedCostUsd = input.executionMode === 'local_cpu' ? 0.0 : 0.28;
  if (estimatedCostUsd > 0 && !safetyConfig.paidCampaignsApproved) {
    appendAuditLog({
      actorRole: 'System Guardrail',
      action: 'CAMPAIGN_BLOCKED_PAID_APPROVAL',
      target: title,
      outcome: 'blocked',
      details: `Estimated cost $${estimatedCostUsd.toFixed(2)} blocked because Paid Campaigns Approval is OFF.`,
    });
    return {
      ok: false,
      error:
        'Routed API campaign requires explicit Paid Campaigns Approval in Security & Budget Controls, or switch execution mode to Local CPU ($0.00).',
    };
  }
  if (estimatedCostUsd > safetyConfig.perCampaignLimitUsd) {
    return {
      ok: false,
      error: `Estimated cost ($${estimatedCostUsd.toFixed(2)}) exceeds per-campaign limit ($${safetyConfig.perCampaignLimitUsd.toFixed(2)}).`,
    };
  }
  if (safetyConfig.currentMonthlySpendUsd + estimatedCostUsd > safetyConfig.monthlyCumulativeLimitUsd) {
    return {
      ok: false,
      error: `Monthly spending cap ($${safetyConfig.monthlyCumulativeLimitUsd.toFixed(2)}) would be exceeded.`,
    };
  }

  // 4. Duplicate-experiment detection against Playbook
  const normalizedFingerprint = `${input.targetDomain}::${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}`;
  const duplicateHit = playbookStore.find(
    (entry) =>
      entry.fingerprint === normalizedFingerprint ||
      entry.title.toLowerCase() === title.toLowerCase()
  );

  const now = new Date().toISOString();
  const id = `camp-${Date.now().toString(36)}`;
  const reproHash = sha256Hex(`${id}:${input.targetDomain}:${hypothesis}:v2026.1`).slice(0, 12);

  const engine = getStatisticalEngine();
  const topModel = engine.models[0];
  const baseModel = engine.models[engine.models.length - 1];

  const stages: CampaignStageLog[] = [
    {
      role: 'Supervisor',
      status: 'running',
      startedAt: now,
      summary: 'Enforcing sandbox isolation, PII guardrails, spending cap, and Playbook deduplication...',
      findings: [],
      modelUsed: 'Local Policy Guardrail',
    },
    {
      role: 'Explorer',
      status: 'pending',
      summary: 'Awaiting pre-flight clearance to profile synthetic dataset distributions and nonlinearities.',
      findings: [],
      modelUsed: input.executionMode === 'local_cpu' ? 'Local Statistical Profiler' : 'Routed Gemini 4 Hydrogen',
    },
    {
      role: 'Builder',
      status: 'pending',
      summary: 'Will train regularized & hierarchical candidate models inside isolated synthetic workspace.',
      findings: [],
      modelUsed: 'Local CPU Statistical Engine',
    },
    {
      role: 'Critic',
      status: 'pending',
      summary: 'Will adversarially audit student split overlap, temporal leakage, confounding, and small-sample variance.',
      findings: [],
      modelUsed: 'Adversarial Audit Ruleset',
    },
    {
      role: 'Tester',
      status: 'pending',
      summary: 'Will run held-out conformal coverage, calibration ECE/Brier, and baseline superiority tests.',
      findings: [],
      modelUsed: 'Held-Out Validation Suite',
    },
    {
      role: 'Strategist',
      status: 'pending',
      summary: 'Will synthesize verdict, register validated candidate, and append lessons to Persistent Playbook.',
      findings: [],
      modelUsed: 'Playbook Registry Engine',
    },
  ];

  const campaign: ResearchCampaign = {
    id,
    title,
    targetDomain: input.targetDomain,
    hypothesis,
    status: 'running',
    createdAt: now,
    updatedAt: now,
    estimatedCostUsd,
    actualCostUsd: 0,
    executionMode: input.executionMode,
    currentPhaseIndex: 0,
    stages,
    duplicateWarning: duplicateHit
      ? `Similar experiment found in Playbook (${duplicateHit.id}: "${duplicateHit.title}"). Running targeted verification pass.`
      : null,
    candidateModelId: null,
    reproducibilityFingerprint: `sha256:${reproHash}`,
    datasetNotice: 'Isolated Synthetic Benchmark v2026.1 (N=240, 0 real student records, 0 PII).',
  };

  campaignsStore.unshift(campaign);
  appendAuditLog({
    actorRole: 'District Researcher',
    action: 'CAMPAIGN_LAUNCHED',
    target: `${id} (${title})`,
    outcome: 'allowed',
    details: `Mode=${input.executionMode}, estCost=$${estimatedCostUsd.toFixed(2)}, domain=${input.targetDomain}.`,
  });

  // Scripted demonstration: AlphaLab agents are not connected, so nothing here tests the hypothesis.
  // Only the pre-flight guardrails (PII scan, kill switch, budget) ran. The rest is reported as not executed.
  const ts = new Date().toISOString();
  campaign.stages[0].status = 'completed';
  campaign.stages[0].completedAt = ts;
  campaign.stages[0].summary = 'Pre-flight guardrails ran: PII scan, kill switch, spending cap and Playbook duplicate check.';
  campaign.stages[0].findings = [
    'PII scanner: no restricted tokens found in the title or hypothesis',
    'Execution mode: local CPU, $0.00',
    duplicateHit ? `Similar Playbook example noted (${duplicateHit.id})` : 'No similar Playbook example',
  ];
  for (const stage of campaign.stages.slice(1)) {
    stage.status = 'skipped';
    stage.summary = 'Not executed. AlphaLab agents are not connected to this site, so this hypothesis was not tested.';
    stage.findings = [];
  }
  campaign.stages[3].findings = [
    `Reference only (built-in synthetic benchmark, not your hypothesis): best sandbox model RMSE ${topModel.metrics.rmse} vs baseline ${baseModel.metrics.rmse}.`,
  ];
  campaign.status = 'completed';
  campaign.currentPhaseIndex = 0;
  campaign.updatedAt = ts;
  campaign.candidateModelId = null;
  campaign.datasetNotice =
    'SCRIPTED DEMONSTRATION on the synthetic benchmark (N=240, no real records). The hypothesis was not tested and no candidate model was created.';

  playbookStore.unshift({
    id: `pb-${Date.now().toString(36)}`,
    createdAt: ts,
    domain: input.targetDomain.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    outcome: 'inconclusive',
    title,
    methodology: 'Scripted workflow demonstration. No experiment was run.',
    keyFinding: 'Hypothesis recorded but not tested. Connect AlphaLab to run real experiments.',
    statisticalAssumptions: [],
    datasetLimitations: ['No analysis was performed on this hypothesis.'],
    nextRecommendation: 'Run the hypothesis in a real AlphaLab install on de-identified data, then record the result here.',
    fingerprint: normalizedFingerprint,
  });
  appendAuditLog({
    actorRole: 'District Researcher',
    action: 'CAMPAIGN_RECORDED',
    target: `${id} (${title})`,
    outcome: 'completed',
    details: 'Scripted demonstration recorded; hypothesis not tested.',
  });
  return { ok: true, campaign };
}

export function cancelCampaign(campaignId: string, reason = 'Cancelled by authorized researcher.'): { ok: boolean; error?: string } {
  ensureAlphaLabInitialized();
  const camp = campaignsStore.find((c) => c.id === campaignId);
  if (!camp) return { ok: false, error: 'Campaign not found.' };
  if (camp.status !== 'running' && camp.status !== 'queued') {
    return { ok: false, error: 'Only active or queued campaigns can be cancelled.' };
  }

  camp.status = 'cancelled';
  camp.updatedAt = new Date().toISOString();
  for (const stage of camp.stages) {
    if (stage.status === 'running' || stage.status === 'pending') {
      stage.status = 'skipped';
      stage.summary = reason;
    }
  }

  appendAuditLog({
    actorRole: 'District Researcher',
    action: 'CAMPAIGN_CANCELLED',
    target: campaignId,
    outcome: 'completed',
    details: reason,
  });
  return { ok: true };
}

// --- Persistence (optional): the sandbox state is one JSON blob so a Worker restart does not erase researcher actions.
const STATE_VERSION = 1;

export function exportState(): string {
  ensureAlphaLabInitialized();
  return JSON.stringify({
    v: STATE_VERSION,
    modelsRegistry,
    campaignsStore,
    playbookStore,
    auditLogStore: auditLogStore.slice(0, 200),
    safetyConfig,
  });
}

export function importState(raw: string | null): void {
  ensureAlphaLabInitialized();
  if (!raw) return;
  try {
    const s = JSON.parse(raw);
    if (s?.v !== STATE_VERSION || !Array.isArray(s.modelsRegistry) || !Array.isArray(s.campaignsStore)) return;
    modelsRegistry = s.modelsRegistry;
    campaignsStore = s.campaignsStore;
    playbookStore = s.playbookStore;
    auditLogStore = s.auditLogStore;
    safetyConfig = s.safetyConfig;
  } catch {
    // Corrupt state: keep the freshly generated sandbox.
  }
}

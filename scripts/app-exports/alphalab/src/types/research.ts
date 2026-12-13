export type GradeBand = 'K-2' | '3-5' | '6-8' | '9-12';

export interface WidaDomainScores {
  listening: number;
  speaking: number;
  reading: number;
  writing: number;
  oral: number;
  literacy: number;
  comprehension: number;
  overall: number;
}

export interface AnnualWidaRecord {
  yearLabel: string;
  cycleIndex: number;
  grade: number;
  scores: WidaDomainScores;
  isObserved: boolean;
}

export interface PracticeTelemetry {
  weeklyPracticeMinutes: number;
  writingRevolutionFramesPerWeek: number;
  academicVocabReviewsPerWeek: number;
  scaffoldUtilizationRate: number; // 0..1
  scaffoldFadingProgress: number; // 0..1
  revisionCyclesPerDraft: number;
  responseAccuracy: number; // 0..1
  taskDifficultyAlignment: number; // 0..1
}

export interface SyntheticStudentRecord {
  id: string; // e.g., SYN-0001 (de-identified synthetic ID)
  displayLabel: string; // Non-PII pedagogical profile label
  grade: number;
  gradeBand: GradeBand;
  yearsInProgram: number;
  serviceProfile: string;
  isSynthetic: true;
  history: AnnualWidaRecord[];
  practice: PracticeTelemetry;
  observedStateScores: {
    ela: number;
    math: number;
    science: number;
    socialStudies: number;
  };
}

export interface DomainPrediction {
  domain: 'Overall' | 'Listening' | 'Speaking' | 'Reading' | 'Writing' | 'Oral Language' | 'Literacy' | 'Comprehension';
  currentScore: number;
  predictedNext: number;
  interval80Low: number;
  interval80High: number;
  interval90Low: number;
  interval90High: number;
  expectedGain: number;
  confidenceLabel: 'High' | 'Moderate' | 'Cautious';
  priorityLevel: 'Primary Focus' | 'Growth Opportunity' | 'On Track';
}

export interface StateAssessmentForecast {
  subject: 'English Language Arts' | 'Mathematics' | 'Science' | 'Social Studies';
  scaleName: string;
  scaleRange: [number, number];
  benchmarkCutoff: number;
  predictedScore: number;
  intervalLow: number;
  intervalHigh: number;
  benchmarkProbability: number; // 0..1 calibrated probability
  observedSyntheticBaseline: number;
  languageDemandNote: string;
  contentSupportRecommendations: string[];
  isStatisticalForecast: true;
}

export interface InstructionalRecommendation {
  id: string;
  priority: 'Immediate' | 'Secondary' | 'Monitor';
  targetDomain: string;
  title: string;
  rationale: string;
  widaScaffold: string;
  writingRevolutionStrategy?: string;
  languageObjective: string;
  languagePageResource: {
    title: string;
    section: 'ACCESS Practice Lab' | 'Teacher Hub' | 'Curriculum Bridges' | 'Family Resources';
    routeHint: string;
  };
  progressMonitoringCheck: string;
  evidenceBasis: 'Observational Association' | 'Covariate-Adjusted Association' | 'Instructional Framework';
}

export interface StudentForecastBundle {
  student: SyntheticStudentRecord;
  activeModelVersion: string;
  activeModelName: string;
  isSyntheticDemonstration: true;
  domainPredictions: DomainPrediction[];
  thresholdProbabilities: {
    reach40: number;
    reach45: number;
    reach48: number;
  };
  stateForecasts: StateAssessmentForecast[];
  recommendations: InstructionalRecommendation[];
  plainLanguageSummary: string;
  predictionLimitations: string[];
}

export interface ValidationCheckResult {
  id: string;
  name: string;
  passed: boolean;
  metricValue: string;
  threshold: string;
  detail: string;
}

export interface ModelEvaluationResult {
  id: string;
  name: string;
  family: string;
  version: string;
  status: 'promoted' | 'candidate' | 'baseline' | 'archived' | 'rolled_back';
  trainedAt: string;
  targetTask: 'WIDA ACCESS Growth' | 'State Assessment Crosswalk' | 'Adaptive Mastery';
  metrics: {
    rmse: number;
    mae: number;
    r2: number;
    coverage80: number;
    coverage90: number;
    brierScore45: number;
    ece45: number;
    baselineImprovementPct: number;
    subgroupRmse: Record<GradeBand, number>;
  };
  validationChecks: ValidationCheckResult[];
  allChecksPassed: boolean;
  reproducibilityHash: string;
  methodologySummary: string;
}

export interface InterventionFinding {
  id: string;
  strategyName: string;
  domain: string;
  evidenceTier: 'Observational Association' | 'Covariate-Adjusted Association' | 'Simulated Counterfactual';
  associatedGainPerYear: number;
  ciLow: number;
  ciHigh: number;
  sampleSize: number;
  pValueDisplay: string;
  languagePageResource: string;
  scaffoldFadingGuidance: string;
  causalCaution: string;
}

export interface AdaptivePolicyCurvePoint {
  session: number;
  staticLinearMastery: number;
  eloAdaptiveMastery: number;
  bktSpacedFadingMastery: number;
  cognitiveDemandBalance: number;
}

export interface AdaptiveSimulationSummary {
  isSyntheticSimulation: true;
  cohortSize: number;
  sessionsSimulated: number;
  platformScope: string;
  curve: AdaptivePolicyCurvePoint[];
  policies: Array<{
    name: string;
    day14TransferRetentionPct: number;
    masteryEstimationAuc: number;
    cognitiveDemandScore: number;
    errorRecoveryRatePct: number;
    avgScaffoldFadeSession: number;
    recommendationNote: string;
  }>;
}

export type AgentRole = 'Supervisor' | 'Explorer' | 'Builder' | 'Critic' | 'Tester' | 'Strategist';

export interface CampaignStageLog {
  role: AgentRole;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  startedAt?: string;
  completedAt?: string;
  summary: string;
  findings: string[];
  modelUsed: string;
}

export interface ResearchCampaign {
  id: string;
  title: string;
  targetDomain: 'wida_access' | 'state_assessments' | 'instructional_interventions' | 'adaptive_learning';
  hypothesis: string;
  status: 'queued' | 'running' | 'completed' | 'cancelled' | 'blocked_budget' | 'blocked_privacy';
  createdAt: string;
  updatedAt: string;
  estimatedCostUsd: number;
  actualCostUsd: number;
  executionMode: 'local_cpu' | 'routed_hybrid';
  currentPhaseIndex: number;
  stages: CampaignStageLog[];
  duplicateWarning: string | null;
  candidateModelId: string | null;
  reproducibilityFingerprint: string;
  datasetNotice: string;
}

export interface PlaybookEntry {
  id: string;
  createdAt: string;
  domain: string;
  outcome: 'validated' | 'rejected' | 'inconclusive';
  title: string;
  methodology: string;
  keyFinding: string;
  statisticalAssumptions: string[];
  datasetLimitations: string[];
  nextRecommendation: string;
  fingerprint: string;
}

export interface DatasetQualityReport {
  datasetName: string;
  isSynthetic: true;
  totalStudents: number;
  totalObservations: number;
  cyclesCovered: string[];
  missingnessPct: number;
  gradeBandCounts: Record<GradeBand, number>;
  piiScanStatus: 'Clean — Zero PII Detected' | 'Blocked — PII Found';
  reidentificationRisk: string;
  studentOverlapBetweenSplits: number;
  temporalLeakageDetected: boolean;
  smallSampleWarnings: string[];
}

export interface BudgetAndSafetyConfig {
  perCampaignLimitUsd: number;
  monthlyCumulativeLimitUsd: number;
  currentMonthlySpendUsd: number;
  requireApprovalAboveUsd: number;
  paidCampaignsApproved: boolean;
  cloudGpuProvisioningAllowed: boolean;
  externalRestrictedDataTransmissionAllowed: false;
  emergencyKillSwitchActive: boolean;
  sandboxIsolationMode: string;
  maxExecutionTimeoutSeconds: number;
  providerRoutingPolicy: Array<{
    tier: string;
    taskScope: string;
    preferredModel: string;
    fallbackModel: string;
    costProfile: string;
    subscriptionNote: string;
  }>;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: 'Teacher' | 'District Researcher' | 'System Guardrail';
  action: string;
  target: string;
  outcome: 'allowed' | 'blocked' | 'completed';
  details: string;
}

export interface IntegrationArtifact {
  id: string;
  filename: string;
  category: 'macos_install' | 'sandbox' | 'mcp_server' | 'claude_code' | 'codex' | 'antigravity' | 'routing';
  title: string;
  description: string;
  targetPath: string;
  language: string;
  content: string;
}

export interface AuthSessionStatus {
  role: 'teacher' | 'researcher';
  adminConfiguredViaEnv: boolean;
  adminClaimed: boolean;
  canLaunchCampaigns: boolean;
  canManageModels: boolean;
}

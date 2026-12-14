import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Unlock,
  XCircle,
} from 'lucide-react';
import { resolveResourceHref } from '../data/languagePageResources';
import type {
  AdaptiveSimulationSummary,
  AuditLogEntry,
  AuthSessionStatus,
  BudgetAndSafetyConfig,
  DatasetQualityReport,
  InterventionFinding,
  ModelEvaluationResult,
  PlaybookEntry,
  ResearchCampaign,
} from '../types/research';
import { IntegrationKitView } from './IntegrationKitView';

type ResearchTab =
  | 'overview'
  | 'models'
  | 'dataset'
  | 'interventions'
  | 'adaptive'
  | 'playbook'
  | 'safety'
  | 'ecosystem';

interface ResearchOverviewPayload {
  activeModel: ModelEvaluationResult;
  models: ModelEvaluationResult[];
  campaigns: ResearchCampaign[];
  playbook: PlaybookEntry[];
  datasetQuality: DatasetQualityReport;
  interventions: InterventionFinding[];
  adaptiveSimulation: AdaptiveSimulationSummary;
  safety: BudgetAndSafetyConfig;
  auditLog: AuditLogEntry[];
}

interface ResearchWorkspaceProps {
  authToken: string | null;
  authStatus: AuthSessionStatus;
  onAuthChange: (token: string | null) => void;
  onActiveModelChanged: () => void;
}

export const ResearchWorkspace: React.FC<ResearchWorkspaceProps> = ({
  authToken,
  authStatus,
  onAuthChange,
  onActiveModelChanged,
}) => {
  const [activeTab, setActiveTab] = useState<ResearchTab>('overview');
  const [data, setData] = useState<ResearchOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBanner, setActionBanner] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  // Auth form state
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Campaign launch form state
  const [campTitle, setCampTitle] = useState('Hierarchical Mixed-Effects + Conformal Calibration Check');
  const [campDomain, setCampDomain] = useState<ResearchCampaign['targetDomain']>('wida_access');
  const [campHypothesis, setCampHypothesis] = useState(
    'Empirical Bayes grade-band shrinkage paired with split-conformal intervals reduces small-sample RMSE variance across K–2 and 9–12 cohorts.'
  );
  const [campExecMode, setCampExecMode] = useState<'local_cpu' | 'routed_hybrid'>('local_cpu');
  const [launchingCampaign, setLaunchingCampaign] = useState(false);

  // Model inspection state
  const [expandedModelId, setExpandedModelId] = useState<string | null>('mod-conformal-v3');

  // Playbook search & filter
  const [playbookQuery, setPlaybookQuery] = useState('');
  const [playbookOutcome, setPlaybookOutcome] = useState<'all' | PlaybookEntry['outcome']>('all');

  // Interactive PII scanner state
  const [piiSampleText, setPiiSampleText] = useState(
    'synthetic_id,grade_band,listening,speaking,reading,writing\nSYN-0001,3-5,3.8,3.3,2.6,2.3'
  );
  const [piiResult, setPiiResult] = useState<{
    clean: boolean;
    findings: Array<{ category: string; matchPreview: string; guidance: string }>;
  } | null>(null);

  // Interactive Suitability router state
  const [suitabilityTask, setSuitabilityTask] = useState(
    'Compare hierarchical mixed-effects vs conformal GAM splines for WIDA Writing growth trajectories'
  );
  const [suitabilityResult, setSuitabilityResult] = useState<{
    recommendedForAlphaLab: boolean;
    confidence: string;
    matchedSignals: string[];
    estimatedCostUsd: number;
    recommendedTier: string;
    rationale: string;
  } | null>(null);

  // Budget form local draft
  const [perCampCapDraft, setPerCampCapDraft] = useState('2.50');
  const [monthlyCapDraft, setMonthlyCapDraft] = useState('25.00');

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/alphalab/research/overview');
      const json: ResearchOverviewPayload = await res.json();
      setData(json);
      setPerCampCapDraft(json.safety.perCampaignLimitUsd.toFixed(2));
      setMonthlyCapDraft(json.safety.monthlyCumulativeLimitUsd.toFixed(2));
      setLoading(false);
    } catch {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Poll automatically while any campaign is running
  const hasRunningCampaign = Boolean(data?.campaigns.some((c) => c.status === 'running'));
  useEffect(() => {
    if (!hasRunningCampaign) return;
    const interval = setInterval(() => {
      fetchOverview();
    }, 1000);
    return () => clearInterval(interval);
  }, [hasRunningCampaign, fetchOverview]);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) h['Authorization'] = `Bearer ${authToken}`;
    return h;
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setActionBanner(null);
    const endpoint = '/api/alphalab/auth/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionBanner({ type: 'error', message: json.error || 'Authentication failed.' });
      } else {
        setPasscodeInput('');
        onAuthChange(json.token);
        setActionBanner({
          type: 'ok',
          message: 'Signed in as District Researcher. Administrative research controls unlocked.',
        });
      }
    } catch {
      setActionBanner({ type: 'error', message: 'Network error during authentication.' });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await fetch('/api/alphalab/auth/logout', { method: 'POST', headers: authHeaders() });
    onAuthChange(null);
    setActionBanner({ type: 'ok', message: 'Returned to read-only Teacher permissions.' });
  };

  const handleLaunchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaunchingCampaign(true);
    setActionBanner(null);
    try {
      const res = await fetch('/api/alphalab/research/campaigns', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: campTitle,
          targetDomain: campDomain,
          hypothesis: campHypothesis,
          executionMode: campExecMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionBanner({ type: 'error', message: json.error || 'Campaign launch blocked.' });
      } else {
        setActionBanner({
          type: 'ok',
          message: `Launched isolated AlphaLab campaign ${json.campaign.id}. Live 6-agent pipeline running.`,
        });
        await fetchOverview();
      }
    } catch {
      setActionBanner({ type: 'error', message: 'Failed to connect to research campaign queue.' });
    } finally {
      setLaunchingCampaign(false);
    }
  };

  const handleCancelCampaign = async (campaignId: string) => {
    const res = await fetch(`/api/alphalab/research/campaigns/${encodeURIComponent(campaignId)}/cancel`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionBanner({ type: 'error', message: json.error || 'Unable to cancel campaign.' });
    } else {
      setActionBanner({ type: 'ok', message: `Campaign ${campaignId} halted cleanly.` });
      await fetchOverview();
    }
  };

  const handlePromoteModel = async (modelId: string) => {
    setActionBanner(null);
    const res = await fetch(`/api/alphalab/research/models/${encodeURIComponent(modelId)}/promote`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionBanner({ type: 'error', message: json.error || 'Model promotion blocked.' });
    } else {
      setActionBanner({
        type: 'ok',
        message: `Promoted ${json.activeModel.name} (${json.activeModel.version}) to Teacher View.`,
      });
      await fetchOverview();
      onActiveModelChanged();
    }
  };

  const handleRollbackModel = async () => {
    setActionBanner(null);
    const res = await fetch('/api/alphalab/research/models/rollback', {
      method: 'POST',
      headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionBanner({ type: 'error', message: json.error || 'Rollback failed.' });
    } else {
      setActionBanner({
        type: 'ok',
        message: `Rolled back active sandbox model to ${json.activeModel.name} (${json.activeModel.version}).`,
      });
      await fetchOverview();
      onActiveModelChanged();
    }
  };

  const handleUpdateSafety = async (patch: Record<string, unknown>) => {
    setActionBanner(null);
    const res = await fetch('/api/alphalab/research/safety', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionBanner({ type: 'error', message: json.error || 'Unable to update safety policy.' });
    } else {
      setActionBanner({ type: 'ok', message: 'Security and spending guardrails updated.' });
      await fetchOverview();
    }
  };

  const handleRunPiiScan = async (sampleToTest?: string) => {
    const text = sampleToTest ?? piiSampleText;
    if (sampleToTest !== undefined) setPiiSampleText(sampleToTest);
    const res = await fetch('/api/alphalab/research/pii-scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sample: text }),
    });
    const json = await res.json();
    setPiiResult(json);
  };

  const handleRunSuitability = async (taskToTest?: string) => {
    const text = taskToTest ?? suitabilityTask;
    if (taskToTest !== undefined) setSuitabilityTask(taskToTest);
    const res = await fetch('/api/alphalab/research/suitability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task: text }),
    });
    const json = await res.json();
    setSuitabilityResult(json);
  };

  const navItems: Array<{ id: ResearchTab; label: string }> = [
    { id: 'overview', label: 'Overview & Campaigns' },
    { id: 'models', label: 'Model Comparison & Registry' },
    { id: 'dataset', label: 'Dataset Quality & Privacy' },
    { id: 'interventions', label: 'Intervention Research' },
    { id: 'adaptive', label: 'Adaptive Learning Lab' },
    { id: 'playbook', label: 'Research Playbook' },
    { id: 'safety', label: 'Security, Budget & Routing' },
    { id: 'ecosystem', label: 'macOS & MCP Ecosystem Kit' },
  ];

  if (loading || !data) {
    return (
      <main className="max-w-[1440px] mx-auto px-6 py-10">
        <div className="h-96 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </main>
    );
  }

  const gradeBandChartData = (['K-2', '3-5', '6-8', '9-12'] as const).map((band) => {
    const ensemble = data.models.find((m) => m.id === 'mod-conformal-v3');
    const ridge = data.models.find((m) => m.id === 'mod-ridge-v2');
    const baseline = data.models.find((m) => m.id === 'mod-baseline-v1');
    return {
      band,
      ConformalEnsemble: ensemble?.metrics.subgroupRmse[band] ?? 0,
      Ridge: ridge?.metrics.subgroupRmse[band] ?? 0,
      Baseline: baseline?.metrics.subgroupRmse[band] ?? 0,
    };
  });

  const filteredPlaybook = data.playbook.filter((entry) => {
    const matchesOutcome = playbookOutcome === 'all' || entry.outcome === playbookOutcome;
    const q = playbookQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      entry.title.toLowerCase().includes(q) ||
      entry.domain.toLowerCase().includes(q) ||
      entry.keyFinding.toLowerCase().includes(q);
    return matchesOutcome && matchesQuery;
  });

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8">
      {/* Workspace Header & Role-Based Access Gate */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs font-medium text-slate-500">
            Data Analysis / Advanced Research &amp; Model Intelligence · AlphaLab Adversarial Methodology
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 mt-1">
            The Language Page Research Workspace
          </h1>
        </div>

        {/* Inline Server-Verified RBAC Access Control */}
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center gap-3">
          {authStatus.role === 'researcher' ? (
            <>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800">
                <Unlock className="w-4 h-4" aria-hidden="true" />
                <span>District Researcher Authorized · Administrative controls active</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Lock Controls
              </button>
            </>
          ) : (
            <form onSubmit={handleAuthSubmit} className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <Lock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>
                  {authStatus.adminClaimed
                    ? 'Researcher Sign-In:'
                    : 'Researcher sign-in is not configured on this server.'}
                </span>
              </div>
              <label htmlFor="researcher-passcode" className="sr-only">
                Researcher passcode
              </label>
              <input
                id="researcher-passcode"
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode"
                className="h-8 px-2.5 text-xs border border-slate-300 rounded-md bg-white text-slate-900 w-44"
                required
                disabled={!authStatus.adminClaimed}
              />
              <button
                type="submit"
                disabled={authSubmitting || !authStatus.adminClaimed}
                className="h-8 px-3 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                Unlock Research
              </button>
            </form>
          )}
        </div>
      </div>

      {actionBanner && (
        <div
          role="status"
          className={`mt-4 px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
            actionBanner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{actionBanner.message}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-xs font-medium underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Sidebar + Content Layout */}
      <div className="mt-6 flex flex-col lg:flex-row gap-8 items-start">
        <aside aria-label="Research Workspace Sections" className="w-full lg:w-64 shrink-0">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`text-left px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-blue-800 border border-slate-200 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80 border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Compact Governance Note */}
          <div className="hidden lg:block mt-6 pt-6 border-t border-slate-200 space-y-2 text-xs text-slate-500 leading-relaxed">
            <div className="font-semibold text-slate-700">Active Sandbox Model (not production)</div>
            <div className="font-mono text-slate-800">{data.activeModel.version}</div>
            <div>{data.activeModel.name}</div>
            <div className="pt-2 text-amber-800">
              All experiments default to isolated synthetic benchmark datasets (0 PII).
            </div>
          </div>
        </aside>

        <section className="flex-1 min-w-0 space-y-6">
          {/* TAB 1: OVERVIEW & ACTIVE CAMPAIGNS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4-Column KPI Row */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                <div>
                  <div className="text-xs font-medium text-slate-500">Promoted Model RMSE</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">
                    {data.activeModel.metrics.rmse.toFixed(3)}
                  </div>
                  <div className="mt-1 text-xs text-emerald-800 font-medium tabular-nums">
                    +{data.activeModel.metrics.baselineImprovementPct}% vs. baseline
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">80% Conformal Coverage</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">
                    {data.activeModel.metrics.coverage80}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    90% coverage: {data.activeModel.metrics.coverage90}% (held-out N=60)
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Monthly Research Spend</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">
                    ${data.safety.currentMonthlySpendUsd.toFixed(2)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    Cap ${data.safety.monthlyCumulativeLimitUsd.toFixed(2)} · Per-run ${data.safety.perCampaignLimitUsd.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Validation Integrity</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-950">
                    {data.activeModel.validationChecks.filter((c) => c.passed).length}/
                    {data.activeModel.validationChecks.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    0 PII · 0 ID overlap · 0 temporal leakage
                  </div>
                </div>
              </div>

              {/* Launch Isolated Campaign Form */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-950">
                      Launch Isolated AlphaLab Adversarial Campaign
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Executes Supervisor → Explorer → Builder → Critic → Tester → Strategist asynchronously on the isolated synthetic workspace.
                    </p>
                  </div>
                  <div className="text-xs font-medium text-slate-600">
                    {authStatus.canLaunchCampaigns
                      ? 'Authorized to launch'
                      : 'Unlock Researcher Access above to launch'}
                  </div>
                </div>

                <form onSubmit={handleLaunchCampaign} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="camp-title" className="block text-xs font-semibold text-slate-700">
                      Campaign Title
                    </label>
                    <input
                      id="camp-title"
                      type="text"
                      value={campTitle}
                      onChange={(e) => setCampTitle(e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="camp-domain" className="block text-xs font-semibold text-slate-700">
                        Research Domain
                      </label>
                      <select
                        id="camp-domain"
                        value={campDomain}
                        onChange={(e) => setCampDomain(e.target.value as ResearchCampaign['targetDomain'])}
                        className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                      >
                        <option value="wida_access">WIDA ACCESS Growth</option>
                        <option value="state_assessments">State Assessments</option>
                        <option value="instructional_interventions">Instructional Interventions</option>
                        <option value="adaptive_learning">Adaptive Learning (BKT/IRT)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="camp-mode" className="block text-xs font-semibold text-slate-700">
                        Execution &amp; Cost Tier
                      </label>
                      <select
                        id="camp-mode"
                        value={campExecMode}
                        onChange={(e) => setCampExecMode(e.target.value as 'local_cpu' | 'routed_hybrid')}
                        className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                      >
                        <option value="local_cpu">Local CPU ($0.00)</option>
                        <option value="routed_hybrid">Routed Hybrid ($0.28 · Approval Gated)</option>
                      </select>
                    </div>
                  </div>

                  <div className="md:col-span-2 space-y-1.5">
                    <label htmlFor="camp-hyp" className="block text-xs font-semibold text-slate-700">
                      Testable Scientific Hypothesis (Scanned for PII Before Execution)
                    </label>
                    <textarea
                      id="camp-hyp"
                      rows={2}
                      value={campHypothesis}
                      onChange={(e) => setCampHypothesis(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                      required
                    />
                  </div>

                  <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-slate-500">
                      Candidate models are never auto-promoted; human researcher review is enforced after Tester approval.
                    </div>
                    <button
                      type="submit"
                      disabled={launchingCampaign || !authStatus.canLaunchCampaigns}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>{launchingCampaign ? 'Starting...' : 'Run Isolated Campaign'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Active & Historical Campaigns List */}
              <div className="space-y-4">
                {data.campaigns.map((camp) => (
                  <article key={camp.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500 font-mono">
                          {camp.id} · {camp.executionMode === 'local_cpu' ? 'Local CPU ($0.00)' : `Routed ($${camp.estimatedCostUsd.toFixed(2)})`} · {camp.reproducibilityFingerprint}
                        </div>
                        <h3 className="text-base font-semibold text-slate-950 mt-0.5">{camp.title}</h3>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-semibold ${
                            camp.status === 'completed'
                              ? 'text-emerald-800'
                              : camp.status === 'running'
                                ? 'text-blue-700'
                                : 'text-red-700'
                          }`}
                        >
                          Status: {camp.status.toUpperCase()}
                        </span>

                        {camp.status === 'running' && authStatus.canLaunchCampaigns && (
                          <button
                            type="button"
                            onClick={() => handleCancelCampaign(camp.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cancel Campaign</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex flex-wrap justify-between gap-2">
                      <span>Hypothesis: {camp.hypothesis}</span>
                      <span className="font-medium text-slate-700">{camp.datasetNotice}</span>
                    </div>

                    {camp.duplicateWarning && (
                      <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
                        Playbook Deduplication Notice: {camp.duplicateWarning}
                      </div>
                    )}

                    {/* 6-Role Adversarial Pipeline Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-200">
                      {camp.stages.map((stage) => (
                        <div key={stage.role} className="bg-white p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">{stage.role}</span>
                            <span
                              className={`text-xs font-medium ${
                                stage.status === 'completed'
                                  ? 'text-emerald-700'
                                  : stage.status === 'running'
                                    ? 'text-blue-700'
                                    : stage.status === 'skipped'
                                      ? 'text-red-700'
                                      : 'text-slate-400'
                              }`}
                            >
                              {stage.status}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">{stage.modelUsed}</div>
                          <p className="text-xs text-slate-700 leading-relaxed">{stage.summary}</p>
                          {stage.findings.length > 0 && (
                            <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                              {stage.findings.map((f) => (
                                <li key={f}>{f}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: MODEL COMPARISON & VERSION REGISTRY */}
          {activeTab === 'models' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-950">
                      Competing Model Evaluation &amp; Version Registry
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Evaluated on held-out unseen synthetic learners (N=60, SY 2025–26). Complex models must beat the transparent baseline and pass all 8 adversarial gates.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!authStatus.canManageModels}
                    onClick={handleRollbackModel}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Rollback Active Model</span>
                  </button>
                </div>

                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th scope="col" className="py-3 px-6">Model &amp; Version</th>
                        <th scope="col" className="py-3 px-3 text-right">RMSE</th>
                        <th scope="col" className="py-3 px-3 text-right">MAE</th>
                        <th scope="col" className="py-3 px-3 text-right">R²</th>
                        <th scope="col" className="py-3 px-3 text-right">80% Cov.</th>
                        <th scope="col" className="py-3 px-3 text-right">Brier (≥4.5)</th>
                        <th scope="col" className="py-3 px-3 text-right">vs. Base</th>
                        <th scope="col" className="py-3 px-3">Gates</th>
                        <th scope="col" className="py-3 px-6 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {data.models.map((m) => {
                        const isExpanded = expandedModelId === m.id;
                        const passedCount = m.validationChecks.filter((c) => c.passed).length;
                        return (
                          <React.Fragment key={m.id}>
                            <tr className="hover:bg-slate-50/70">
                              <td className="py-3.5 px-6">
                                <button
                                  type="button"
                                  onClick={() => setExpandedModelId(isExpanded ? null : m.id)}
                                  className="text-left group cursor-pointer"
                                >
                                  <div className="font-semibold text-slate-950 group-hover:text-blue-700 inline-flex items-center gap-1.5">
                                    <span>{m.name}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                    )}
                                  </div>
                                  <div className="text-xs text-slate-500 font-mono">
                                    {m.version} · {m.family} ·{' '}
                                    <span
                                      className={
                                        m.status === 'promoted'
                                          ? 'text-emerald-700 font-semibold'
                                          : 'text-slate-600'
                                      }
                                    >
                                      {m.status}
                                    </span>
                                  </div>
                                </button>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-950">
                                {m.metrics.rmse.toFixed(3)}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {m.metrics.mae.toFixed(3)}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {m.metrics.r2.toFixed(3)}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {m.metrics.coverage80}%
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {m.metrics.brierScore45.toFixed(3)}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                                <span
                                  className={
                                    m.metrics.baselineImprovementPct > 0
                                      ? 'text-emerald-700 font-semibold'
                                      : m.metrics.baselineImprovementPct < 0
                                        ? 'text-red-700'
                                        : 'text-slate-500'
                                  }
                                >
                                  {m.metrics.baselineImprovementPct > 0 ? '+' : ''}
                                  {m.metrics.baselineImprovementPct}%
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-xs font-mono tabular-nums">
                                <span className={m.allChecksPassed ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                                  {passedCount}/{m.validationChecks.length}
                                </span>
                              </td>
                              <td className="py-3.5 px-6 text-right">
                                {m.status === 'promoted' ? (
                                  <span className="text-xs font-semibold text-emerald-700">Active in Teacher View</span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!authStatus.canManageModels}
                                    onClick={() => handlePromoteModel(m.id)}
                                    className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md disabled:opacity-45 whitespace-nowrap cursor-pointer"
                                  >
                                    Promote
                                  </button>
                                )}
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="bg-slate-50/70">
                                <td colSpan={9} className="px-6 py-4 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                                    <span>{m.methodologySummary}</span>
                                    <span className="font-mono text-slate-500">Hash: {m.reproducibilityHash}</span>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {m.validationChecks.map((chk) => (
                                      <div
                                        key={chk.id}
                                        className="bg-white border border-slate-200 rounded-md p-3 flex items-start gap-2.5"
                                      >
                                        {chk.passed ? (
                                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                                        ) : (
                                          <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                                        )}
                                        <div className="min-w-0">
                                          <div className="text-xs font-semibold text-slate-900">
                                            {chk.name} · <span className="font-mono font-normal text-slate-600">{chk.metricValue}</span>
                                          </div>
                                          <div className="text-xs text-slate-500 mt-0.5">{chk.detail}</div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Grade-Band Subgroup Parity Chart */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-950">
                    Subgroup Performance Parity: Held-Out RMSE by Grade Band (Lower is Better)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verifies balanced prediction error across K–2, 3–5, 6–8, and 9–12 grade bands without overfit divergence.
                  </p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={gradeBandChartData} margin={{ top: 8, right: 20, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="band" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="ConformalEnsemble" name="Conformal Ensemble" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Ridge" name="Ridge Regression" fill="#0F766E" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Baseline" name="Persistence Baseline" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DATASET QUALITY & FERPA PRIVACY AUDIT */}
          {activeTab === 'dataset' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div>
                  <div className="text-xs font-medium text-amber-800">
                    Synthetic Research Benchmark · FERPA / COPPA Separation Enforced
                  </div>
                  <h2 className="text-lg font-semibold text-slate-950 mt-1">
                    {data.datasetQuality.datasetName}
                  </h2>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-200">
                  <div>
                    <div className="text-xs text-slate-500">Synthetic Learners</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-950 mt-0.5">
                      {data.datasetQuality.totalStudents}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Total Annual Records</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-950 mt-0.5">
                      {data.datasetQuality.totalObservations}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Train/Test ID Overlap</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                      {data.datasetQuality.studentOverlapBetweenSplits}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">PII Scanner Status</div>
                    <div className="text-sm font-semibold text-emerald-800 mt-1.5">
                      {data.datasetQuality.piiScanStatus}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-xs">
                  {(['K-2', '3-5', '6-8', '9-12'] as const).map((band) => (
                    <div key={band} className="bg-slate-50 border border-slate-200 rounded-md p-3">
                      <div className="text-slate-500">Grade Band {band}</div>
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        N = {data.datasetQuality.gradeBandCounts[band]}
                      </div>
                    </div>
                  ))}
                </div>

                {data.datasetQuality.smallSampleWarnings.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-md p-4 space-y-1">
                    <div className="text-xs font-semibold text-amber-900">Small-Sample Diagnostics</div>
                    <ul className="text-xs text-amber-900 list-disc pl-4 space-y-1">
                      {data.datasetQuality.smallSampleWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Interactive FERPA / COPPA PII Ingestion Guardrail Tester */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-950">
                      Live FERPA / COPPA PII Ingestion Guardrail Test
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Test the server-side privacy scanner that blocks student names, emails, SSNs, DOBs, and SASIDs before any dataset or prompt enters AlphaLab.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleRunPiiScan(
                          'synthetic_id,grade_band,listening,speaking,reading,writing\nSYN-0042,6-8,4.6,3.7,3.5,2.7'
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      Load Clean Synthetic CSV
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleRunPiiScan(
                          'student_name,sasid,dob,parent_email\nMaria Lopez,984421,dob: 2015-04-12,parent@example.org'
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md cursor-pointer"
                    >
                      Test Restricted PII Sample
                    </button>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={piiSampleText}
                  onChange={(e) => setPiiSampleText(e.target.value)}
                  aria-label="Dataset or prompt sample to scan for PII"
                  className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg bg-white text-slate-900"
                />

                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-500">
                    Re-identification safeguard: {data.datasetQuality.reidentificationRisk}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRunPiiScan()}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Run Privacy Scan
                  </button>
                </div>

                {piiResult && (
                  <div
                    className={`p-4 rounded-lg border text-xs space-y-2 ${
                      piiResult.clean
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <div className="font-semibold flex items-center gap-2">
                      {piiResult.clean ? (
                        <>
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          <span>PASS — Zero educational PII detected. Eligible for isolated research workspace.</span>
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                          <span>BLOCKED — Restricted educational identifiers detected. Ingestion halted.</span>
                        </>
                      )}
                    </div>
                    {piiResult.findings.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1">
                        {piiResult.findings.map((f, i) => (
                          <li key={`${f.category}-${i}`}>
                            <strong>{f.category}</strong> ({f.matchPreview}): {f.guidance}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: INSTRUCTIONAL INTERVENTION RESEARCH */}
          {activeTab === 'interventions' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-950">
                  Instructional Intervention Research (Evidence-Tiered Findings)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Baseline-adjusted regression estimates on the N=240 synthetic practice dataset. Observational and propensity-adjusted associations are explicitly separated from proven causal effects.
                </p>
              </div>

              <div className="divide-y divide-slate-200">
                {data.interventions.map((item) => (
                  <article key={item.id} className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-slate-500 font-medium">
                        <span className="text-slate-900 font-semibold">{item.domain}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="text-blue-800">{item.evidenceTier}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">N={item.sampleSize} ({item.pValueDisplay})</span>
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-emerald-800">
                        +{item.associatedGainPerYear.toFixed(2)} WIDA pts/yr (95% CI {item.ciLow.toFixed(2)}–{item.ciHigh.toFixed(2)})
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-slate-950">{item.strategyName}</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                      <div>
                        <div className="font-semibold text-slate-700">Mapped Language Page Resource</div>
                        <a
                          href={resolveResourceHref(item.languagePageResource, item.domain)}
                          className="inline-flex items-center gap-1 text-[#1d4ed8] font-semibold hover:underline mt-0.5"
                        >
                          <span>{item.languagePageResource}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-700">Scaffold Fading Guidance</div>
                        <p className="text-slate-600 mt-0.5">{item.scaffoldFadingGuidance}</p>
                      </div>
                    </div>

                    <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                      Causal Guardrail: {item.causalCaution}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: ADAPTIVE LEARNING LAB (THE LANGUAGE PAGE + EDUWONDERLAB) */}
          {activeTab === 'adaptive' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    {data.adaptiveSimulation.platformScope} · Synthetic Cohort N={data.adaptiveSimulation.cohortSize}
                  </div>
                  <h2 className="text-lg font-semibold text-slate-950 mt-0.5">
                    Adaptive Learning Optimization: BKT + 2PL IRT + Elo Mastery Simulation
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Optimizes for 14-day delayed transfer retention and grade-level cognitive demand rather than clicks or time on site. Evaluated strictly in simulation before any student-facing rollout.
                  </p>
                  <div className="mt-3 bg-[#e6f6f6] border border-[#0f8b8d]/30 rounded-lg px-4 py-2.5 text-xs text-[#17324d]">
                    <strong>Classroom takeaway:</strong> Pairing spaced vocabulary retrieval with gradual scaffold fading yields higher 14-day transfer than static linear practice without sacrificing grade-level rigor.
                  </div>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.adaptiveSimulation.curve} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="session" tick={{ fontSize: 12, fill: '#475569' }} label={{ value: 'Practice Session', position: 'insideBottom', offset: -4, fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} unit="%" />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="bktSpacedFadingMastery" name="BKT + Spaced Retrieval + Scaffold Fading" stroke="#1D4ED8" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="eloAdaptiveMastery" name="Elo / 2PL IRT Difficulty Matching" stroke="#0F766E" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="staticLinearMastery" name="Static Linear Baseline" stroke="#94A3B8" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th scope="col" className="py-3 px-6">Adaptive Policy</th>
                        <th scope="col" className="py-3 px-4 text-right">14-Day Transfer</th>
                        <th scope="col" className="py-3 px-4 text-right">Mastery AUC</th>
                        <th scope="col" className="py-3 px-4 text-right">Cognitive Demand</th>
                        <th scope="col" className="py-3 px-4 text-right">Error Recovery</th>
                        <th scope="col" className="py-3 px-6">Evaluation Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {data.adaptiveSimulation.policies.map((p) => (
                        <tr key={p.name}>
                          <td className="py-3.5 px-6 font-semibold text-slate-950">{p.name}</td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-800">
                            {p.day14TransferRetentionPct}%
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {p.masteryEstimationAuc.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {p.cognitiveDemandScore}/100
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {p.errorRecoveryRatePct}%
                          </td>
                          <td className="py-3.5 px-6 text-xs text-slate-600">{p.recommendationNote}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: PERSISTENT RESEARCH PLAYBOOK */}
          {activeTab === 'playbook' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    value={playbookQuery}
                    onChange={(e) => setPlaybookQuery(e.target.value)}
                    placeholder="Search playbook findings, methods, or domains..."
                    className="w-full h-9 pl-9 pr-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['all', 'validated', 'rejected', 'inconclusive'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setPlaybookOutcome(status)}
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                        playbookOutcome === status
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {filteredPlaybook.map((entry) => (
                  <article key={entry.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-slate-500">
                        <span className="font-mono">{entry.id}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{entry.domain}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">{entry.fingerprint}</span>
                      </div>
                      <span
                        className={`font-semibold uppercase ${
                          entry.outcome === 'validated'
                            ? 'text-emerald-800'
                            : entry.outcome === 'rejected'
                              ? 'text-red-700'
                              : 'text-amber-800'
                        }`}
                      >
                        {entry.outcome}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-950">{entry.title}</h3>
                    <p className="text-sm text-slate-700 leading-relaxed">{entry.keyFinding}</p>
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">Methodology:</span> {entry.methodology}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <div className="font-semibold text-slate-700">Statistical Assumptions</div>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-600">
                          {entry.statisticalAssumptions.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-700">Limitations &amp; Next Experiment</div>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-600">
                          {entry.datasetLimitations.map((l) => (
                            <li key={l}>{l}</li>
                          ))}
                          <li className="text-blue-800 font-medium">Next: {entry.nextRecommendation}</li>
                        </ul>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: SECURITY, SPENDING CAPS, ROUTING & AUDIT LOG */}
          {activeTab === 'safety' && (
            <div className="space-y-6">
              {/* Enforceable Spending Caps & Emergency Kill Switch */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-950">
                      Enforceable Spending Limits, Sandbox Isolation &amp; Emergency Shutdown
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {data.safety.sandboxIsolationMode} · Timeout {data.safety.maxExecutionTimeoutSeconds}s
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!authStatus.canManageModels}
                    onClick={() =>
                      handleUpdateSafety({ emergencyKillSwitchActive: !data.safety.emergencyKillSwitchActive })
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer ${
                      data.safety.emergencyKillSwitchActive
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-red-700 hover:bg-red-800 text-white'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {data.safety.emergencyKillSwitchActive
                        ? 'Disengage Emergency Kill Switch'
                        : 'Engage Emergency Kill Switch'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-200">
                  <div className="space-y-1.5">
                    <label htmlFor="per-camp-cap" className="block text-xs font-semibold text-slate-700">
                      Per-Campaign Limit (USD)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="per-camp-cap"
                        type="number"
                        step="0.25"
                        min="0"
                        max="50"
                        value={perCampCapDraft}
                        onChange={(e) => setPerCampCapDraft(e.target.value)}
                        className="h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md w-28"
                      />
                      <button
                        type="button"
                        disabled={!authStatus.canManageModels}
                        onClick={() => handleUpdateSafety({ perCampaignLimitUsd: Number(perCampCapDraft) })}
                        className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-50 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="monthly-cap" className="block text-xs font-semibold text-slate-700">
                      Monthly Cumulative Cap (USD)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="monthly-cap"
                        type="number"
                        step="1"
                        min="0"
                        max="500"
                        value={monthlyCapDraft}
                        onChange={(e) => setMonthlyCapDraft(e.target.value)}
                        className="h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md w-28"
                      />
                      <button
                        type="button"
                        disabled={!authStatus.canManageModels}
                        onClick={() => handleUpdateSafety({ monthlyCumulativeLimitUsd: Number(monthlyCapDraft) })}
                        className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-50 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">Paid Routed Campaigns Gate</div>
                    <button
                      type="button"
                      disabled={!authStatus.canManageModels}
                      onClick={() =>
                        handleUpdateSafety({ paidCampaignsApproved: !data.safety.paidCampaignsApproved })
                      }
                      className={`h-9 px-3.5 text-xs font-medium rounded-md border transition-colors disabled:opacity-50 cursor-pointer ${
                        data.safety.paidCampaignsApproved
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-slate-50 border-slate-300 text-slate-700'
                      }`}
                    >
                      {data.safety.paidCampaignsApproved
                        ? 'Paid Campaigns: APPROVED (Capped)'
                        : 'Paid Campaigns: BLOCKED (Local CPU Only)'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Automatic Research Suitability Classifier */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-950">
                      Automatic Research Suitability Router (Claude Code / Codex / Antigravity)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Verifies when agents should invoke AlphaLab vs. handling routine coding or simple math directly.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRunSuitability('Fix navbar CSS padding and update README typo')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      Test Routine Task
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleRunSuitability(
                          'Benchmark Bayesian Knowledge Tracing vs Elo mastery with spaced repetition for K–8 English learners'
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                    >
                      Test Research Task
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={suitabilityTask}
                    onChange={(e) => setSuitabilityTask(e.target.value)}
                    aria-label="Task description to evaluate for AlphaLab suitability"
                    className="flex-1 h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleRunSuitability()}
                    className="h-10 px-4 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Assess Routing
                  </button>
                </div>

                {suitabilityResult && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5">
                    <div className="font-semibold text-slate-950">
                      Decision: {suitabilityResult.recommendedTier} · Est. Cost ${suitabilityResult.estimatedCostUsd.toFixed(2)}
                    </div>
                    <div className="text-slate-600">{suitabilityResult.rationale}</div>
                    <div className="text-slate-500">
                      Matched signals: {suitabilityResult.matchedSignals.join(' · ')}
                    </div>
                  </div>
                )}
              </div>

              {/* Cost-Aware Provider Routing Policy */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-950">
                    Multi-Provider Intelligent Model Routing Policy
                  </h3>
                </div>
                <div className="divide-y divide-slate-200 text-xs">
                  {data.safety.providerRoutingPolicy.map((tier) => (
                    <div key={tier.tier} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-4">
                        <div className="font-semibold text-slate-950 text-sm">{tier.tier}</div>
                        <div className="font-mono text-blue-800 mt-1">{tier.costProfile}</div>
                      </div>
                      <div className="md:col-span-8 space-y-1">
                        <div className="text-slate-700">
                          <strong>Scope:</strong> {tier.taskScope}
                        </div>
                        <div className="text-slate-700">
                          <strong>Preferred:</strong> {tier.preferredModel} · <strong>Fallback:</strong> {tier.fallbackModel}
                        </div>
                        <div className="text-slate-500">{tier.subscriptionNote}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Immutable Audit Log */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-950">Security &amp; Governance Audit Log</h3>
                </div>
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                        <th scope="col" className="py-2.5 px-6">Timestamp</th>
                        <th scope="col" className="py-2.5 px-4">Actor</th>
                        <th scope="col" className="py-2.5 px-4">Action</th>
                        <th scope="col" className="py-2.5 px-4">Outcome</th>
                        <th scope="col" className="py-2.5 px-6">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.auditLog.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2.5 px-6 font-mono text-slate-500 whitespace-nowrap">
                            {new Date(entry.timestamp).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                            {entry.actorRole}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">{entry.action}</td>
                          <td className="py-2.5 px-4 font-semibold">
                            <span
                              className={
                                entry.outcome === 'blocked' ? 'text-red-700' : 'text-emerald-700'
                              }
                            >
                              {entry.outcome}
                            </span>
                          </td>
                          <td className="py-2.5 px-6 text-slate-600">{entry.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: MACOS & AI ECOSYSTEM KIT */}
          {activeTab === 'ecosystem' && <IntegrationKitView />}
        </section>
      </div>
    </div>
  );
};

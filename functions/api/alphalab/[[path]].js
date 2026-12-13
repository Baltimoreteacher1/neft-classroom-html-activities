/* =============================================================================
 * /api/alphalab/* — backend for "Advanced Research & Model Intelligence".
 * Ported from the AI Studio Express server to a Pages Function. Everything it serves is SYNTHETIC (240 generated
 * learners, SYN-xxxx ids). It reads no student records and never feeds the production predictors.
 *
 * READ routes are open (synthetic data only, rate-limited). ADMIN routes need a researcher session, which is a signed
 * token issued only to a caller holding the existing TEACHER_KEY (or RESEARCH_ADMIN_PASSCODE). There is no public
 * admin registration. State persists in PLAN_DOCS under one key when the binding exists, else per-isolate memory.
 * ========================================================================== */

import {
  cancelCampaign,
  ensureAlphaLabInitialized,
  exportState,
  getActivePromotedModel,
  getAuditLog,
  getCampaigns,
  getModelsRegistry,
  getPlaybook,
  getSafetyConfig,
  importState,
  launchResearchCampaign,
  promoteModelVersion,
  rollbackToBaselineOrPrevious,
  updateSafetyConfig,
} from "../../_lib/alphalab/alphaLabEngine.ts";
import {
  assessResearchSuitability,
  getAuthStatus,
  loginResearcher,
  resolveRole,
  scanForEducationalPii,
} from "../../_lib/alphalab/authAndSecurity.ts";
import { getIntegrationArtifacts, INTEGRATION_NOTICE } from "../../_lib/alphalab/integrationKit.ts";
import {
  generateStudentForecast,
  getStatisticalEngine,
} from "../../_lib/alphalab/statisticalEngine.ts";
import {
  getDatasetQualityReport,
  getFeaturedSyntheticStudents,
} from "../../_lib/alphalab/syntheticData.ts";
import { generateTeacherActionBrief } from "../../_lib/alphalab/teacherBrief.ts";
import { createRateLimiter, json } from "../../_lib/http.js";

const STATE_KEY = "alphalab:v1:state";
const SYNTHETIC_NOTICE =
  "Synthetic research sandbox. Results come from generated data and are not predictions for real students. Models here never replace production predictors.";
const limited = createRateLimiter({ max: 120, windowMs: 60_000 });
const loginLimited = createRateLimiter({ max: 8, windowMs: 60_000 });
const ID_RE = /^SYN-\d{4}$/;

async function body(request) {
  try {
    const text = await request.text();
    if (text.length > 512 * 1024) return {};
    return JSON.parse(text || "{}");
  } catch {
    return {};
  }
}

async function persist(env) {
  if (!env.PLAN_DOCS) return;
  await env.PLAN_DOCS.put(STATE_KEY, exportState());
}

export async function onRequest({ request, env, params }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  const ip = request.headers.get("CF-Connecting-IP") || "anon";
  if (limited(ip)) return json({ error: "rate limited" }, 429, { "Retry-After": "60" });

  const route = `/${[].concat(params.path || []).join("/")}`;
  const method = request.method;
  ensureAlphaLabInitialized();
  if (env.PLAN_DOCS) importState(await env.PLAN_DOCS.get(STATE_KEY));

  try {
    // ---- auth
    if (route === "/auth/status" && method === "GET")
      return json(await getAuthStatus(env, request));
    if (route === "/auth/login" && method === "POST") {
      if (loginLimited(ip)) return json({ error: "Too many attempts. Wait a minute." }, 429);
      const r = await loginResearcher(env, String((await body(request)).passcode ?? ""));
      return r.ok
        ? json({ ok: true, token: r.token, role: "researcher" })
        : json({ error: r.error }, r.status);
    }
    if (route === "/auth/logout" && method === "POST") return json({ ok: true, role: "teacher" });

    // ---- open, synthetic, read-only
    if (route === "/health" && method === "GET") {
      const m = getActivePromotedModel();
      return json({
        status: "ok",
        syntheticOnly: true,
        activeSandboxModel: m.version,
        persisted: Boolean(env.PLAN_DOCS),
      });
    }
    if (route === "/teacher/profiles" && method === "GET") {
      const m = getActivePromotedModel();
      return json({
        isSyntheticDemonstration: true,
        notice: SYNTHETIC_NOTICE,
        activeModelVersion: m.version,
        activeModelName: m.name,
        profiles: getFeaturedSyntheticStudents(),
      });
    }
    let mm = route.match(/^\/teacher\/forecast\/([^/]+)$/);
    if (mm && method === "GET") {
      if (!ID_RE.test(mm[1]))
        return json(
          { error: "Invalid synthetic profile identifier. Expected format SYN-0001." },
          400,
        );
      const bundle = generateStudentForecast(mm[1], getActivePromotedModel());
      return bundle
        ? json({ ...bundle, notice: SYNTHETIC_NOTICE })
        : json({ error: "Synthetic learner profile not found." }, 404);
    }
    mm = route.match(/^\/teacher\/ai-brief\/([^/]+)$/);
    if (mm && method === "POST") {
      if (!ID_RE.test(mm[1])) return json({ error: "Invalid synthetic profile identifier." }, 400);
      const bundle = generateStudentForecast(mm[1], getActivePromotedModel());
      return bundle
        ? json(generateTeacherActionBrief(bundle))
        : json({ error: "Synthetic learner profile not found." }, 404);
    }
    if (route === "/research/overview" && method === "GET") {
      const engine = getStatisticalEngine();
      return json({
        notice: SYNTHETIC_NOTICE,
        activeModel: getActivePromotedModel(),
        models: getModelsRegistry(),
        campaigns: getCampaigns(),
        playbook: getPlaybook(),
        datasetQuality: getDatasetQualityReport(),
        interventions: engine.interventionFindings,
        adaptiveSimulation: engine.adaptiveSimulation,
        safety: getSafetyConfig(),
        auditLog: getAuditLog(),
      });
    }
    if (route === "/research/models" && method === "GET")
      return json({ activeModel: getActivePromotedModel(), models: getModelsRegistry() });
    if (route === "/research/dataset-quality" && method === "GET")
      return json(getDatasetQualityReport());
    if (route === "/research/interventions" && method === "GET") {
      const e = getStatisticalEngine();
      return json({
        isSyntheticDemonstration: true,
        interventions: e.interventionFindings,
        adaptiveSimulation: e.adaptiveSimulation,
      });
    }
    if (route === "/research/campaigns" && method === "GET")
      return json({ campaigns: getCampaigns() });
    if (route === "/research/playbook" && method === "GET")
      return json({ playbook: getPlaybook() });
    if (route === "/research/safety" && method === "GET")
      return json({ safety: getSafetyConfig(), auditLog: getAuditLog() });
    if (route === "/research/integration-kit" && method === "GET")
      return json({ notice: INTEGRATION_NOTICE, artifacts: getIntegrationArtifacts() });
    if (route === "/research/pii-scan" && method === "POST") {
      const b = await body(request);
      return json(
        scanForEducationalPii(typeof b.sample === "string" ? b.sample.slice(0, 10000) : ""),
      );
    }
    if (route === "/research/suitability" && method === "POST") {
      const b = await body(request);
      return json(
        assessResearchSuitability(typeof b.task === "string" ? b.task.slice(0, 2000) : ""),
      );
    }

    // ---- admin: researcher session required
    if (route.startsWith("/research/") && method !== "GET") {
      if (!env.TEACHER_KEY)
        return json({ error: "Researcher controls are not configured on this server." }, 503);
      if ((await resolveRole(env, request)) !== "researcher") {
        return json(
          {
            error:
              "Administrative research controls require an authenticated District Researcher session.",
            code: "RESEARCHER_ROLE_REQUIRED",
          },
          403,
        );
      }
      const b = await body(request);
      let out;
      if (route === "/research/campaigns" && method === "POST") {
        const domains = [
          "wida_access",
          "state_assessments",
          "instructional_interventions",
          "adaptive_learning",
        ];
        const r = launchResearchCampaign({
          title: typeof b.title === "string" ? b.title : "",
          hypothesis: typeof b.hypothesis === "string" ? b.hypothesis : "",
          targetDomain: domains.includes(b.targetDomain) ? b.targetDomain : "wida_access",
          executionMode: "local_cpu",
        });
        out = r.ok ? json({ campaign: r.campaign }, 201) : json({ error: r.error }, 400);
      } else if (
        (mm = route.match(/^\/research\/campaigns\/([^/]+)\/cancel$/)) &&
        method === "POST"
      ) {
        const r = cancelCampaign(decodeURIComponent(mm[1]));
        out = r.ok ? json({ ok: true }) : json({ error: r.error }, 400);
      } else if (
        (mm = route.match(/^\/research\/models\/([^/]+)\/promote$/)) &&
        method === "POST"
      ) {
        const r = promoteModelVersion(decodeURIComponent(mm[1]));
        out = r.ok ? json({ ok: true, activeModel: r.model }) : json({ error: r.error }, 400);
      } else if (route === "/research/models/rollback" && method === "POST") {
        out = json(rollbackToBaselineOrPrevious());
      } else if (route === "/research/safety" && method === "PATCH") {
        const num = (v) => (typeof v === "number" ? v : undefined);
        const bool = (v) => (typeof v === "boolean" ? v : undefined);
        const updated = updateSafetyConfig({
          perCampaignLimitUsd: num(b.perCampaignLimitUsd),
          monthlyCumulativeLimitUsd: num(b.monthlyCumulativeLimitUsd),
          paidCampaignsApproved: bool(b.paidCampaignsApproved),
          emergencyKillSwitchActive: bool(b.emergencyKillSwitchActive),
        });
        out = json({ safety: updated, auditLog: getAuditLog() });
      }
      if (out) {
        await persist(env);
        return out;
      }
    }
    return json({ error: "not found" }, 404);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "alphalab error" }, 500);
  }
}

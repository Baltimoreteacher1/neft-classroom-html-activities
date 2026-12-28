// Shared, deterministic state rules for the Lesson Resource Studio.
export const STUDIO_PHASES = ["prepare", "teach", "practice", "assess", "share"];

export function safeResourcePath(value) {
  if (typeof value !== "string" || !/^\/(?!\/)[^\\\u0000-\u001f]*$/.test(value)) return null;
  try {
    const path = decodeURIComponent(value.split(/[?#]/, 1)[0]);
    if (path.includes("\\") || path.startsWith("//") || path.split("/").some((part) => part === "." || part === "..")) return null;
    return value;
  } catch {
    return null;
  }
}

export function sessionIncludes(resource, session) {
  if (session === "all") return true;
  const value = String(resource.session || "1-2");
  const match = /^(\d+)(?:-(\d+))?$/.exec(value);
  if (!match) return false;
  const n = Number(session);
  return n >= Number(match[1]) && n <= Number(match[2] || match[1]);
}

export function normalizeStudioState(lessons, params, saved = {}, phases = STUDIO_PHASES) {
  saved = saved && typeof saved === "object" ? saved : {};
  const requested = params.get("lesson");
  const id = requested || saved.lessonId;
  const lesson = lessons.find((entry) => entry.id === id) || lessons[0];
  if (!lesson) return null;
  const sessions = (lesson.sessions || ["1"]).map(String);
  const requestedSession = params.get("session") || (requested ? "all" : saved.session) || "all";
  const session = requestedSession === "all" || sessions.includes(requestedSession)
    ? requestedSession : "all";
  const requestedPhase = params.get("phase") || (requested ? "all" : saved.phase) || "all";
  const phase = requestedPhase === "all" || phases.includes(requestedPhase) ? requestedPhase : "all";
  return { lessonId: lesson.id, session, phase };
}

export function studioUrl(location, state) {
  const url = new URL(location);
  url.searchParams.set("lesson", state.lessonId);
  url.searchParams.set("phase", state.phase);
  url.searchParams.set("session", state.session);
  return url;
}

export function availableResources(lesson, session = "all", phase = "all") {
  const partTwo = (lesson.variants || []).filter((v) => v.kind === "partTwo").flatMap((v) =>
    v.resources.map((r) => ({
      resourceId: `${v.id}:${r.key}`, key: r.key, href: r.href,
      title: `${r.title} · Part II`, type: "Part II", audience: "student",
      phase: ({ lesson: "teach", worksheet: "practice", worksheet2: "practice", practice: "practice", homework: "share" })[r.key],
      session: "2", purpose: `Open ${r.title.toLowerCase()} for the related Part II lesson.`,
      formats: ["HTML"], exists: true,
    })),
  );
  return [...(lesson.resources || []), ...partTwo].filter((r) =>
    r.phase && r.exists !== false && safeResourcePath(r.href) &&
    sessionIncludes(r, session) && (phase === "all" || r.phase === phase)
  );
}

export function phaseCounts(lesson, session, phases = STUDIO_PHASES) {
  const resources = availableResources(lesson, session);
  return Object.fromEntries(phases.map((phase) => [
    phase, resources.filter((r) => r.phase === phase).length,
  ]));
}

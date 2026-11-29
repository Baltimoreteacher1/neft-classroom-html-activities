// The Fluency Lab's optional investigation, run inside the Studio. The definitions, models, answer checking and flow are
// the source's own (math/fluency-lab/investigations); this file only supplies the Studio's language, links and storage:
// nothing is read from or written to the source's records or to Studio progress, and a half-finished run is remembered
// by this tab only (sessionStorage). The next step it suggests rests on the same evidence rules as the source.
import { U, u } from "../../../math/fluency-lab/investigations/copy.js";
import { say } from "../../../math/fluency-lab/investigations/engine.js";
import { mountInvestigation } from "../../../math/fluency-lab/investigations/flow.js";
import { nextStep } from "../../../math/fluency-lab/investigations/next-step.js";
import { investigationFor } from "../../../math/fluency-lab/investigations/registry.js";
import { sessionRunStore } from "../../../math/fluency-lab/investigations/run-store.js";
import { fluencyHref } from "./fluency-launch.js";
import { getFluencyMapping } from "./fluency-map.js";

/** Mount the investigation for `options.grade`/`options.sourceId` in `host`; returns a disposer, or null when there is none. */
export function mountInvestigationStage(host, options, lang = "en") {
  const def = investigationFor(options.grade, options.sourceId);
  if (!def) return null;
  const letters = lang === "es" ? "es" : "en";
  const linkOpts = { support: options.support, level: options.level, lang: options.lang, seed: options.seed, studio: options.studio };
  const prerequisite = getFluencyMapping(options.grade, options.sourceId)?.prerequisites?.[0] ?? null;
  const target = (a) => {
    if (a.type === "practice") return fluencyHref(options.grade, options.sourceId, { ...linkOpts, stage: "practice" });
    if (a.type === "learn") return fluencyHref(options.grade, options.sourceId, { ...linkOpts, stage: "model" });
    if (a.type === "skill" && prerequisite) return fluencyHref(prerequisite.grade, prerequisite.id, { ...linkOpts, studio: "", support: "more", stage: "practice" });
    return "";
  };
  const label = (a, kind) => {
    if (!a) return null;
    if (a.type === "resume" || a.type === "setting") return { ...a, label: u(a.type === "resume" ? "doResume" : "doSetting", letters) };
    const href = target(a);
    if (!href) return null;
    const text =
      a.type === "practice"
        ? u("doPractice", letters)
        : a.type === "learn"
          ? u(kind === "foundation" ? "nsFoundationNone" : "doLearn", letters)
          : u("nsFoundationDo", letters, { skill: prerequisite?.title ?? "" });
    return { ...a, label: text, href };
  };
  const nextStepFor = (snapshot) => {
    const step = nextStep(snapshot, {
      self: { grade: options.grade, id: options.sourceId },
      prerequisite: prerequisite ? { grade: prerequisite.grade, id: prerequisite.id } : null,
      nextOnPath: null,
      otherSetting: def.settings.length > 1,
      prefersSetting: false,
    });
    const primary = label(step.primary, step.kind) ?? label({ type: "practice" }, step.kind);
    return { kind: step.kind, reason: say(U[step.because], letters), primary, alternate: label(step.alternate, step.kind) };
  };
  const inner = document.createElement("div");
  host.replaceChildren(inner);
  const flow = mountInvestigation(inner, def, {
    variant: "class",
    lang: () => letters,
    store: sessionRunStore("mls", def.id),
    listen: options.grade <= 2 && "speechSynthesis" in window,
    nextStepFor,
    onAction: (a) => a.href && options.navigate?.(a.href),
    onExit: () => options.navigate?.(options.practiceHref),
  });
  return () => flow.destroy();
}

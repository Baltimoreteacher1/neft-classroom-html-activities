// Document Studio section for "Today's lesson kit" (template inst-lesson-kit). The kit itself is built by act-kit.js
// from authored content only; this file lays it out as document blocks and reads the content bundle that the Act
// view has loaded (act-sources.js), so a kit printed before the content arrived says so instead of going quiet.
import { bandOfGroup, focusOfGroup } from "./doc-sections-group.js";
import { absUrl, CALL, H, latestOf, OL, P, TBL, UL } from "./doc-ast.js";
import { getActSources } from "./act-sources.js";
import { buildKit } from "./act-kit.js";
import { bandForGrade } from "./practice.js";

const median = (xs) => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null;
};

/** Kit for the students in a Document Studio context: the chosen domain, else the group's most common focus. */
export function kitForContext(ctx) {
  const focus = focusOfGroup(ctx);
  const domain = ctx.domain || focus[0]?.domain;
  if (!domain) return null;
  const level = focus.find((f) => f.domain === domain)?.level ?? null;
  const band = bandOfGroup(ctx);
  const grade = ctx.students.map((s) => latestOf(s)).find((r) => r && bandForGrade(r.grade) === band)?.grade ?? null;
  const levels = ctx.students.map((s) => latestOf(s)?.domains[domain]?.level);
  return buildKit({
    domain,
    level: level ?? median(levels),
    grade,
    unit: ctx.unit || null,
    sources: getActSources(),
    groupName: ctx.groupName,
  });
}

export const KIT_SECTIONS = {
  lessonKit: {
    title: "Today's lesson kit",
    build(ctx) {
      const kit = kitForContext(ctx);
      if (!kit) return [P("No domain levels are on file, so no kit is suggested.")];
      const href = (l) => absUrl(ctx, l.href);
      return [
        P(kit.focus, { label: `Focus (${kit.domain}${kit.level != null ? `, around level ${kit.level.toFixed(1)}` : ""})` }),
        P(kit.objective, { label: "Language objective" }),
        ...(kit.kluChosen ? [] : [P(`Key Language Use: ${kit.klu} (default). Change it to match your unit.`, { note: true })]),
        H("Say it with these frames", 3),
        UL(kit.frames.length ? kit.frames : ["No authored frames were found for this band."]),
        TBL(
          "Short sequence",
          ["Step", "Minutes", "What to do", "Links"],
          [
            ...kit.sequence.map((s) => [s.phase, String(s.minutes), s.what, s.links.map((l) => `${l.title}: ${href(l)}`).join("; ") || "None"]),
            ["Exit check", String(kit.exitCheck.minutes), kit.exitCheck.text, kit.exitCheck.links.map((l) => `${l.title}: ${href(l)}`).join("; ") || "None"],
          ],
        ),
        H("Look for", 3),
        UL(kit.successCriteria),
        H("How to run it", 3),
        OL(kit.moves),
        ...(kit.thin.length
          ? [CALL(`Thin content: ${kit.thin.join(" ")}`, "warn")]
          : []),
        P("Every link goes to an existing page on the site. Frames and prompts are authored content, not generated.", { note: true }),
      ];
    },
  },
};

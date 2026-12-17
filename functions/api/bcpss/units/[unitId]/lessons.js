import { lessonLinkFields, loadLessonLinks } from "../../../../_lib/bcpss/lesson-links.js";
import { loadLessons, summarize } from "../../../../_lib/bcpss/lessons.js";
import { lessonWeek, loadModuleFacts, moduleOf } from "../../../../_lib/bcpss/module-facts.js";
import { badRequest, handler, json, notFound } from "../../../../_lib/http.js";

export const onRequest = handler({
  methods: ["GET"],
  async handle({ params }) {
    const unitId = String(params?.unitId || "").trim();
    if (!/^[a-zA-Z0-9_-]{2,80}$/.test(unitId)) return badRequest("Invalid unitId parameter.");
    const set = await loadLessons(unitId);
    if (!set) return notFound(`No lessons for unit "${unitId}".`);
    const links = await loadLessonLinks(unitId);
    const facts = await loadModuleFacts(unitId);
    return json(
      {
        unit_id: unitId,
        version: set.version,
        source: set.source,
        draft_notice:
          set.source === "draft_standards_based" ? "Draft: not yet reviewed by a teacher" : null,
        module: moduleOf(facts),
        lessons: set.lessons.map((l) => ({
          ...summarize(l),
          content_objective: l.content_objective || "",
          standards: l.standards || [],
          ...lessonLinkFields(links, l.id),
          module_week: lessonWeek(facts, l.id),
        })),
      },
      200,
      { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    );
  },
});

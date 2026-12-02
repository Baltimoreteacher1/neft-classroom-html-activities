import * as seed from "../../../../../data/bcpss-curriculum-seed.mjs";
import { TERMS } from "../../../../../db/seeds/bcpss/v2/terms.mjs";
import { buildWordJourneys } from "../../../../../shared/bcpss/word-journeys.mjs";
import { badRequest, handler, json, notFound } from "../../../../_lib/http.js";

const DATA = { terms: TERMS, units: seed.BCPSS_UNITS };

export const onRequest = handler({
  methods: ["GET"],
  async handle({ params }) {
    const unitId = String(params?.unitId || "").trim();
    if (!/^[a-zA-Z0-9_-]{2,80}$/.test(unitId)) return badRequest("Invalid unitId parameter.");
    const journeys = buildWordJourneys(DATA, unitId);
    if (!journeys) return notFound(`Unit "${unitId}" not found.`);
    return json(journeys, 200, {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    });
  },
});

import * as seed from "../../../../../data/bcpss-curriculum-seed.mjs";
import { buildLadder } from "../../../../../shared/bcpss/language-ladder.mjs";
import { badRequest, handler, json, notFound } from "../../../../_lib/http.js";

const DATA = {
  units: seed.BCPSS_UNITS,
  connections: seed.UNIT_CONNECTIONS,
  blueprints: seed.LANGUAGE_BLUEPRINTS,
};

export const onRequest = handler({
  methods: ["GET"],
  async handle({ params }) {
    const unitId = String(params?.unitId || "").trim();
    if (!/^[a-zA-Z0-9_-]{2,80}$/.test(unitId)) return badRequest("Invalid unitId parameter.");
    const ladder = buildLadder(DATA, unitId);
    if (!ladder) return notFound(`No language ladder for unit "${unitId}".`);
    return json(ladder, 200, {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    });
  },
});

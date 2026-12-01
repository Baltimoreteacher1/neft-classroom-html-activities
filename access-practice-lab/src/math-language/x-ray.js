// T1: Language X-ray (teacher tool). Grade 6 first.
//
// For one skill + seed, assembles everything a teacher would otherwise have to open five
// different places to see: the Situation (Layer 0), the authored traps and which ones have a
// mapped Error Detective case (F1/F5), and the home-language bridge status (F4). It computes
// nothing new -- every field here is read straight from an existing module, so the X-ray can
// never show a teacher a claim the rest of the product doesn't already make.
import { bridgeCardsFor } from "./bridge-cards.js";
import { routeFromMisconception } from "./diagnose.js";
import { situationFor, trapsFor } from "./situation.js";
import { tierNote } from "./tier.js";

export async function xRayFor(skill, params = {}, opts = {}) {
  const { problem, situation, source } = situationFor(skill.familyId, params, opts);
  const traps = trapsFor(problem);
  const trapRoutes = await Promise.all(
    traps.map(async (t) => ({
      ...t,
      route: await routeFromMisconception(skill, {
        mathClass: "incorrect",
        misconception: t.misconception,
      }),
    })),
  );
  const bridge = bridgeCardsFor(skill);
  return {
    skillId: skill.id,
    situationSource: source, // "native" | "adapter" -- a teacher-visible honesty signal
    situation,
    traps: trapRoutes,
    trapsRoutedCount: trapRoutes.filter((t) => t.route.routed).length,
    trapsTotalCount: trapRoutes.length,
    bridgeCards: bridge,
    bridgeReviewedCount: bridge.filter((c) => c.renderable).length,
    bridgeTotalCount: bridge.length,
    // What a teacher is allowed to conclude from everything above: rule-based, tested, not
    // validated against real student writing. Never upgraded without an actual two-human study.
    tierNotes: {
      situation: tierNote("layer0_situation"),
      classify: tierNote("layer1_classify"),
      trapHunter: tierNote("f1_trap_hunter"),
      bridgeCards: tierNote("f4_bridge_cards"),
      diagnoseRoute: tierNote("f5_diagnose_route"),
    },
  };
}

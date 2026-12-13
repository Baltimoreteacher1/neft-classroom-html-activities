import { MISSIONS_PART_A } from './missionsPartA';
import { MISSIONS_PART_B } from './missionsPartB';
import type { WorldQuestMission } from './types';

export const WORLDQUEST_MISSIONS: WorldQuestMission[] = [
  ...MISSIONS_PART_A,
  ...MISSIONS_PART_B,
];

export function getMissionById(
  id: string,
  customMissions: WorldQuestMission[] = []
): WorldQuestMission | undefined {
  return [...WORLDQUEST_MISSIONS, ...customMissions].find((m) => m.id === id);
}

export function getMissionCoverageSummary(missions: WorldQuestMission[] = WORLDQUEST_MISSIONS) {
  const countBy = <K extends string>(extractor: (m: WorldQuestMission) => K | K[]) => {
    const counts: Record<string, number> = {};
    for (const mission of missions) {
      const value = extractor(mission);
      const keys = Array.isArray(value) ? value : [value];
      for (const k of keys) {
        counts[k] = (counts[k] ?? 0) + 1;
      }
    }
    return counts;
  };

  return {
    totalMissions: missions.length,
    byContinent: countBy((m) => m.continent),
    byGradeBand: countBy((m) => m.gradeBand),
    byWidaKeyUse: countBy((m) => m.widaKeyUse),
    byTwrStrategy: countBy((m) => m.twrTask.strategy),
    bySubject: countBy((m) => m.subjects),
    byInterest: countBy((m) => m.interests),
    byGuide: countBy((m) => m.guideId),
  };
}

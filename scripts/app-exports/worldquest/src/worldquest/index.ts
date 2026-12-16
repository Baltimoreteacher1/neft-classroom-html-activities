import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { WorldQuestEmbed, type WorldQuestEmbedProps } from './components/WorldQuestEmbed';

export * from './types';
export * from './assets';
export * from './guidesAndInterests';
export * from './widaEngine';
export * from './storageAdapter';
export * from './aiClient';
export * from './missionEngine';
export * from './missions';
export * from './useWorldQuestStore';
export { WorldMap } from './components/WorldMap';
export { RouteMap } from './components/RouteMap';
export { QuickOnboarding } from './components/QuickOnboarding';
export { MissionRunner } from './components/MissionRunner';
export { ExplorerPassport } from './components/ExplorerPassport';
export { TeacherStudio } from './components/TeacherStudio';
export { FamilyMode } from './components/FamilyMode';
export { WorldQuestEmbed, type WorldQuestEmbedProps, type WorldQuestView } from './components/WorldQuestEmbed';

/**
 * Imperative mount helper for embedding WorldQuest inside static HTML pages
 * (such as https://thelanguagepage.com/access-practice-lab/future-language)
 * without duplicating site headers or navigation bars.
 */
export function mountWorldQuest(
  container: HTMLElement,
  props: WorldQuestEmbedProps = {}
): { unmount: () => void } {
  const root: Root = createRoot(container);
  root.render(
    React.createElement(WorldQuestEmbed, {
      showInternalTabs: true,
      ...props,
    })
  );
  return {
    unmount: () => root.unmount(),
  };
}

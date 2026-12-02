// The Class data destination: its leaf views, loaded the first time they are opened.
const lazy = (load, name) => () => load().then((m) => m[name]);

export const CLASS_DATA_DEST = {
  id: "classdata",
  label: "Class data",
  lead: "Assessment scores, trends and planning",
};

export const CLASS_DATA_TABS = [
  { id: "cd-overview", dest: "classdata", label: "Class overview", load: lazy(() => import("./view-classdata.js"), "renderClassOverview") },
  { id: "cd-trends", dest: "classdata", label: "Trends", load: lazy(() => import("./view-classdata.js"), "renderClassTrends") },
  { id: "cd-patterns", dest: "classdata", label: "Patterns", load: lazy(() => import("./view-classdata.js"), "renderClassPatterns") },
  { id: "cd-groups", dest: "classdata", label: "Groups", load: lazy(() => import("./view-classdata.js"), "renderClassGroups") },
  { id: "cd-analyses", dest: "classdata", label: "Analyses", load: lazy(() => import("./view-cd-analyses.js"), "renderClassAnalyses") },
  { id: "cd-plan", dest: "classdata", label: "Planning Studio", load: lazy(() => import("./view-cd-planning.js"), "renderClassPlanning") },
  { id: "cd-action", dest: "classdata", label: "Action plan", load: lazy(() => import("./view-cd-action.js"), "renderClassActionPlan") },
  { id: "cd-data", dest: "classdata", label: "Class data import", hidden: true, load: lazy(() => import("./view-cd-data.js"), "renderClassDataManager") },
];

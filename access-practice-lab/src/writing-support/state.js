// Per-visit state for the writing helpers. It lives only in memory: the learner's words and plan boxes are saved in
// the lab's own practice record, and everything here (which panel is open, chips placed, hints shown) is disposable.
export const wsState = {
  tool: new Map(), // task id -> open helper name
  built: new Map(), // task id -> chip ids placed, in order
  hints: new Map(), // task id -> hints shown
  marks: new Set(), // task ids whose connecting-word view is open
};
export const resetWritingState = () => {
  wsState.tool.clear();
  wsState.built.clear();
  wsState.hints.clear();
  wsState.marks.clear();
};

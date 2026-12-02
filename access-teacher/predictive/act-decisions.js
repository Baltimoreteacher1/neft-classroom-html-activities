// The teacher's choices on Act recommendations: accept, edit (their own wording, or a different target from the
// resources already offered) or dismiss. Stored in the studio's own per-mode workspace state (`ws.state.actDecisions`,
// saved by ws.save()), next to its other decisions. Pure: the caller passes the state object.
const MAX_TEXT = 300;
export const STATUSES = Object.freeze(["accepted", "dismissed"]);

const store = (state) => (state.actDecisions ||= {});

/** Merge `patch` ({ status?, text?, targetKey? }) into the saved decision for a recommendation id. */
export function decide(state, id, patch, now = new Date()) {
  const { at: _at, ...next } = store(state)[id] || {};
  if ("status" in patch) {
    if (patch.status === null) delete next.status;
    else if (STATUSES.includes(patch.status)) next.status = patch.status;
  }
  if ("text" in patch) {
    const t = String(patch.text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
    if (t) next.text = t;
    else delete next.text;
  }
  if ("targetKey" in patch) {
    if (patch.targetKey) next.targetKey = String(patch.targetKey).slice(0, 120);
    else delete next.targetKey;
  }
  if (Object.keys(next).length) store(state)[id] = { ...next, at: now.toISOString() };
  else delete store(state)[id];
  return store(state)[id] || null;
}

export const decisionFor = (state, id) => store(state)[id] || null;

/**
 * The recommendation as the teacher left it. A saved target applies only while it is still one of the offered
 * resources; otherwise the original stands, so a stale choice can never point somewhere that was not offered.
 */
export function effective(rec, decision) {
  const d = decision || {};
  let chosen = rec.item;
  let alternatives = rec.alternatives;
  if (d.targetKey && d.targetKey !== rec.item.key) {
    const alt = rec.alternatives.find((a) => a.key === d.targetKey);
    if (alt) {
      chosen = alt;
      alternatives = [rec.item, ...rec.alternatives.filter((a) => a !== alt)];
    }
  }
  return {
    ...rec,
    item: chosen,
    alternatives,
    summary: d.text || rec.summary,
    status: d.status || null,
    edited: Boolean(d.text) || chosen !== rec.item,
  };
}

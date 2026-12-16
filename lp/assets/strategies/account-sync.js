// A teacher's weeks, between this device and their account. Pure: no DOM, no fetch, so node tests read it.
// The account keeps an outline only: which activity on which day, and the kind of help. Week names, notes, results, and
// lessons or drafts made on this device never leave it, and bringing an outline back keeps the ones already here.
import { SUPPORTS } from "./workspace-store.js";

const SHARED = ["activity", "strategy", "pack"];
const MAX_ITEMS = 60;
const isRef = (v) => /^[a-z0-9][a-z0-9:._-]{0,79}$/.test(v);

/** The items an account or a team may hold, in order. */
const shareable = (plan) =>
  plan.items.filter((i) => SHARED.includes(i.kind) && isRef(i.ref)).slice(0, MAX_ITEMS);

/** The outline of a plan as the server accepts it, or null when the week has no date. */
export function outlineOf(plan) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.weekOf) || plan.id.length > 80) return null;
  return {
    id: plan.id,
    weekOf: plan.weekOf,
    items: shareable(plan).map((i, order) => ({
      kind: i.kind,
      ref: i.ref,
      ...(i.kind === "pack" ? { rev: i.rev >= 1 ? i.rev : 1 } : {}),
      day: i.day,
      support: SUPPORTS.includes(i.support) ? i.support : "frames",
      order,
    })),
  };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const newId = () => `i-${crypto.randomUUID().slice(0, 13)}`;

/** An outline as a plan on this device. Notes, results and device-only items of `mine` stay. */
export function applyOutline(outline, mine, updated) {
  const spare = mine ? shareable(mine) : [];
  const take = (o) => {
    const at = [
      spare.findIndex((i) => i.kind === o.kind && i.ref === o.ref && i.day === o.day),
      spare.findIndex((i) => i.kind === o.kind && i.ref === o.ref),
    ].find((n) => n >= 0);
    return at === undefined ? null : spare.splice(at, 1)[0];
  };
  const items = outline.items.map((o) => ({
    ...(take(o) ?? { id: newId(), note: "", done: false }),
    kind: o.kind,
    ref: o.ref,
    day: o.day,
    support: o.support,
    ...(o.rev ? { rev: o.rev } : {}),
  }));
  const kept = mine ? mine.items.filter((i) => !SHARED.includes(i.kind) || !isRef(i.ref)) : [];
  return {
    title: "",
    note: "",
    ...mine,
    id: outline.id,
    weekOf: outline.weekOf,
    items: [...items, ...kept].slice(0, MAX_ITEMS),
    updated,
  };
}

/**
 * What a sync does: `save` (outlines to send, each with the revision it replaces) and `bring` (plans to put on this
 * device). For a week that differs, the side changed last wins.
 */
export function planSync(plans, saved) {
  const theirs = new Map(saved.map((s) => [s.plan.id, s]));
  const out = { save: [], bring: [], undated: 0 };
  for (const p of plans) {
    const outline = outlineOf(p);
    const there = theirs.get(p.id);
    theirs.delete(p.id);
    if (!outline) out.undated += 1;
    else if (!there) out.save.push({ plan: outline, baseRevision: 0 });
    else if (same(outline, there.plan)) continue;
    else if (there.updatedAt > (Date.parse(p.updated) || 0))
      out.bring.push(applyOutline(there.plan, p, new Date(there.updatedAt).toISOString()));
    else out.save.push({ plan: outline, baseRevision: there.revision });
  }
  for (const s of theirs.values())
    out.bring.push(applyOutline(s.plan, null, new Date(s.updatedAt).toISOString()));
  return out;
}

/** A week as a team shares it: activities and days. No date, name or note. */
export const scopeOf = (plan) => ({
  id: plan.id.slice(0, 80),
  items: shareable(plan).map((i, order) => ({
    kind: i.kind,
    ref: i.ref,
    week: 1,
    order,
    day: i.day,
  })),
});
/** A shared plan as a new week on this device. */
export const planFromScope = (scope, { id, weekOf, title, updated }) => ({
  id,
  title,
  weekOf,
  note: "",
  updated,
  items: scope.items.map((i, n) => ({
    id: newId(),
    kind: i.kind,
    ref: i.ref,
    day: i.day ?? n % 5,
    support: "frames",
    note: "",
    done: false,
    ...(i.kind === "pack" ? { rev: 1 } : {}),
  })),
});

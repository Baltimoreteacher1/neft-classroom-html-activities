// Feature-flag helper for the Award Lab modules.
// Reads canonical defaults from shared/flags/registry.js and allows local dev/test overrides
// via localStorage ("accessPracticeLab:v1:award:flags") without ever enabling cloud egress by default.
import registry from "../flags/registry.js";

const OVERRIDE_KEY = "accessPracticeLab:v1:award:flags";
const BY_KEY = new Map(registry.flags.map((f) => [f.key, f]));

function readOverrides(store = globalThis.localStorage) {
  try {
    const raw = store?.getItem?.(OVERRIDE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function isFlagEnabled(key, overrides = null) {
  const flag = BY_KEY.get(key);
  if (!flag) return false;
  const ov = overrides ?? readOverrides();
  const base = typeof ov[key] === "boolean" ? ov[key] : Boolean(flag.default);
  if (!base) return false;
  for (const req of flag.requires || []) {
    if (!isFlagEnabled(req, ov)) return false;
  }
  return true;
}

export function setFlagOverride(key, value, store = globalThis.localStorage) {
  if (!BY_KEY.has(key)) return false;
  // Never allow client-side override to silently bypass student_content_egress without explicit teacher opt-in
  const ov = readOverrides(store);
  if (value === null || value === undefined) delete ov[key];
  else ov[key] = Boolean(value);
  try {
    store?.setItem?.(OVERRIDE_KEY, JSON.stringify(ov));
  } catch {}
  return true;
}

export function listAwardFlags(overrides = null) {
  return registry.flags
    .filter((f) => f.key.startsWith("award_"))
    .map((f) => ({
      key: f.key,
      description: f.description,
      enabled: isFlagEnabled(f.key, overrides),
      sendsStudentContent: Boolean(f.sendsStudentContent),
      requires: f.requires || [],
    }));
}

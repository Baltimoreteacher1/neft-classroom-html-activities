// Calls to /api/workspace/ for the account page. Every failure becomes {ok: false, error}, so the page always has
// something plain to say and never shows a half-loaded state.
const API = "/api/workspace/";

async function call(path, options) {
  try {
    const response = await fetch(`${API}${path}`, { cache: "no-store", ...options });
    const data = await response.json();
    return response.ok ? { ...data, ok: true } : { ...data, ok: false };
  } catch {
    return { ok: false, error: "unreachable" };
  }
}
export const read = (path) => call(path);
export const send = (path, body = {}) =>
  call(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

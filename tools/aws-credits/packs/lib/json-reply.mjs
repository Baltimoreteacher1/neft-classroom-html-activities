/** Pull one JSON value out of a model reply that may wrap it in prose or a code fence. null if none parses. */
export function extractJson(text) {
  if (typeof text !== "string") return null;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidates = [fenced?.[1], text];
  for (const c of candidates) {
    if (!c) continue;
    const s = c.trim();
    try {
      return JSON.parse(s);
    } catch {
      /* fall through to bracket scan */
    }
    const start = s.search(/[[{]/);
    if (start < 0) continue;
    const open = s[start];
    const close = open === "{" ? "}" : "]";
    for (let end = s.lastIndexOf(close); end > start; end = s.lastIndexOf(close, end - 1)) {
      try {
        return JSON.parse(s.slice(start, end + 1));
      } catch {
        /* try a shorter slice */
      }
    }
  }
  return null;
}

// Which addresses the public-page reader may open. The list of sites is in this file, so adding one is a reviewed code
// change. It starts empty in production: nothing can be read until a site is added here.

/** Exact host names, https only. */
export const ALLOWED_HOSTS = [];

const HOST =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;
const PRIVATE =
  /(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|private|test|invalid|example|onion|arpa)$/;

/** A plain public DNS name: not an IP address in any notation, not a private name, no trailing dot. */
export function isPublicName(host) {
  // URL() has already turned 0x7f.1, 2130706433 and 0177.0.0.1 into dotted form, and the last label must be letters.
  return HOST.test(host) && !PRIVATE.test(host);
}

/** The sites allowed here: the list above, plus names from the environment on a local or staging copy only. */
export function allowedHosts(env) {
  const hosts = new Set(ALLOWED_HOSTS);
  if (env?.WORKSPACE_ENV === "local" || env?.WORKSPACE_ENV === "staging")
    for (const h of String(env.WORKSPACE_SOURCE_HOSTS || "").split(","))
      if (isPublicName(h.trim().toLowerCase())) hosts.add(h.trim().toLowerCase());
  return hosts;
}

/** The address as a URL when it may be opened, else null. Also applied to every redirect. */
export function checkAddress(raw, hosts, base) {
  if (typeof raw !== "string" || raw.length > 2000) return null;
  let url;
  try {
    url = new URL(raw, base);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (!isPublicName(url.hostname) || !hosts.has(url.hostname)) return null;
  url.hash = "";
  return url;
}

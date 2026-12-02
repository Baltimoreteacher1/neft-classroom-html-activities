// "/" on thelanguagepage.com serves the lab app shell directly at the apex (no /access-practice-lab/ redirect);
// every other host passes through untouched.
import { isLanguagePageHost, LAB_BASE } from "./_lib/language-page.js";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (!isLanguagePageHost(url.hostname)) return context.next();
  if (request.method !== "GET" && request.method !== "HEAD") return context.next();

  const shellUrl = new URL(`${LAB_BASE}/app-shell`, url.origin);
  const response = await env.ASSETS.fetch(new Request(shellUrl, request));
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(request.method === "HEAD" ? null : response.body, {
    status: response.status,
    headers,
  });
}

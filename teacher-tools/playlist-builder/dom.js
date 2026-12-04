// Tiny DOM helpers shared by the builder and the student view.
export const $ = (id) => document.getElementById(id);

/** h("button", { class: "tt-btn", onclick: fn, "aria-label": "x" }, "text", childNode) */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Number.POSITIVE_INFINITY))
    if (kid != null && kid !== false) el.append(kid);
  return el;
}

export function toast(message) {
  if (globalThis.ttKit?.toast) globalThis.ttKit.toast(message);
}

export async function copyText(text, input) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!input) return false;
    input.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    }
  }
}

export function download(name, text, type) {
  const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const chipLine = (...parts) =>
  h(
    "span",
    { class: "pb-meta" },
    parts.filter(Boolean).map((p) => h("span", { text: p })),
  );

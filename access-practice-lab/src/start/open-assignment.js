// "Open my assignment": one box on the Student Hub that takes whatever a teacher gives out, a class code or a link.
// A code opens My class, exactly as before. A link opens only when it is a page of this site a student may see; the rule
// is the one "Copy student link" uses (class/share-link.js), so anything a teacher can copy from here opens here.
import { isClassCode, normalizeCode } from "../../../shared/class-platform/contract.js";
import { studentLink } from "../class/share-link.js";
import { BASE, announce } from "../util.js";

// The Language Page answers on both names; a link copied on one must open on the other.
const SAME = new Set(["thelanguagepage.com", "www.thelanguagepage.com"]);
const LOOKS_LIKE_LINK = /[/.]|^https?:/i;

/** { href } for a usable code or link, or { error: "empty" | "code" | "site" }. */
export function openAssignment(text, origin) {
  const value = String(text || "").trim();
  if (!value) return { error: "empty" };
  if (!LOOKS_LIKE_LINK.test(value)) {
    const code = normalizeCode(value);
    return isClassCode(code) && value.length <= 12
      ? { href: `${BASE}/class?join=${code}` }
      : { error: "code" };
  }
  let url;
  try {
    url = new URL(/^(https?:|\/)/i.test(value) ? value : `https://${value}`, origin);
  } catch {
    return { error: "site" };
  }
  const here = new URL(origin);
  if (SAME.has(url.hostname) && SAME.has(here.hostname)) {
    url.protocol = here.protocol;
    url.host = here.host;
  }
  const href = studentLink(url.href, origin);
  return href ? { href } : { error: "site" };
}

const ERRORS = {
  empty: ["Type your class code or paste your link.", "Escribe tu código de clase o pega tu enlace."],
  code: [
    "That code does not look right. A class code has 6 letters and numbers. Check it with your teacher.",
    "Ese código no parece correcto. Un código de clase tiene 6 letras y números. Revísalo con tu maestro o maestra.",
  ],
  site: [
    "That link does not open here. Ask your teacher for the student link.",
    "Ese enlace no se abre aquí. Pide a tu maestro o maestra el enlace para estudiantes.",
  ],
};

/** Wire the box inside `host`. Without it the form still sends a class code to My class. */
export function mountOpenAssignment(host, I, go = (href) => location.assign(href)) {
  const form = host?.querySelector("[data-open-assignment]");
  if (!form) return;
  const input = form.querySelector('input[name="join"]');
  const error = host.querySelector("[data-open-error]");
  form.noValidate = true;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = openAssignment(input.value, location.origin);
    if (res.href) return go(res.href);
    const message = I.S(...ERRORS[res.error]);
    error.textContent = message;
    error.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
    input.focus();
    announce(message, { toast: false });
  });
  input.addEventListener("input", () => {
    error.hidden = true;
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", "stuOpenHelp");
  });
}

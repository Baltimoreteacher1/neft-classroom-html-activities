// Turns the two sign-in links into the signed-in controls, and keeps a student's work saved on every page.
// A visitor with no account makes no request and nothing on the page changes.

import { IDLE_MS, isIdle, onAnnounce, patchMark, readMark } from "./device.js";
import { isWorkKey } from "./work-keys.js";

const lang = () => {
  const root = document.documentElement;
  if (root.hasAttribute("data-ui-lang")) return root.getAttribute("data-ui-lang") === "es";
  if (document.querySelector('meta[name="lp-front"]')) return root.lang === "es";
  try {
    const prefs = JSON.parse(localStorage.getItem("accessPracticeLab:v1:prefs")) ?? {};
    return prefs.lang === "es" || localStorage.getItem("lp:lang") === '"es"';
  } catch {
    return false;
  }
};
const t = (en, es) => (lang() ? es : en);
const TASK = "tlp-account-tab";
const own = location.pathname.startsWith("/connect/");
let sync = null;
let status = "";
let task = null;

function place() {
  let bar = document.querySelector("[data-tlp-bar]");
  if (bar) return bar;
  bar = document.createElement("nav");
  bar.className = "tlp-bar no-print";
  bar.dataset.tlpBar = "";
  document.body.prepend(bar);
  return bar;
}
const link = (text, href, className = "") => {
  const a = document.createElement("a");
  a.textContent = text;
  a.href = href;
  a.className = className;
  return a;
};
const STATUS = {
  saving: () => t("Saving", "Guardando"),
  saved: () => t("Saved", "Guardado"),
  device: () => t("Saved on this device", "Guardado en este dispositivo"),
  reconnecting: () => t("Reconnecting", "Reconectando"),
  full: () =>
    t(
      "No room to save more. Tell your teacher.",
      "No hay espacio para guardar más. Avísale a tu maestro.",
    ),
};

function menu(items) {
  const box = document.createElement("div");
  box.className = "tlp-menu";
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = t("Account", "Cuenta");
  button.setAttribute("aria-expanded", "false");
  const list = document.createElement("ul");
  list.hidden = true;
  list.id = "tlp-menu-list";
  button.setAttribute("aria-controls", list.id);
  for (const [text, href] of items) {
    const li = document.createElement("li");
    li.append(link(text, href));
    list.append(li);
  }
  const show = (open) => {
    list.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", () => show(list.hidden));
  box.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || list.hidden) return;
    show(false);
    button.focus();
  });
  box.addEventListener("focusout", (event) => {
    if (!box.contains(event.relatedTarget)) show(false);
  });
  box.append(button, list);
  return box;
}

function draw() {
  const mark = readMark();
  const bar = place();
  bar.setAttribute("aria-label", t("Accounts", "Cuentas"));
  if (!mark) {
    if (bar.querySelector("[data-tlp-go]") && document.querySelector('meta[name="lp-front"]'))
      return;
    const student = link(
      `${t("Student Login", "Acceso estudiantil")} `,
      "/connect/",
      "tlp-bar-student",
    );
    const families = document.createElement("small");
    families.textContent = t("and families", "y familias");
    student.append(families);
    bar.replaceChildren(
      student,
      link(t("Teacher Login", "Acceso docente"), "/connect/classroom/", "tlp-bar-teacher"),
    );
    return;
  }
  const out = [];
  if (mark.role === "teacher") {
    const activity = currentActivity();
    if (activity)
      out.push(
        link(
          t("Assign to class", "Asignar a la clase"),
          `/connect/classroom/#assign=${encodeURIComponent(activity)}`,
        ),
      );
    out.push(
      link(t("My Classroom", "Mi salón"), "/connect/classroom/", "tlp-bar-main"),
      menu([
        [t("My account and teams", "Mi cuenta y equipos"), "/strategies/account/"],
        [t("Teacher Hub", "Centro docente"), "/access-teacher/"],
        [t("Log out", "Cerrar sesión"), "/connect/#logout"],
      ]),
    );
  } else {
    if (sync || status) {
      const save = document.createElement("span");
      save.className = "tlp-save";
      save.dataset.tlpSave = "";
      save.setAttribute("role", "status");
      save.textContent = STATUS[status]?.() ?? "";
      out.push(save);
    }
    if (task && !own) {
      const name = document.createElement("span");
      name.className = "tlp-task";
      name.textContent = `${t("Assigned", "Asignado")}: ${task.title}`;
      out.push(
        name,
        link(t("Turn in", "Entregar"), `/connect/learning/#task=${encodeURIComponent(task.id)}`),
      );
    }
    const family = mark.role === "family";
    out.push(
      link(
        t("My Learning", "Mi aprendizaje"),
        family ? "/connect/family/" : "/connect/learning/",
        "tlp-bar-main",
      ),
      menu([
        ...(family ? [[t("Family page", "Página de la familia"), "/connect/family/"]] : []),
        ...(mark.learner || !family
          ? [[t("Settings", "Ajustes"), "/connect/learning/#settings"]]
          : []),
        [
          family
            ? t("Log out", "Cerrar sesión")
            : t("Log out or switch student", "Cerrar sesión o cambiar de estudiante"),
          "/connect/#logout",
        ],
      ]),
    );
  }
  bar.replaceChildren(...out);
}

/* ---------- which activity is this page? (teachers only) ---------- */
let registry = null;
const LAB =
  /^\/access-practice-lab\/(Listening|Speaking|Reading|Writing|Model-Test)\/([ABC])\/([a-z0-9][a-z0-9:_-]{0,60})\/?$/;
function currentActivity() {
  const lab = LAB.exec(location.pathname);
  if (lab) {
    const band = new URLSearchParams(location.search).get("grades") ?? "6-8";
    return `lab:${band}:${lab[1]}:${lab[2]}:${lab[3]}`;
  }
  if (!registry) return "";
  const here = location.pathname.replace(/\/$/, "");
  return registry.find((x) => x.href.split("?")[0].replace(/\/$/, "") === here)?.id ?? "";
}
async function watchActivity() {
  registry =
    (
      await fetch("/shared/accounts/activities.json")
        .then((r) => r.json())
        .catch(() => null)
    )?.surfaces ?? [];
  draw();
  // The Practice Lab changes pages without loading a new one.
  let last = location.href;
  setInterval(() => {
    if (location.href === last) return;
    last = location.href;
    draw();
  }, 1200);
}

/* ---------- a signed-in student ---------- */
const leave = (why) => location.replace(`/connect/#${why}`);
async function watchStudent(mark) {
  if (isIdle(mark)) return leave("idle");
  let touched = 0;
  const touch = () => {
    const now = Date.now();
    if (now - touched < 60_000) return;
    touched = now;
    patchMark({ at: now });
  };
  touch();
  for (const type of ["pointerdown", "keydown"])
    addEventListener(type, touch, { passive: true, capture: true });
  if (mark.shared)
    setInterval(() => {
      const now = readMark();
      if (now && Date.now() - now.at > IDLE_MS) leave("idle");
    }, 30_000);
  if (own) return;
  const { createSync } = await import("./sync.js");
  sync = createSync({
    learnerId: mark.role === "family" ? mark.learner : undefined,
    onStatus(next) {
      status = next;
      const node = document.querySelector("[data-tlp-save]");
      if (node) node.textContent = STATUS[next]?.() ?? "";
      else draw();
    },
    onEnded: () => leave("expired"),
    onRestored() {
      // Work from another computer arrived after this page read its own copy. Load it once, unless the student already
      // started: then it shows on the next page, and nothing they typed is lost.
      if (touchedPage || sessionStorage.getItem("tlp-restored") === location.pathname) return;
      sessionStorage.setItem("tlp-restored", location.pathname);
      location.reload();
    },
  });
  // Watch the save itself: an activity may write a moment after the click, and "Saved" must not stand over newer work.
  const write = Storage.prototype.setItem;
  Storage.prototype.setItem = function setItem(key, value) {
    write.call(this, key, value);
    if (this === localStorage && isWorkKey(String(key))) sync.nudge(true);
  };
  addEventListener("input", () => sync.nudge(true), { passive: true, capture: true });
  await sync.start();
}
let touchedPage = false;

function start() {
  // Inside another site's frame (Canvas, SCORM, a presentation) the page belongs to that site: no bar, no account.
  if (window.self !== window.top) {
    document.querySelector("[data-tlp-bar]")?.remove();
    return;
  }
  const mark = readMark();
  try {
    task = JSON.parse(sessionStorage.getItem(TASK));
  } catch {}
  addEventListener("input", () => (touchedPage = true), { once: true, capture: true });
  addEventListener("click", (event) => (touchedPage ||= Boolean(event.target.closest?.("main"))), {
    capture: true,
  });
  draw();
  document.addEventListener("lp:lang", draw);
  document.addEventListener("tlp:account", draw);
  if (mark && !own) onAnnounce((type) => type === "signed-out" && leave("out"));
  if (mark?.role === "teacher" && !own) void watchActivity();
  if (mark?.role === "student" || mark?.learner) void watchStudent(mark);
}
const app = /^\/(?:language-adventures|language-studio|studios)(?:\/|$)/.test(location.pathname);
// Those apps draw the whole page themselves; wait until they have.
if (app) addEventListener("load", () => setTimeout(start, 600));
else start();

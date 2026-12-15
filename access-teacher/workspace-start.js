// The teacher start cards at the top of the Teacher Hub and the Classroom page: create an interactive lesson, find an
// activity, continue planning, and a sample lesson to play. When this device has a saved plan or lesson, the card names
// it and opens it. Those pages live on thelanguagepage.com only, so on any other host nothing is added.
//
// A classic script, placed right after its host element, so the cards are in the page before first paint and nothing
// below them moves. It reads `lp:workspace` (lp/assets/strategies/workspace-store.js) and never writes it. Everything in
// that store is untrusted text: ids must match a strict pattern and titles only ever reach the page as textContent.
(() => {
  const WORKSPACE_KEY = "lp:workspace";
  const ID = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/;
  const HOSTS = new Set(["thelanguagepage.com", "www.thelanguagepage.com"]);
  const LAB_PREFS = "accessPracticeLab:v1:prefs";

  const TEXT = {
    heading: ["Start here", "Empiece aquí"],
    create: ["Create an interactive lesson", "Crear una lección interactiva"],
    createText: ["Build a short lesson students open from a link.", "Prepare una lección corta que los estudiantes abren con un enlace."],
    find: ["Find an activity", "Buscar una actividad"],
    findText: ["Search ready activities and teaching strategies.", "Busque actividades listas y estrategias de enseñanza."],
    plan: ["Continue planning", "Seguir planeando"],
    planText: ["Put activities on your week and see what is next.", "Ponga actividades en su semana y vea qué sigue."],
    lastPlan: ["Last plan:", "Último plan:"],
    lastLesson: ["Last lesson:", "Última lección:"],
    noName: ["Untitled", "Sin título"],
    sample: ["Play a sample lesson:", "Juegue una lección de muestra:"],
    grade6: ["Grade 6 math", "Matemáticas de 6.º grado"],
    grade23: ["Grades 2–3 science", "Ciencias de 2.º a 3.º grado"],
    week: ["See this week", "Ver esta semana"],
    artwork: ["Teach this artwork: The Great Wave", "Enseñe esta obra: La gran ola"],
    device: ["Plans and lessons are saved only on this device.", "Los planes y las lecciones se guardan solo en este dispositivo."],
    erase: ["Erase teacher work", "Borrar el trabajo docente"],
  };

  const name = (title) => {
    const text = title && typeof title === "object" ? title.en || title.es : title;
    return typeof text === "string" ? text.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  };
  const item = (x) => (x && typeof x === "object" && ID.test(String(x.id ?? "")) ? { id: String(x.id), title: name(x.title) } : null);

  /** The last plan and the last lesson in a saved workspace, each { id, title } or null. Anything malformed is null. */
  function lastWork(raw) {
    let ws = null;
    try {
      ws = JSON.parse(raw || "null");
    } catch {}
    if (!ws || typeof ws !== "object") return { plan: null, lesson: null };
    const list = (v) => (Array.isArray(v) ? v.filter((x) => item(x)) : []);
    const plan = list(ws.plans).find((p) => p.id === ws.lastPlan) || null;
    const lessons = list(ws.lessons);
    const when = (l) => Date.parse(l.updated || l.updatedAt || "") || 0;
    const lesson = lessons.reduce((best, l) => (!best || when(l) >= when(best) ? l : best), null);
    return { plan: plan && item(plan), lesson: lesson && item(lesson) };
  }

  /** Spanish when the address asks for it, else when this device's saved language is Spanish. Bilingual reads English here. */
  function pageLang(search, prefs) {
    const asked = new URLSearchParams(search).get("lang");
    if (asked) return asked === "es" ? "es" : "en";
    try {
      return JSON.parse(prefs || "{}")?.lang === "es" ? "es" : "en";
    } catch {
      return "en";
    }
  }

  globalThis.TeacherStart = { lastWork, pageLang, TEXT };
  if (typeof document === "undefined" || !HOSTS.has(location.hostname)) return;
  const host = document.getElementById("thWorkspaceStart");
  if (!host) return;

  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const lang = pageLang(location.search, read(LAB_PREFS));
  const t = (key) => TEXT[key][lang === "es" ? 1 : 0];
  const last = lastWork(read(WORKSPACE_KEY));
  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids.filter(Boolean));
    return node;
  };
  const link = (href, text, className = "") => el("a", { href, className, textContent: text });

  function card(id, href, title, text, saved) {
    return el(
      "li",
      { className: `ws-card is-${id}` },
      el("h3", {}, link(href, title)),
      el("p", { textContent: text }),
      saved && el("p", { className: "ws-last" }, `${saved.label} `, link(saved.href, saved.title || t("noName"))),
    );
  }

  host.className = "ws-start no-print";
  host.lang = lang;
  const head = el("h2", { id: "wsStartTitle", textContent: t("heading") });
  const cards = el(
    "ul",
    { className: "ws-cards" },
    card("create", "/strategies/lesson/", t("create"), t("createText"), last.lesson && {
      label: t("lastLesson"),
      title: last.lesson.title,
      href: `/strategies/lesson/#edit=${encodeURIComponent(last.lesson.id)}`,
    }),
    card("find", "/strategies/find/", t("find"), t("findText")),
    card("plan", "/strategies/week/", t("plan"), t("planText"), last.plan && {
      label: t("lastPlan"),
      title: last.plan.title,
      href: `/strategies/week/#plan=${encodeURIComponent(last.plan.id)}`,
    }),
  );
  cards.setAttribute("role", "list");
  const erase = el("button", { type: "button", className: "ws-link", textContent: t("erase") });
  erase.setAttribute("aria-haspopup", "dialog");
  erase.addEventListener("click", async () => {
    const [reset, i18n] = await Promise.all([
      import("/access-practice-lab/src/start/device-reset.js"),
      import("/access-practice-lab/src/i18n.js"),
    ]);
    await reset.openDeviceReset("teacher", { I: i18n.makeI18n(lang, "en"), after: location.pathname + location.search });
  });
  const foot = el(
    "p",
    { className: "ws-foot" },
    el("span", {}, `${t("sample")} `, link("/practice/lesson/same-taste/", t("grade6")), " · ", link("/practice/lesson/puddle/", t("grade23"))),
    el("span", {}, link("/access-practice-lab/art-museum/teach/hokusai-wave", t("artwork"))),
    el("span", {}, link("/strategies/start/", t("week"))),
    el("span", {}, `${t("device")} `, erase),
  );
  host.setAttribute("aria-labelledby", "wsStartTitle");
  host.append(head, cards, foot);
  host.hidden = false;
})();

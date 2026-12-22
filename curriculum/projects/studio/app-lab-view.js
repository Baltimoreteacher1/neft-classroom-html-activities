/**
 * App Lab view for the App Pricing Engine mission (unit-6-b): students invent a fictional app,
 * paint its icon, price its features, then play with the math behind it. Worlds: Design, Price,
 * Bundle (distributive property), Packs (GCF) and Orders. A live phone preview shows every choice.
 * No free HTML, no eval: every student string goes through esc(); data lives in workbench.rules.app.
 * Pure logic is in app-lab.mjs; the Bundle, Packs and Orders worlds are in app-lab-math-view.js.
 */
import { carryChecks } from "./easy-finish.mjs";
import { esc } from "./models-kit.mjs";
import {
  CONCEPTS,
  KITS,
  kitFor,
  FEATURE_EMOJI,
  IDEAS,
  MASCOTS,
  MAX_FEATURES,
  THEMES,
  billAt,
  bundleModel,
  factorCard,
  packModel,
  cleanApp,
  designFor,
  featureText,
  quests,
  rankOf,
  ruleText,
  rulesOf,
  termOf,
  termText,
} from "./app-lab.mjs";
import { cleanRules } from "./rule-engine.mjs";
import { createBundle, createPacks } from "./app-lab-math-view.js";

const ADJ = [
  "Turbo",
  "Pixel",
  "Cosmic",
  "Zippy",
  "Mighty",
  "Lucky",
  "Neon",
  "Jolly",
  "Rocket",
  "Sparkle",
];
const NOUN = ["App", "Crew", "Hub", "Buddy", "Quest", "Lab", "Squad", "Spark", "Pals", "Zone"];
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const WORLDS = [
  ["design", "🎨", "Design", "Diseño"],
  ["price", "🧮", "Price", "Precio"],
  ["bundle", "🎁", "Bundle", "Paquete"],
  ["packs", "📦", "Gifts", "Regalos"],
];

export function createAppLab({ project, getState, save }) {
  let host = null;
  let world = "design";
  let ptab = 0;
  let crush = { sig: "", terms: [], pick: null, msg: "" };
  let seenDone = null;
  const lang = () => (getState().lang === "es" ? 1 : 0);
  const T = (en, es) => (lang() ? es : en);
  const rules = () => {
    const s = getState();
    s.workbench.rules ||= cleanRules(null);
    s.workbench.rules.app ||= cleanApp(null);
    return s.workbench.rules;
  };
  const app = () => rules().app;
  const $ = (s) => host?.querySelector(s);
  const announce = (m) => {
    const el = $("#al-status");
    if (el) el.textContent = m;
  };

  /* ------------------------------------------------------------ plumbing */
  function selectorFor(el) {
    if (!el || !host?.contains(el)) return null;
    if (el.id) return `#${el.id}`;
    const attr = [...el.attributes].find((a) => a.name.startsWith("data-"));
    return attr ? `[${attr.name}="${attr.value}"]` : null;
  }
  function keepFocus(fn) {
    const el = document.activeElement;
    const sel = selectorFor(el);
    const caret =
      sel && el.selectionStart != null && el.type === "text"
        ? [el.selectionStart, el.selectionEnd]
        : null;
    fn();
    if (!sel) return;
    const next = host.querySelector(sel);
    if (next && next !== document.activeElement) {
      next.focus({ preventScroll: true });
      if (caret) next.setSelectionRange?.(...caret);
    }
  }
function syncDesign() {
    const st = getState();
    const next = designFor(app());
    if (!next) return;
    const same = Object.keys(next).every((k) => String(st.design[k]) === String(next[k]));
    if (same) return;
    st.design = { ...st.design, ...next };
    st.checked = carryChecks(project, st);
  }
  function mutate(fn, scope = "all") {
    const r = rules();
    fn(r.app);
    r.app = cleanApp(r.app);
    syncDesign();
    save();
    keepFocus(() => {
      renderPhone();
      renderQuests();
      if (scope !== "light") renderActive();
    });
  }
  const ctx = { app, mutate, T, announce, host: () => host };
  const bundle = createBundle(ctx);
  const packs = createPacks(ctx);
  const MATH = { bundle, packs };

  /* -------------------------------------------------------------- phone */
  function phoneSVG() {
    const a = app();
    const theme = THEMES[a.color][1];
    const rule = rulesOf(a);
    const m = a.members;
    const head = (h) =>
      `<rect x="12" y="12" width="236" height="${h}" rx="26" fill="${theme}"/><rect x="12" y="${12 + h - 26}" width="236" height="26" fill="${theme}"/>`;
    let body = "";
    const card = factorCard(rule);
    const pk = packModel(a.pack.p, a.pack.q);
    const bundle = bundleModel(a);
    if (ptab === 0) {
      const extras = `${card?.text ? `<text x="130" y="356" font-size="13" text-anchor="middle" fill="#405764">${esc(card.text)}</text>` : ""}${pk.g > 1 ? `<text x="130" y="380" font-size="13" font-weight="700" text-anchor="middle" fill="#142c3b">🎁 ${T("Launch gift", "Regalo de lanzamiento")}: ${pk.g} ${T("gift packs", "paquetes")}</text>` : ""}`;
      const words = (
        a.pitch || T("Tap Design to write your pitch", "Toca Diseño para escribir tu lema")
      ).split(" ");
      const lines = [""];
      for (const w of words)
        (lines[lines.length - 1] + w).length > 26
          ? lines.push(`${w} `)
          : (lines[lines.length - 1] += `${w} `);
      body = `${head(200)}<rect x="88" y="38" width="84" height="84" rx="20" fill="#fff"/><text x="130" y="98" font-size="52" text-anchor="middle">${MASCOTS[a.mascot]}</text><text x="130" y="152" font-size="20" font-weight="800" text-anchor="middle" fill="#fff">${esc(clip(a.name || T("Your App", "Tu app"), 18))}</text>${lines
        .slice(0, 2)
        .map(
          (l, i) =>
            `<text x="130" y="${176 + i * 16}" font-size="12" text-anchor="middle" fill="#fff">${esc(l.trim())}</text>`,
        )
        .join(
          "",
        )}<rect x="62" y="226" width="136" height="30" rx="15" fill="#eef3f1"/><text x="130" y="246" font-size="14" font-weight="700" text-anchor="middle" fill="#142c3b">👥 ${m} ${T("users", "usuarios")}</text><text x="130" y="296" font-size="13" text-anchor="middle" fill="#405764">${T("Price", "Precio")}</text><text x="130" y="334" font-size="28" font-weight="800" text-anchor="middle" fill="#142c3b">${esc(ruleText(rule))}</text>${extras}<rect x="46" y="394" width="168" height="44" rx="22" fill="${theme}"/><text x="130" y="422" font-size="16" font-weight="700" text-anchor="middle" fill="#fff">${T("Get the app", "Descarga la app")}</text>`;
    } else if (ptab === 1) {
      const rh = a.features.length > 5 ? 36 : 46;
      const shop = a.features.map(
        (f, i) =>
          `<rect x="24" y="${92 + i * rh}" width="212" height="${rh - 8}" rx="12" fill="#eef3f1"/><text x="40" y="${92 + i * rh + (rh - 8) / 2 + 6}" font-size="18">${FEATURE_EMOJI[f.e]}</text><text x="68" y="${92 + i * rh + (rh - 8) / 2 + 5}" font-size="13" font-weight="700" fill="#142c3b">${esc(clip(f.name || T("feature", "función"), 12))}</text><rect x="168" y="${92 + i * rh + 5}" width="62" height="${rh - 18}" rx="13" fill="${theme}"/><text x="199" y="${92 + i * rh + (rh - 8) / 2 + 5}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">$${esc(featureText(f))}</text>`,
      );
      const deal = bundle
        ? `<rect x="24" y="${92 + a.features.length * rh + 2}" width="212" height="40" rx="12" fill="#fff7d6" stroke="${theme}" stroke-width="2"/><text x="34" y="${92 + a.features.length * rh + 19}" font-size="13" font-weight="700" fill="#142c3b">🎁 ${T("Bundle deal", "Oferta")} ×${bundle.n}</text><text x="34" y="${92 + a.features.length * rh + 34}" font-size="12" fill="#405764">${esc(bundle.grouped)}</text><text x="228" y="${92 + a.features.length * rh + 29}" font-size="15" font-weight="800" text-anchor="end" fill="#142c3b">$${bundle.groupedAt}</text>`
        : "";
      body = `${head(64)}<text x="130" y="52" font-size="18" font-weight="800" text-anchor="middle" fill="#fff">${esc(clip(a.name || T("Your App", "Tu app"), 18))} ${T("Shop", "Tienda")}</text>${
        a.features.length
          ? shop.join("") + deal
          : `<text x="130" y="220" font-size="14" text-anchor="middle" fill="#405764">${T("Add features in Price", "Agrega funciones en Precio")}</text>`
      }`;
    } else {
      const per = a.features.filter((f) => f.kind === "member");
      const once = a.features.filter((f) => f.kind === "flat");
      let y = 96;
      const line = (f, text) => {
        y += 22;
        return `<text x="26" y="${y}" font-size="12" fill="#142c3b">${FEATURE_EMOJI[f.e]} ${esc(clip(f.name || T("feature", "función"), 10))}</text><text x="234" y="${y}" font-size="12" text-anchor="end" fill="#142c3b">${text}</text>`;
      };
      const sub = (label, text) => {
        y += 24;
        return `<rect x="22" y="${y - 16}" width="216" height="22" rx="8" fill="${theme}" opacity=".16"/><text x="28" y="${y}" font-size="13" font-weight="800" fill="#142c3b">${label}</text><text x="232" y="${y}" font-size="13" font-weight="800" text-anchor="end" fill="#142c3b">${text}</text>`;
      };
      const rows = [
        ...per.map((f) => line(f, `$${f.price} × ${m} = ${f.price * m}`)),
        per.length ? sub(`${T("Per user", "Por usuario")} (${rule.a}x)`, `$${rule.a * m}`) : "",
        ...once.map((f) => line(f, `$${f.price}`)),
        once.length ? sub(T("One time", "Una sola vez"), `$${rule.b}`) : "",
      ];
      body = `${head(64)}<text x="130" y="52" font-size="18" font-weight="800" text-anchor="middle" fill="#fff">${T("Bill for", "Cuenta de")} ${m} ${T("users", "usuarios")}</text>${rows.join("")}<line x1="26" x2="234" y1="364" y2="364" stroke="#142c3b" stroke-width="2"/><text x="26" y="396" font-size="16" fill="#142c3b">${T("Total", "Total")}</text><text x="234" y="400" font-size="30" font-weight="800" text-anchor="end" fill="#142c3b">$${billAt(rule, m)}</text><text x="130" y="430" font-size="13" text-anchor="middle" fill="#405764">${esc(`${ruleText(rule)}, x = ${m}`)}</text>`;
    }
    return `<svg class="al-phone-svg" viewBox="0 0 260 480" role="img" aria-label="${esc(T(`Phone preview of ${a.name || "your app"}`, `Vista previa de ${a.name || "tu app"}`))}"><rect width="260" height="480" rx="38" fill="#142c3b"/><rect x="12" y="12" width="236" height="456" rx="28" fill="#fff"/>${body}<rect x="100" y="18" width="60" height="8" rx="4" fill="#142c3b" opacity=".35"/></svg>`;
  }
  function renderPhone() {
    const el = $("#al-phone");
    if (!el) return;
    el.innerHTML = phoneSVG();
    for (const b of host.querySelectorAll("[data-al-ptab]"))
      b.setAttribute("aria-pressed", String(Number(b.dataset.alPtab) === ptab));
    const out = $("#al-members-out");
    if (out) out.textContent = String(app().members);
  }

  /* ------------------------------------------------------------- quests */
  const QUEST = {
    make: [
      T("Make it yours", "Hazlo tuyo"),
      "Name your app and paint at least 8 pixels.",
      "Ponle nombre a tu app y pinta al menos 8 píxeles.",
    ],
    price: [
      T("Open the shop", "Abre la tienda"),
      "3+ features: some per user, some one-time.",
      "3+ funciones: algunas por usuario y otras únicas.",
    ],
    bundle: [
      T("Bundle deal", "Oferta de paquete"),
      "Pick two features and distribute.",
      "Elige dos funciones y distribuye.",
    ],
    pack: [
      T("Perfect packs", "Paquetes perfectos"),
      "Find the greatest common factor (2 or more).",
      "Encuentra el máximo común divisor (2 o más).",
    ],
    launch: [
      T("Launch ready", "Listo para lanzar"),
      "Write a pitch and price at least one per-user feature.",
      "Escribe un lema y pon precio a una función por usuario.",
    ],
  };
  function renderQuests() {
    const el = $("#al-quests");
    if (!el) return;
    const list = quests(app());
    const done = list.filter((q) => q.done).length;
    const now = new Set(list.filter((q) => q.done).map((q) => q.id));
    const fresh = seenDone ? [...now].filter((id) => !seenDone.has(id)) : [];
    seenDone = now;
    if (fresh.length)
      announce(
        `${T("Quest complete", "Misión cumplida")}: ${QUEST[fresh[0]][0]}! ${T("Rank", "Rango")}: ${rankOf(done)}`,
      );
    el.innerHTML = `<p class="al-rank"><strong>${T("Rank", "Rango")}: ${esc(rankOf(done))}</strong> · ${done}/${list.length}</p><div class="al-meter" aria-hidden="true"><span style="width:${(done / list.length) * 100}%"></span></div><ul class="al-qlist">${list.map((q) => `<li class="${q.done ? "is-done" : ""}${fresh.includes(q.id) ? " is-new" : ""}" title="${esc(QUEST[q.id][lang() + 1])}"><span aria-hidden="true">${q.done ? "✅" : q.icon}</span> ${esc(QUEST[q.id][0])}<span class="sr-only">${q.done ? T("done", "listo") : T("to do", "pendiente")}. ${esc(QUEST[q.id][lang() + 1])}</span></li>`).join("")}</ul>`;
  }

  /* ------------------------------------------------------------- design */
  function renderDesign() {
    const a = app();
    $("#al-concepts").innerHTML = CONCEPTS.map((c) => {
      const k = KITS[c];
      return `<button type="button" class="secondary small al-chip" data-al-concept="${esc(c)}" aria-pressed="${a.concept === c}">${k.icon} ${esc(lang() ? k.es : c)}</button>`;
    }).join("");
    $("#al-themes").innerHTML = THEMES.map(
      ([n, hex], i) =>
        `<button type="button" class="al-swatch" data-al-theme="${i}" style="background:${hex}" aria-label="${esc(n)}" aria-pressed="${a.color === i}"></button>`,
    ).join("");
    $("#al-mascots").innerHTML = MASCOTS.map(
      (e, i) =>
        `<button type="button" class="al-mascot" data-al-mascot="${i}" aria-label="${T("Mascot", "Mascota")} ${e}" aria-pressed="${a.mascot === i}">${e}</button>`,
    ).join("");
  }
  /* -------------------------------------------------------------- price */
  const sigOf = () =>
    app()
      .features.map((f) => `${f.kind}${f.price}`)
      .join(",");
  function renderFeatures() {
    const a = app();
    const have = new Set(a.features.map((f) => f.name));
    $("#al-ideas").innerHTML = `${kitFor(a.concept)
      .features.map(([e, n, k, p], i) => ({ i, e, n, k, p }))
      .filter((f) => !have.has(f.n))
      .map(
        (f) =>
          `<button type="button" class="secondary small" data-al-idea="${f.i}">＋ ${FEATURE_EMOJI[f.e]} ${esc(f.n)} · $${f.p}${f.k === "member" ? "x" : ""}</button>`,
      )
      .join("")}<button type="button" class="small" data-al-addblank="1"${a.features.length >= MAX_FEATURES ? " disabled" : ""}>＋ ${T("My own feature", "Mi propia función")}</button>`;
    $("#al-features").innerHTML = a.features.length
      ? a.features
          .map(
            (f, i) =>
              `<li class="al-feat"><select id="al-fe-${f.id}" data-al-f="e" data-id="${f.id}" aria-label="${T("Emoji", "Emoji")} ${i + 1}">${FEATURE_EMOJI.map((e, k) => `<option value="${k}"${k === f.e ? " selected" : ""}>${e}</option>`).join("")}</select><input id="al-fn-${f.id}" type="text" maxlength="18" value="${esc(f.name)}" placeholder="${T("Feature name", "Nombre de la función")}" data-al-f="name" data-id="${f.id}" aria-label="${T("Feature name", "Nombre de la función")} ${i + 1}"><span class="al-dollar" aria-hidden="true">$</span><input id="al-fp-${f.id}" type="number" min="0" max="99" inputmode="numeric" value="${f.price}" data-al-f="price" data-id="${f.id}" aria-label="${T("Price", "Precio")} ${i + 1}"><select id="al-fk-${f.id}" data-al-f="kind" data-id="${f.id}" aria-label="${T("Charged", "Se cobra")} ${i + 1}"><option value="member"${f.kind === "member" ? " selected" : ""}>${T("per user (x)", "por usuario (x)")}</option><option value="flat"${f.kind === "flat" ? " selected" : ""}>${T("one time", "una sola vez")}</option></select><button type="button" class="secondary small" data-al-del="${f.id}" aria-label="${T("Remove feature", "Quitar función")} ${i + 1}">✕</button></li>`,
          )
          .join("")
      : `<li class="al-empty">${T("Your shop is empty. Tap an idea above to stock it!", "Tu tienda está vacía. ¡Toca una idea para llenarla!")}</li>`;
  }
  function renderDerived() {
    const el = $("#al-derived");
    if (!el) return;
    const a = app();
    const sig = sigOf();
    if (crush.sig !== sig) {
      crush = { sig, terms: a.features.map((f) => ({ ...termOf(f), e: [f.e] })), pick: null, msg: "" };
    }
    const rule = rulesOf(a);
    const finished =
      crush.terms.filter((t) => t.x).length <= 1 && crush.terms.filter((t) => !t.x).length <= 1;
    const chips = crush.terms
      .map(
        (t, i) =>
          `${i ? '<span class="al-plus" aria-hidden="true">+</span>' : ""}<button type="button" class="al-term ${t.x ? "is-x" : "is-n"}${crush.pick === i ? " is-pick" : ""}" data-al-term="${i}" aria-pressed="${crush.pick === i}" aria-label="${esc(termText(t))} ${t.x ? T("(has x)", "(tiene x)") : T("(number only)", "(solo número)")}"><span class="al-term-e" aria-hidden="true">${(t.e || []).map((k) => FEATURE_EMOJI[k]).join("")}</span>${esc(termText(t))}</button>`,
      )
      .join("");
    const crushHTML = a.features.length
      ? `<p class="muted">${T("Tap two LIKE terms to merge them: x with x, number with number.", "Toca dos términos SEMEJANTES para unirlos. Los términos con x van con los de x; los números solos con los números solos.")}</p><div class="al-terms" role="group" aria-label="${T("Terms to combine", "Términos para combinar")}">${chips}</div><p class="al-status ${finished ? "ok" : ""}" role="status">${esc(crush.msg)}${finished && a.features.length ? ` 🎉 ${T("Fully combined:", "¡Todo combinado:")} <strong class="al-math">${esc(ruleText(rule))}</strong>` : ""}</p><button type="button" class="secondary small" data-al-crush-reset="1">${T("Start over", "Empezar de nuevo")}</button>`
      : "";
    el.innerHTML = `<h4>🧩 ${T("Combine Crush: like terms", "Combina términos semejantes")}</h4>${crushHTML}<p class="al-bill">${T("With", "Con")} <strong>${a.members}</strong> ${T("users", "usuarios")}: <span class="al-math">${rule.a} × ${a.members} + ${rule.b} = $${billAt(rule, a.members)}</span></p>`;
  }
  function crushClick(i) {
    const t = crush.terms[i];
    if (!t) return;
    if (crush.pick === null || crush.pick === i) {
      crush.pick = crush.pick === i ? null : i;
      crush.msg = "";
    } else {
      const s = crush.terms[crush.pick];
      if (s.x === t.x) {
        const sum = { c: s.c + t.c, x: t.x, e: [...(s.e || []), ...(t.e || [])] };
        crush.msg = `${termText(s)} + ${termText(t)} = ${termText(sum)}`;
        const lo = Math.min(crush.pick, i);
        crush.terms = crush.terms.filter((_, k) => k !== crush.pick && k !== i);
        crush.terms.splice(lo, 0, sum);
      } else
        crush.msg = T(
          `${termText(s)} and ${termText(t)} are not like terms: one has x and one is just a number, so they stay apart.`,
          `${termText(s)} y ${termText(t)} no son semejantes: uno tiene x y el otro es solo un número, así que quedan separados.`,
        );
      crush.pick = null;
    }
    keepFocus(renderDerived);
    announce(crush.msg);
  }

  /* -------------------------------------------------------- render + html */
  function renderActive() {
    for (const [k, p] of Object.entries(MATH)) if (k === world) p.render(host);
    if (world === "price") {
      renderDerived();
    }
  }
  function showWorld(name) {
    world = name;
    for (const b of host.querySelectorAll("[data-al-world]"))
      b.setAttribute("aria-pressed", String(b.dataset.alWorld === world));
    for (const p of host.querySelectorAll("[data-al-panel]"))
      p.hidden = p.dataset.alPanel !== world;
    if (world === "design") renderDesign();
    if (world === "price") (renderFeatures(), renderDerived());
    renderActive();
    renderPhone();
  }
  function render() {
    if (!host) return;
    renderPhone();
    renderQuests();
    showWorld(world);
  }
  function html() {
    const a = app();
    const tabs = WORLDS.map(
      ([k, e, en, es]) =>
        `<button type="button" class="al-world" data-al-world="${k}" aria-pressed="${k === world}"><span aria-hidden="true">${e}</span> ${lang() ? es : en}</button>`,
    ).join("");
    return `<section class="card al" id="al" aria-labelledby="al-h"><h3 id="al-h">🚀 ${T("App Studio: invent your own app", "Estudio de apps: inventa tu propia app")}</h3><p>${T("You are the founder! Name your app, paint its icon, stock the shop and set prices. The math happens as you play.", "¡Eres el fundador! Ponle nombre a tu app, pinta su ícono, llena la tienda y fija precios. Las mates pasan mientras juegas.")}</p>
<div id="al-quests" class="al-questbar"></div>
<div class="al-worlds" role="group" aria-label="${T("App Studio worlds", "Mundos del estudio")}">${tabs}</div>
<div class="al-layout"><div class="al-main">
<div data-al-panel="design"><h3>🎨 ${T("Design your app", "Diseña tu app")}</h3>
<h4>1. ${T("Your app idea", "1. La idea de tu app")}</h4><p class="muted">${T("Use your own idea, or grab a starter kit. A kit stocks the shop for you, and you can change anything.", "Usa tu idea, o toma un kit inicial. Un kit llena la tienda por ti, y puedes cambiar todo.")}</p><div id="al-concepts" class="al-ideas" role="group" aria-label="${T("App ideas", "Ideas de app")}"></div><div class="al-row"><label for="al-own">${T("My app idea", "La idea de mi app")}</label><input id="al-own" type="text" maxlength="30" autocomplete="off" value="${esc(a.concept)}" placeholder="${T("An app that…", "Una app que…")}" class="al-wide"></div><h4>2. ${T("Name it", "2. Ponle nombre")}</h4>
<div class="al-row"><label for="al-name">${T("App name", "Nombre de la app")}</label><input id="al-name" type="text" maxlength="24" value="${esc(a.name)}" autocomplete="off"><button type="button" class="secondary small" data-al-names="1">🎲 ${T("Name ideas", "Ideas de nombre")}</button></div>
<h4>${T("Theme color", "Color del tema")}</h4><div id="al-themes" class="al-row" role="group" aria-label="${T("Theme color", "Color del tema")}"></div>
<h4>${T("Mascot", "Mascota")}</h4><div id="al-mascots" class="al-row" role="group" aria-label="${T("Mascot", "Mascota")}"></div>
</div>
<div data-al-panel="price" hidden><h3>🧮 ${T("Stock the shop and set prices", "Llena la tienda y fija precios")}</h3><p>${T("Per user means the price repeats for each user, so it has x (users). One time is a flat fee with no x.", "Por usuario significa que el precio se repite por cada usuario, así que lleva x (usuarios). Una sola vez es una cuota fija sin x.")}</p><p class="al-link">📱 ${T("On your phone: the Bill screen adds up your terms into per-user and one-time subtotals.", "En tu teléfono: la pantalla Cuenta suma tus términos en subtotales por usuario y de una sola vez.")}</p><div id="al-ideas" class="al-row"></div><ul id="al-features" class="al-features"></ul><div id="al-derived"></div></div>
<div data-al-panel="bundle" hidden>${bundle.html()}</div><div data-al-panel="packs" hidden>${packs.html()}</div>
<p id="al-status" class="notice" role="status"></p></div>
<aside class="al-side" aria-label="${T("Phone preview", "Vista previa del teléfono")}"><div id="al-phone" class="al-phone"></div><div class="al-row al-ptabs" role="group" aria-label="${T("Phone screens", "Pantallas")}"><button type="button" class="secondary small" data-al-ptab="0" aria-pressed="true">${T("Home", "Inicio")}</button><button type="button" class="secondary small" data-al-ptab="1" aria-pressed="false">${T("Shop", "Tienda")}</button><button type="button" class="secondary small" data-al-ptab="2" aria-pressed="false">${T("Bill", "Cuenta")}</button></div>
<div class="al-members"><label for="al-members">${T("Users (x):", "Usuarios (x):")} <strong id="al-members-out">${a.members}</strong></label><input id="al-members" type="range" min="1" max="40" value="${a.members}"></div></aside></div></section>`;
  }

  /* -------------------------------------------------------- interaction */
  function onClick(e) {
    const t = e.target;
    const w = t.closest("[data-al-world]") || t.closest("[data-al-go]");
    if (w) {
      const name = w.dataset.alWorld || w.dataset.alGo;
      ptab = { design: 0, price: 2, bundle: 1, packs: 0 }[name] ?? ptab;
      showWorld(name);
      return announce("");
    }
    const pt = t.closest("[data-al-ptab]");
    if (pt) return ((ptab = Number(pt.dataset.alPtab)), renderPhone());
    const th = t.closest("[data-al-theme]");
    if (th) return (mutate((a) => (a.color = Number(th.dataset.alTheme)), "light"), renderDesign());
    const ma = t.closest("[data-al-mascot]");
    if (ma)
      return (mutate((a) => (a.mascot = Number(ma.dataset.alMascot)), "light"), renderDesign());
    const co = t.closest("[data-al-concept]");
    if (co) {
      const c = co.dataset.alConcept;
      const first = !KITS[app().concept];
      mutate((a) => {
        a.concept = a.concept === c ? "" : c;
        getState().choice = a.concept;
        if (first && a.concept) {
          a.color = KITS[c].theme;
          a.mascot = KITS[c].mascot;
        }
      }, "light");
      const own = $("#al-own");
      if (own) own.value = app().concept;
      renderDesign();
      return announce(
        app().concept
          ? T(`Idea chosen: ${c}. Matching feature ideas are waiting in Price.`, `Idea elegida: ${c}. Las funciones sugeridas te esperan en Precio.`)
          : T("Idea cleared.", "Idea borrada."),
      );
    }
    if (t.closest("[data-al-names]")) {
      const names = kitFor(app().concept).names;
      const n = names ? names[Math.floor(Date.now() / 7) % names.length] : `${ADJ[Date.now() % ADJ.length]} ${NOUN[Math.floor(Date.now() / 7) % NOUN.length]}`;
      $("#al-name").value = n;
      return (
        mutate((a) => (a.name = n), "light"),
        announce(`${T("Name idea", "Idea de nombre")}: ${n}`)
      );
    }
    const idea = t.closest("[data-al-idea]");
    if (idea) {
      const [ei, name, kind, price] = kitFor(app().concept).features[Number(idea.dataset.alIdea)];
      mutate((a) => a.features.push({ id: a.nextId, e: ei, name, kind, price }));
      return (renderFeatures(), announce(`${T("Added", "Agregado")}: ${name}`));
    }
    if (t.closest("[data-al-addblank]")) {
      mutate((a) =>
        a.features.push({
          id: a.nextId,
          e: a.features.length % FEATURE_EMOJI.length,
          name: "",
          kind: "member",
          price: 1,
        }),
      );
      renderFeatures();
      return $(`#al-fn-${app().features.at(-1)?.id}`)?.focus();
    }
    const del = t.closest("[data-al-del]");
    if (del) {
      const id = Number(del.dataset.alDel);
      mutate((a) => (a.features = a.features.filter((f) => f.id !== id)));
      renderFeatures();
      return announce(T("Feature removed.", "Función quitada."));
    }
    const term = t.closest("[data-al-term]");
    if (term) return crushClick(Number(term.dataset.alTerm));
    if (t.closest("[data-al-crush-reset]")) return ((crush.sig = ""), renderDerived());
    for (const p of Object.values(MATH)) if (p.click(e)) return keepFocus(renderActive);
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === "al-name") return mutate((a) => (a.name = t.value), "light");
    if (t.id === "al-own") {
      mutate((a) => {
        a.concept = t.value;
        getState().choice = a.concept.trim();
      }, "light");
      return renderDesign();
    }
    if (t.id === "al-members") return mutate((a) => (a.members = Number(t.value)));
    const f = t.closest("[data-al-f]");
    if (f) {
      const id = Number(f.dataset.id);
      const k = f.dataset.alF;
      if (k === "price" && t.value === "") return;
      mutate((a) => {
        const x = a.features.find((z) => z.id === id);
        if (x) x[k] = k === "price" || k === "e" ? Number(f.value) : f.value;
      });
      if (k === "kind") renderPhone();
      return;
    }
    for (const p of Object.values(MATH)) if (p.input(e)) return;
  }
  function onSubmit(e) {
    for (const p of Object.values(MATH))
      if (p.submit?.(e)) {
        e.preventDefault();
        return keepFocus(renderActive);
      }
    e.preventDefault();
  }
  return {
    html,
    render,
    attach(section) {
      host = section.querySelector("#al");
      if (!host) return;
      seenDone = null;
      host.addEventListener("click", onClick);
      host.addEventListener("input", onInput);
      host.addEventListener("change", onInput);
      host.addEventListener("submit", onSubmit);
      syncDesign();
      render();
    },
    detach() {
      host = null;
    },
    restored(data) {
      if (data) getState().workbench.rules = cleanRules(data);
      crush.sig = "";
      render();
    },
  };
}

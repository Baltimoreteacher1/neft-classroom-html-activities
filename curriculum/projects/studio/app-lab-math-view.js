/**
 * App Lab math worlds: Bundle Builder (distributive property), Gift Pack Factory (greatest common
 * factor) and Order Up! with Launch Day (evaluating the student's own price rule).
 * Each factory takes the shared context from app-lab-view.js and returns { html, render, click, input, destroy }.
 * Everything is computed from the student's own app numbers (app-lab.mjs); nothing is graded here.
 */
import { esc } from "./models-kit.mjs";
import {
  FEATURE_EMOJI,
  bundleModel,
  billAt,
  factorCard,
  featureText,
  leftovers,
  orderFor,
  packModel,
  ruleText,
  rulesOf,
  termText,
} from "./app-lab.mjs";

const num = (el, lo, hi) => {
  const n = Math.trunc(Number(el?.value));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null;
};
const stepper = (id, label, value, lo, hi, dataAttr) =>
  `<div class="al-step"><label for="${id}">${label}</label><div class="al-stepper"><button type="button" class="secondary" data-${dataAttr}="-1" aria-label="${esc(label)} −1">−</button><input id="${id}" type="number" inputmode="numeric" min="${lo}" max="${hi}" value="${value}" data-al-num="${dataAttr}"><button type="button" class="secondary" data-${dataAttr}="1" aria-label="${esc(label)} +1">+</button></div></div>`;
const emojiSelect = (id, label, value, key) =>
  `<label for="${id}" class="al-mini">${label}</label><select id="${id}" data-al-pe="${key}">${FEATURE_EMOJI.map((e, i) => `<option value="${i}"${i === value ? " selected" : ""}>${e}</option>`).join("")}</select>`;

/* ================================================================== bundle */
export function createBundle(ctx) {
  let step = 3;
  const { T } = ctx;
  function svg(b) {
    const W = 360,
      left = 38,
      top = 36,
      rh = 20;
    const total = b.terms[0].c + b.terms[1].c;
    const w0 = 70 + (220 * b.terms[0].c) / total;
    const w1 = 70 + (220 * b.terms[1].c) / total;
    const H = top + b.n * rh + 44;
    const block = (x, w, t, s, f) => {
      const fill = t.x ? "#f6cfbb" : "#e4efbb";
      const rows = Array.from(
        { length: b.n - 1 },
        (_, r) =>
          `<line x1="${x}" x2="${x + w}" y1="${top + (r + 1) * rh}" y2="${top + (r + 1) * rh}" stroke="#14594f" stroke-dasharray="4 3" opacity=".55"/>`,
      ).join("");
      return `<rect x="${x}" y="${top}" width="${w}" height="${b.n * rh}" fill="${fill}" stroke="#14594f" stroke-width="2"/>${rows}<text x="${x + w / 2}" y="${top - 10}" font-size="15" font-weight="700" text-anchor="middle" fill="#142c3b">${esc(`${f ? FEATURE_EMOJI[f.e] : ""} ${termText(t)}`.trim())}</text><text x="${x + w / 2}" y="${top + b.n * rh + 24}" font-size="15" font-weight="700" text-anchor="middle" fill="#142c3b">${step >= 1 ? esc(`${b.n}·${termText(t)}${step >= 2 ? ` = ${termText(s)}` : ""}`) : ""}</text>`;
    };
    const x1 = left + 10;
    const brace = `<text x="${left - 4}" y="${top + (b.n * rh) / 2 + 6}" font-size="20" font-weight="800" text-anchor="end" fill="#b53e20">${b.n}×</text>`;
    const wrap =
      step === 0
        ? `<rect x="${x1 - 5}" y="${top - 5}" width="${w0 + w1 + 10}" height="${b.n * rh + 10}" rx="8" fill="none" stroke="#b53e20" stroke-width="3"/>`
        : "";
    const desc = `${b.n} rows by ${termText(b.terms[0])} and ${termText(b.terms[1])}: ${b.grouped} = ${b.expanded}`;
    return `<svg class="al-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}"><rect width="${W}" height="${H}" fill="#fff"/>${brace}${block(x1, w0, b.terms[0], b.scaled[0], b.A)}${block(x1 + w0, w1, b.terms[1], b.scaled[1], b.B)}${wrap}</svg>`;
  }
  function body() {
    const app = ctx.app();
    if (app.features.length < 2)
      return `<p class="al-empty">${T("Add at least two features in the Price world, then come back to bundle them.", "Agrega al menos dos funciones en el mundo Precio y vuelve para combinarlas.")}</p><button type="button" data-al-go="price">${T("Go to Price", "Ir a Precio")}</button>`;
    const opts = (sel) =>
      `<option value="">${T("Choose…", "Elige…")}</option>${app.features.map((f) => `<option value="${f.id}"${f.id === sel ? " selected" : ""}>${FEATURE_EMOJI[f.e]} ${esc(f.name || T("feature", "función"))} (${esc(featureText(f))})</option>`).join("")}`;
    const picks = `<div class="al-row"><label for="al-b-a">${T("Item 1", "Artículo 1")}</label><select id="al-b-a" data-al-b="a">${opts(app.bundle.a)}</select><label for="al-b-b">${T("Item 2", "Artículo 2")}</label><select id="al-b-b" data-al-b="b">${opts(app.bundle.b)}</select></div>${stepper("al-b-n", T("Bundles", "Paquetes"), app.bundle.n, 2, 12, "bn")}`;
    const b = bundleModel(app);
    if (!b)
      return `${picks}<p class="al-empty">${T("Pick two different features to see the distributive property as an area model.", "Elige dos funciones distintas para ver la propiedad distributiva como un modelo de área.")}</p>`;
    const steps = [
      [
        T("Grouped", "Agrupado"),
        `${b.grouped}`,
        T(
          `${b.n} bundles, and each bundle holds ${termText(b.terms[0])} and ${termText(b.terms[1])}.`,
          `${b.n} paquetes, y cada uno tiene ${termText(b.terms[0])} y ${termText(b.terms[1])}.`,
        ),
      ],
      [
        T("Distribute", "Distribuir"),
        b.distributed,
        T(
          `The ${b.n} multiplies EVERY term inside the parentheses.`,
          `El ${b.n} multiplica CADA término dentro del paréntesis.`,
        ),
      ],
      [
        T("Multiply", "Multiplicar"),
        b.expanded +
          (b.sameKind && b.terms[0].x ? ` = ${b.combined}` : b.sameKind ? ` = ${b.combined}` : ""),
        b.sameKind
          ? T(
              "Both terms are like terms, so they combine.",
              "Los dos términos son semejantes, así que se combinan.",
            )
          : T(
              "One term has x and one does not, so they stay separate.",
              "Un término tiene x y el otro no, así que quedan separados.",
            ),
      ],
      [
        T("Check", "Comprobar"),
        `${b.members} → ${b.groupedAt} = ${b.expandedAt}`,
        b.groupedAt === b.expandedAt
          ? T(
              `At x = ${b.members} both forms give ${b.groupedAt}. They match for every x, not just this one.`,
              `Con x = ${b.members} ambas formas dan ${b.groupedAt}. Coinciden para todo x, no solo este.`,
            )
          : "",
      ],
    ];
    const tabs = steps
      .map(
        ([n], i) =>
          `<button type="button" class="secondary small" data-al-bstep="${i}" aria-pressed="${i === step}">${i + 1}. ${n}</button>`,
      )
      .join("");
    const shown = steps
      .slice(0, step + 1)
      .map(
        ([n, expr, why], i) =>
          `<li${i === step ? ' class="is-now"' : ""}><strong>${n}:</strong> <span class="al-math">${esc(expr)}</span><br><span class="muted">${esc(why)}</span></li>`,
      )
      .join("");
    return `${picks}<div class="al-row" role="group" aria-label="${T("Steps", "Pasos")}">${tabs}</div><div class="al-stage">${svg(b)}</div><ol class="al-steps">${shown}</ol>`;
  }
  return {
    html: () =>
      `<h3>🎁 ${T("Bundle Builder", "Constructor de paquetes")}</h3><p>${T("A bundle deal is the distributive property in real life: n(a + b) = na + nb. Pick two features and watch the area model split.", "Una oferta de paquetes es la propiedad distributiva en la vida real: n(a + b) = na + nb. Elige dos funciones y mira cómo se divide el modelo de área.")}</p><p class="al-link">📱 ${T("On your phone: the Shop screen lists this deal and its price.", "En tu teléfono: la pantalla Tienda muestra esta oferta y su precio.")}</p><div id="al-bundle"></div>`,
    render: (host) => (host.querySelector("#al-bundle").innerHTML = body()),
    click(e) {
      const s = e.target.closest("[data-al-bstep]");
      if (s) return ((step = Number(s.dataset.alBstep)), true);
      const d = e.target.closest("[data-bn]");
      if (d) return (ctx.mutate((a) => (a.bundle.n += Number(d.dataset.bn))), true);
      return false;
    },
    input(e) {
      const sel = e.target.closest("[data-al-b]");
      if (sel)
        return (
          ctx.mutate((a) => (a.bundle[sel.dataset.alB] = Number(sel.value) || null)),
          ctx.announce(T("Bundle updated.", "Paquete actualizado.")),
          true
        );
      if (e.target.dataset?.alNum === "bn") {
        const v = num(e.target, 2, 12);
        if (v) ctx.mutate((a) => (a.bundle.n = v));
        return true;
      }
      return false;
    },
    destroy() {},
  };
}

/* ================================================================= packs */
export function createPacks(ctx) {
  const { T } = ctx;
  const chips = (list, other, g) =>
    list
      .map(
        (k) =>
          `<span class="al-chip${other.includes(k) ? " is-common" : ""}${k === g ? " is-gcf" : ""}">${k}</span>`,
      )
      .join("");
  const box = (n, e, pa, pb) =>
    `<li class="al-pack" aria-label="${n}: ${pa} ${FEATURE_EMOJI[e[0]]}, ${pb} ${FEATURE_EMOJI[e[1]]}"><span aria-hidden="true">${FEATURE_EMOJI[e[0]].repeat(pa)}<br>${FEATURE_EMOJI[e[1]].repeat(pb)}</span></li>`;
  function body() {
    const app = ctx.app();
    const { p, q, ea, eb } = app.pack;
    const m = packModel(p, q);
    const tries = Math.min(app.pack.tries, Math.min(p, q));
    const left = leftovers(p, q, tries);
    const ea2 = FEATURE_EMOJI[ea],
      eb2 = FEATURE_EMOJI[eb];
    const shownPacks = Math.min(tries, 12);
    const per = [Math.floor(p / tries), Math.floor(q / tries)];
    const boxes = Array.from({ length: shownPacks }, (_, i) =>
      box(i + 1, [ea, eb], per[0], per[1]),
    ).join("");
    const more = tries > 12 ? `<li class="al-pack al-more">+${tries - 12}</li>` : "";
    const status = left.ok
      ? tries === m.g
        ? T(
            `🏆 ${tries} packs, nothing left over, and no bigger number works. ${tries} is the GREATEST common factor!`,
            `🏆 ${tries} paquetes, sin sobrantes, y ningún número mayor funciona. ¡${tries} es el MÁXIMO común divisor!`,
          )
        : T(
            `✅ ${tries} packs and nothing left over. ${tries} is a common factor. Can you make MORE packs?`,
            `✅ ${tries} paquetes y no sobra nada. ${tries} es un factor común. ¿Puedes hacer MÁS paquetes?`,
          )
      : T(
          `❌ ${left.a} ${ea2} and ${left.b} ${eb2} are left over, so the packs would not be fair. ${tries} is not a common factor.`,
          `❌ Sobran ${left.a} ${ea2} y ${left.b} ${eb2}, así que los paquetes no serían justos. ${tries} no es un factor común.`,
        );
    const rule = rulesOf(app);
    const card = factorCard(rule);
    const cardBody = !card
      ? T(
          "Add a per-user feature and a one-time fee in Price to factor your price card.",
          "Agrega una función por usuario y una cuota única en Precio para factorizar tu tarjeta de precios.",
        )
      : card.g === 1
        ? T(
            `Your card ${ruleText(rule)} has GCF 1, so no whole number comes out front. Change one price (try a multiple of the other) and watch it factor!`,
            `Tu tarjeta ${ruleText(rule)} tiene MCD 1, así que no sale ningún entero. ¡Cambia un precio (prueba un múltiplo del otro) y mira cómo se factoriza!`,
          )
        : T(
            `GCF of ${rule.a} and ${rule.b} is ${card.g}. Factor it out: <strong class="al-math">${esc(card.text)}</strong>`,
            `El MCD de ${rule.a} y ${rule.b} es ${card.g}. Sácalo como factor: <strong class="al-math">${esc(card.text)}</strong>`,
          );
    return `<div class="al-row">${stepper("al-p", T("First item", "Primer artículo"), p, 1, 60, "pp")}${emojiSelect("al-pea", "", ea, "ea")}${stepper("al-q", T("Second item", "Segundo artículo"), q, 1, 60, "pq")}${emojiSelect("al-peb", "", eb, "eb")}</div>
${app.features.length >= 2 ? `<div class="al-row"><button type="button" class="secondary small" data-al-usefeat="1">🔗 ${T("Gift my app's first two features", "Regalar las dos primeras funciones de mi app")}: ${FEATURE_EMOJI[app.features[0].e]} ${FEATURE_EMOJI[app.features[1].e]}</button></div>` : ""}<div class="al-row"><span>${T("Quick starts:", "Para empezar:")}</span>${[
      [24, 36],
      [18, 30],
      [12, 20],
      [16, 28],
      [45, 60],
    ]
      .map(
        ([a, b]) =>
          `<button type="button" class="secondary small" data-al-preset="${a},${b}">${a} &amp; ${b}</button>`,
      )
      .join("")}</div>
<h4>${T("Make identical gift packs", "Haz paquetes de regalo idénticos")}</h4><p class="muted">${T(`Share ${p} ${ea2} and ${q} ${eb2} equally into packs with NOTHING left over. How many packs can you make?`, `Reparte ${p} ${ea2} y ${q} ${eb2} en partes iguales sin que SOBRE nada. ¿Cuántos paquetes puedes hacer?`)}</p>
<div class="al-row">${stepper("al-t", T("Packs", "Paquetes"), tries, 1, Math.min(p, q), "pt")}</div>
<p class="al-status ${left.ok ? "ok" : "no"}" role="status">${status}</p>
<ul class="al-packs">${boxes}${more}</ul>${left.ok ? "" : `<p class="al-tray" aria-hidden="true">${T("Left over:", "Sobran:")} ${ea2.repeat(left.a)} ${eb2.repeat(left.b)}</p>`}
<div class="al-two"><div><h4>${T(`Factors of ${p}`, `Factores de ${p}`)}</h4><p class="al-chips">${chips(m.fp, m.common, m.g)}</p></div><div><h4>${T(`Factors of ${q}`, `Factores de ${q}`)}</h4><p class="al-chips">${chips(m.fq, m.common, m.g)}</p></div></div>
<p class="muted">${T("Green chips are factors of both numbers. The gold chip is the greatest one.", "Las fichas verdes son factores de ambos números. La dorada es la mayor.")}</p>
<p class="al-big al-math">${esc(m.factored)}</p><p class="muted">${T(`Each pack holds ${m.each[0]} + ${m.each[1]}, and there are ${m.g} packs: that is why ${m.g} comes out front.`, `Cada paquete tiene ${m.each[0]} + ${m.each[1]} y hay ${m.g} paquetes: por eso ${m.g} sale como factor.`)}</p>
<h4>${T("Factor your price card", "Factoriza tu tarjeta de precios")}</h4><p>${cardBody}</p>`;
  }
  return {
    html: () =>
      `<h3>📦 ${T("Gift Pack Factory", "Fábrica de paquetes")}</h3><p>${T("Launch gift! Split two quantities into the most identical packs possible. The greatest common factor tells you how many.", "¡Regalo de lanzamiento! Divide dos cantidades en la mayor cantidad posible de paquetes idénticos. El máximo común divisor te dice cuántos.")}</p><p class="al-link">📱 ${T("On your phone: the Home screen shows your launch gift and your factored price card.", "En tu teléfono: la pantalla Inicio muestra tu regalo de lanzamiento y tu tarjeta de precios factorizada.")}</p><div id="al-packs"></div>`,
    render: (host) => (host.querySelector("#al-packs").innerHTML = body()),
    click(e) {
      if (e.target.closest("[data-al-usefeat]")) {
        const f = ctx.app().features;
        if (f.length >= 2) ctx.mutate((x) => ((x.pack.ea = f[0].e), (x.pack.eb = f[1].e)));
        return true;
      }
      const pre = e.target.closest("[data-al-preset]");
      if (pre) {
        const [a, b] = pre.dataset.alPreset.split(",").map(Number);
        ctx.mutate((x) => ((x.pack.p = a), (x.pack.q = b), (x.pack.tries = 1)));
        return true;
      }
      const d = e.target.closest("[data-pp],[data-pq],[data-pt]");
      if (!d) return false;
      const k = d.dataset.pp ? "p" : d.dataset.pq ? "q" : "tries";
      ctx.mutate((x) => (x.pack[k] += Number(d.dataset.pp || d.dataset.pq || d.dataset.pt)));
      return true;
    },
    input(e) {
      const pe = e.target.closest("[data-al-pe]");
      if (pe) return (ctx.mutate((a) => (a.pack[pe.dataset.alPe] = Number(pe.value))), true);
      const k = { pp: "p", pq: "q", pt: "tries" }[e.target.dataset?.alNum];
      if (!k) return false;
      const v = num(e.target, 1, 60);
      if (v) ctx.mutate((a) => (a.pack[k] = v));
      return true;
    },
    destroy() {},
  };
}

/* ================================================================ orders */
const CUSTOMERS = ["🧑‍🚀", "👩‍🎤", "🧑‍🎨", "🦸", "🧑‍🍳", "🐱", "🐶", "🦊"];
export function createOrders(ctx) {
  const { T } = ctx;
  let seed = (Date.now() % 40) + 1;
  let wrong = 0;
  let served = 0;
  let feedback = "";
  let timer = null;
  const calm = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function body() {
    const app = ctx.app();
    const rule = rulesOf(app);
    if (!rule.a && !rule.b)
      return `<p class="al-empty">${T("Add features in the Price world so customers have something to buy.", "Agrega funciones en el mundo Precio para que los clientes tengan qué comprar.")}</p><button type="button" data-al-go="price">${T("Go to Price", "Ir a Precio")}</button>`;
    const o = orderFor(app, seed);
    const hint =
      wrong >= 2
        ? `<ol class="al-steps">${o.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`
        : wrong === 1
          ? `<p class="muted">${T("Hint: swap x for the number of users, multiply first, then add.", "Pista: cambia x por el número de usuarios, multiplica primero y luego suma.")}</p>`
          : "";
    return `<div class="al-order"><div class="al-cust" aria-hidden="true">${CUSTOMERS[seed % CUSTOMERS.length]}</div><div class="al-bubble"><p><strong>${esc(o.prompt)}</strong></p><p class="al-math">${esc(o.expression)}</p></div></div>
<form class="al-row" data-al-form="serve" novalidate><label for="al-ans">${T("Total price", "Precio total")}</label><input id="al-ans" type="number" inputmode="numeric" autocomplete="off"><button type="submit">${T("Serve order", "Servir pedido")}</button><button type="button" class="secondary" data-al-next="1">${T("Next customer", "Siguiente cliente")}</button></form>
<p class="al-status ${feedback.startsWith("🎉") ? "ok" : feedback ? "no" : ""}" role="status">${esc(feedback)}</p>${hint}<p class="muted">${T("Orders served", "Pedidos servidos")}: <strong>${served}</strong></p>
<h4>🚀 ${T("Launch Day", "Día de lanzamiento")}</h4><p class="muted">${T(`Watch ${app.members} users join your app one at a time. The price rule ${ruleText(rule)} decides the bill at every step.`, `Mira cómo ${app.members} usuarios se unen a tu app uno por uno. La regla ${ruleText(rule)} decide la cuenta en cada paso.`)}</p>
<div class="al-row"><button type="button" data-al-launch="1">🚀 ${T("Launch!", "¡Lanzar!")}</button></div><div class="al-launch" aria-hidden="true"><div class="al-bar"><span id="al-bar"></span></div><p id="al-tick" class="al-big al-math"></p></div><p id="al-launch-done" class="al-status ok" role="status"></p>`;
  }
  function launch() {
    clearInterval(timer);
    const app = ctx.app();
    const rule = rulesOf(app);
    const m = app.members;
    const bar = ctx.host().querySelector("#al-bar"),
      tick = ctx.host().querySelector("#al-tick"),
      done = ctx.host().querySelector("#al-launch-done");
    if (!bar) return;
    done.textContent = "";
    let k = calm() ? m : 0;
    const draw = () => {
      bar.style.width = `${(k / m) * 100}%`;
      tick.textContent = `👥 ${k} → $${billAt(rule, k)}`;
      if (k >= m) {
        clearInterval(timer);
        done.textContent = T(
          `🎉 Launch day! ${m} users joined and the bill is ${rule.a} × ${m} + ${rule.b} = $${billAt(rule, m)}.`,
          `🎉 ¡Día de lanzamiento! Se unieron ${m} usuarios y la cuenta es ${rule.a} × ${m} + ${rule.b} = $${billAt(rule, m)}.`,
        );
      }
    };
    draw();
    if (k < m)
      timer = setInterval(
        () => {
          k += 1;
          draw();
        },
        Math.max(60, Math.min(220, 3000 / m)),
      );
  }
  return {
    html: () =>
      `<h3>🛎️ ${T("Order Up!", "¡Pedido listo!")}</h3><p>${T("Customers use YOUR price rule. Work out each bill, then launch your app and watch the money roll in.", "Los clientes usan TU regla de precios. Calcula cada cuenta, lanza tu app y mira entrar el dinero.")}</p><p class="al-link">📱 ${T("On your phone: the Bill screen shows exactly how each order adds up.", "En tu teléfono: la pantalla Cuenta muestra cómo suma cada pedido.")}</p><div id="al-orders"></div>`,
    render: (host) => (host.querySelector("#al-orders").innerHTML = body()),
    click(e) {
      if (e.target.closest("[data-al-launch]")) return (launch(), false);
      if (e.target.closest("[data-al-next]"))
        return ((seed += 1), (wrong = 0), (feedback = ""), true);
      return false;
    },
    submit(e) {
      if (e.target.closest("[data-al-form]")?.dataset.alForm !== "serve") return false;
      const v = e.target.querySelector("#al-ans").value.trim();
      const o = orderFor(ctx.app(), seed);
      if (v === "" || !Number.isFinite(Number(v)))
        feedback = T("Type the total as a number.", "Escribe el total como un número.");
      else if (Number(v) === o.answer) {
        served += 1;
        feedback = T(
          `🎉 Yes! ${o.answer} is right. Customer happy.`,
          `🎉 ¡Sí! ${o.answer} es correcto. Cliente feliz.`,
        );
        seed += 1;
        wrong = 0;
        ctx.announce(feedback);
        return true;
      } else {
        wrong += 1;
        feedback = T(
          "Not quite. Check your order of operations and try again.",
          "Casi. Revisa el orden de las operaciones y vuelve a intentarlo.",
        );
      }
      return true;
    },
    input: () => false,
    destroy: () => clearInterval(timer),
  };
}

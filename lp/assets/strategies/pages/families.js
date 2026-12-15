// Family Resource Center (/strategies/families/): filters the static home-activity cards by grade band and domain,
// lets a teacher pick activities and print them as a family handout in English, Spanish or both (Spanish is a draft),
// and links each activity to the home-practice letter.
import { BASE, L, esc, fail, live, loadReference, mount, pageData, t } from "../ui.js";
import { announce, printPages, reviewBadge } from "./fam-common.js";

const el = mount("families");
const LETTER = `${BASE}letters/?template=home-practice-plan`;
const BANDS = { k2: [0, 2], g35: [3, 5], g612: [6, 12] };
let ref;
let band = "";
let domain = "";
let hlang = "both";
const picked = new Set();

/** A UI string in a fixed language (the handout's language, not the page's). */
const tIn = (key, lang) => {
  const e = (pageData("lp-i18n") || {})[key];
  return e?.[lang] || e?.en || key;
};
const act = (id) => ref.homeActivities.find((h) => h.id === id);
const domName = (d, lang) => ref.taxonomy.domains.find((x) => x.id === d)?.[lang] || d;

function applyFilter() {
  let shown = 0;
  for (const sec of document.querySelectorAll(".ss-home")) {
    const key = sec.querySelector("h3")?.id?.replace("fam-", "");
    let n = 0;
    for (const card of sec.querySelectorAll("[data-ss-home]")) {
      const h = act(card.dataset.ssHome);
      const ok = (!band || band === key) && (!domain || h?.domain === domain);
      card.hidden = !ok;
      if (ok) n++;
    }
    sec.hidden = n === 0;
    shown += n;
  }
  return shown;
}

function enhanceCards() {
  for (const card of document.querySelectorAll("[data-ss-home]")) {
    const h = act(card.dataset.ssHome);
    if (!h) continue;
    let box = card.querySelector("[data-ss-fam-card]");
    if (!box) {
      box = document.createElement("div");
      box.className = "btn-row no-print";
      box.setAttribute("data-ss-fam-card", "");
      card.append(box);
    }
    const cid = `ss-ha-${h.id}`;
    box.innerHTML = `<label class="check" for="${cid}"><input type="checkbox" id="${cid}" value="${esc(h.id)}"${picked.has(h.id) ? " checked" : ""}> <span>${esc(t("ss.fam.ha.add"))}<span class="visually-hidden">: ${esc(L(h.title))}</span></span></label> <a href="${LETTER}">${esc(t("ss.fam.ha.letter"))}<span class="visually-hidden">: ${esc(L(h.title))}</span></a>`;
    box.querySelector("input").addEventListener("change", (e) => {
      if (e.target.checked) picked.add(h.id);
      else picked.delete(h.id);
      updateCount();
    });
  }
}

function updateCount() {
  const b = el.querySelector("[data-ss-ha-print]");
  if (b) b.textContent = t("ss.fam.ha.print", { n: picked.size });
}

function handout() {
  const list = ref.homeActivities.filter((h) => picked.has(h.id));
  const langs = hlang === "both" ? ["en", "es"] : [hlang];
  const block = (h, lang) =>
    `<div lang="${lang}"><h3>${esc(h.title[lang])}</h3><p class="ss-sheet-meta"><span>${esc(domName(h.domain, lang))}</span><span>${esc(tIn("ss.fam.ha.minutes", lang).replace("{n}", h.minutes))}</span></p><ol>${h.steps[lang].map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>`;
  const head = langs.map((l) => esc(tIn("ss.fam.ha.sheetTitle", l))).join(" · ");
  const intro = langs
    .map((l) => `<p lang="${l}">${esc(tIn("ss.fam.ha.sheetIntro", l))}</p>`)
    .join("");
  return `<div class="ss-sheet ss-fam-handout"><h2>${head}</h2>${intro}${list
    .map(
      (h) => `<section class="ss-fam-ha-item">${langs.map((l) => block(h, l)).join("")}</section>`,
    )
    .join(
      "",
    )}${langs.includes("es") ? `<p class="ss-fam-small">${esc(tIn("ss.fam.ha.esDraft", "en"))} / <span lang="es">${esc(tIn("ss.fam.ha.esDraft", "es"))}</span></p>` : ""}</div>`;
}

function render() {
  if (!ref) return;
  el.innerHTML = `<div class="ss-fam ss-fam-families no-print">
<div class="ss-toolbar">
<div class="field"><label for="ss-ha-band">${esc(t("ss.fam.ha.band"))}</label><select id="ss-ha-band"><option value="">${esc(t("ss.fam.ha.allGrades"))}</option>${Object.keys(
    BANDS,
  )
    .map(
      (k) =>
        `<option value="${k}"${k === band ? " selected" : ""}>${esc(t(`ss.fam.${k}`))}</option>`,
    )
    .join("")}</select></div>
<div class="field"><label for="ss-ha-domain">${esc(t("ss.fam.ha.domain"))}</label><select id="ss-ha-domain"><option value="">${esc(t("ss.fam.ha.allDomains"))}</option>${ref.taxonomy.domains
    .map(
      (d) =>
        `<option value="${esc(d.id)}"${d.id === domain ? " selected" : ""}>${esc(L(d))}</option>`,
    )
    .join("")}</select></div>
</div>
<p role="status" data-ss-ha-count></p>
<section class="card" aria-labelledby="ss-ha-h"><h3 id="ss-ha-h">${esc(t("ss.fam.ha.handout"))}</h3>
<p class="muted">${esc(t("ss.fam.ha.handout.d"))}</p>
<fieldset><legend>${esc(t("ss.fam.ha.lang"))}</legend><div class="btn-row">${["en", "es", "both"]
    .map(
      (l) =>
        `<label class="check"><input type="radio" name="ss-ha-lang" value="${l}"${l === hlang ? " checked" : ""}> <span>${esc(t(`ss.fam.ha.lang.${l}`))}</span></label>`,
    )
    .join("")}</div></fieldset>
${hlang !== "en" ? `<p class="note amber">${reviewBadge()} ${esc(t("ss.fam.ha.esNote"))}</p>` : ""}
<div class="btn-row"><button type="button" class="btn" data-ss-ha-print>${esc(t("ss.fam.ha.print", { n: picked.size }))}</button><button type="button" class="btn ghost" data-ss-ha-all>${esc(t("ss.fam.ha.pickShown"))}</button><button type="button" class="btn ghost" data-ss-ha-none>${esc(t("ss.fam.ha.clear"))}</button></div>
<p><a href="${LETTER}">${esc(t("ss.fam.ha.letterLong"))}</a></p>
<p class="muted" role="status" data-ss-ha-status></p>
</section></div>`;
  enhanceCards();
  const count = () => {
    const n = applyFilter();
    el.querySelector("[data-ss-ha-count]").innerHTML = n
      ? esc(t("ss.fam.ha.showing", { n }))
      : `${esc(t("ss.fam.ha.none"))} <button type="button" class="btn ghost" data-ss-ha-reset>${esc(t("ss.fam.ha.reset"))}</button>`;
    el.querySelector("[data-ss-ha-reset]")?.addEventListener("click", () => {
      band = "";
      domain = "";
      render();
      el.querySelector("#ss-ha-band").focus();
    });
  };
  count();
  el.querySelector("#ss-ha-band").addEventListener("change", (e) => {
    band = e.target.value;
    count();
  });
  el.querySelector("#ss-ha-domain").addEventListener("change", (e) => {
    domain = e.target.value;
    count();
  });
  el.querySelectorAll("input[name=ss-ha-lang]").forEach((r) =>
    r.addEventListener("change", () => {
      hlang = r.value;
      render();
      el.querySelector(`input[name=ss-ha-lang][value=${hlang}]`).focus();
    }),
  );
  const status = el.querySelector("[data-ss-ha-status]");
  el.querySelector("[data-ss-ha-all]").addEventListener("click", () => {
    for (const card of document.querySelectorAll("[data-ss-home]"))
      if (!card.hidden) picked.add(card.dataset.ssHome);
    enhanceCards();
    updateCount();
    announce(status, t("ss.fam.ha.picked", { n: picked.size }));
  });
  el.querySelector("[data-ss-ha-none]").addEventListener("click", () => {
    picked.clear();
    enhanceCards();
    updateCount();
    announce(status, t("ss.fam.ha.cleared"));
  });
  el.querySelector("[data-ss-ha-print]").addEventListener("click", () => {
    if (!picked.size) return announce(status, t("ss.fam.ha.pickFirst"));
    printPages([handout()]);
  });
}

loadReference()
  .then((r) => {
    ref = r;
    live(render);
    render();
  })
  .catch((e) => fail(el, e));

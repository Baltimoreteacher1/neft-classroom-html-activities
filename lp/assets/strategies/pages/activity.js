// Strategy page script (/strategies/<slug>/). Enhances the static page from tools/lp/site/strategies.mjs (activityBody):
// save, add to lesson plan, the class's students by support tier on the Scaffold tab, organizer print/copy/Word,
// similar strategies with compare links, and the resource generator. Usage events go through store.log only.
import { copyText, download, toast } from "../../lib.js";
import { domainLevel, tierGroups } from "../engine.js";
import { organizerHtml, organizerText } from "../organizer.js";
import { similar } from "../recommend.js";
import {
  BASE,
  contentLang,
  esc,
  L,
  levelText,
  live,
  loadActivity,
  loadIndex,
  pageData,
  sectionPicker,
  sourceBadge,
  store,
  t,
  today,
} from "../ui.js";
import { orgBlocks, tl } from "./activity-content.js";
import { loadExporter, mountGenerator, printHtml } from "./activity-gen.js";

const root = document.querySelector("[data-ss-activity]");
const meta = pageData("ss-activity");
const NAME_CAP = 30;

if (root && meta?.slug) init().catch((err) => console.error(err));

async function init() {
  const slug = meta.slug;
  store.log("view", slug);
  wireSave(slug);
  wirePlan(slug);
  wireOrganizers(slug);
  const [a, index] = await Promise.all([loadActivity(slug), loadIndex().catch(() => null)]);
  const renders = [() => renderSave(slug), () => renderTiers(a)];
  if (index) {
    const row = index.find((r) => r.slug === slug);
    if (row) renders.push(() => renderSimilar(index, row));
  }
  const gen = root.querySelector("[data-ss-generator]");
  const genRender = gen ? mountGenerator(gen, a, root) : null;
  const renderAll = () => {
    for (const r of renders) r();
  };
  renderAll();
  // Store changes re-render the class parts only; the generator keeps its form and re-renders on language change.
  live(renderAll);
  if (genRender) document.addEventListener("lp:lang", genRender);
}

/* ---------- save ---------- */

function renderSave(slug) {
  const b = root.querySelector("[data-ss-save]");
  if (b) b.setAttribute("aria-pressed", String(store.isSaved(slug)));
}
function wireSave(slug) {
  const b = root.querySelector("[data-ss-save]");
  if (!b) return;
  renderSave(slug);
  b.addEventListener("click", () => {
    const on = store.toggleSaved(slug);
    renderSave(slug);
    toast(t(on ? "ss.act.savedOn" : "ss.act.savedOff"));
  });
}

/* ---------- add to lesson plan ---------- */

function wirePlan(slug) {
  const btn = root.querySelector("[data-ss-plan]");
  const pop = root.querySelector("[data-ss-plan-pop]");
  if (!btn || !pop) return;
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "ss-plan-pop");
  pop.id = "ss-plan-pop";
  const close = () => {
    pop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    btn.focus();
  };
  const open = () => {
    pop.innerHTML = `<form class="card ss-act-plan" data-act-plan novalidate>
<h3 tabindex="-1">${esc(t("ss.act.plan.title"))}</h3>
<div class="field"><label for="ss-plan-date">${esc(t("ss.act.plan.date"))}</label><input id="ss-plan-date" name="date" type="date" required value="${today()}" aria-describedby="ss-plan-err"></div>
<div class="field"><label for="ss-plan-note">${esc(t("ss.act.plan.note"))}</label><textarea id="ss-plan-note" name="note" rows="2" maxlength="200"></textarea></div>
<p class="ss-act-err" id="ss-plan-err" role="alert" hidden></p>
<div class="btn-row"><button type="submit" class="btn">${esc(t("ss.act.plan.add"))}</button><button type="button" class="btn ghost" data-act-plan-cancel>${esc(t("ss.act.plan.cancel"))}</button></div>
</form><p class="ss-act-status" role="status" aria-live="polite" data-act-plan-status></p>`;
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    pop.querySelector("#ss-plan-date").focus();
    const form = pop.querySelector("form");
    pop.querySelector("[data-act-plan-cancel]").addEventListener("click", close);
    form.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const date = form.date.value;
      const note = form.note.value.trim().slice(0, 200);
      const err = pop.querySelector("#ss-plan-err");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
        err.textContent = t("ss.act.plan.errDate");
        err.hidden = false;
        form.date.setAttribute("aria-invalid", "true");
        form.date.focus();
        return;
      }
      const entry = {
        id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        date,
        slug,
        note,
      };
      const ok = store.update((st) => {
        st.planner = [...st.planner, entry];
        return st;
      });
      if (ok === false) {
        err.textContent = t("ss.act.plan.errSave");
        err.hidden = false;
        return;
      }
      store.log("plan", slug);
      form.remove();
      const s = pop.querySelector("[data-act-plan-status]");
      s.innerHTML = `${esc(t("ss.act.plan.done", { date }))} <a href="${BASE}planner/#week">${esc(t("ss.act.plan.open"))}</a>`;
      s.querySelector("a").focus();
      toast(t("ss.act.plan.done", { date }));
    });
  };
  btn.addEventListener("click", () => (pop.hidden ? open() : close()));
}

/* ---------- Scaffold tab: the class by support tier ---------- */

function studentList(list, domain) {
  const li = (s) => {
    const lv = domainLevel(s, domain);
    return `<li><span class="ss-act-nick">${esc(s.alias)}</span> <span class="ss-act-level">${esc(levelText(lv))}</span> ${sourceBadge(lv)}</li>`;
  };
  const shown = list.slice(0, NAME_CAP);
  const more =
    list.length > NAME_CAP
      ? `<button type="button" class="btn ghost" data-act-more aria-expanded="false">${esc(t("ss.act.tier.viewAll", { n: list.length }))}</button>`
      : "";
  return `<ul class="ss-names ss-act-names">${shown.map(li).join("")}</ul>${more}<ul class="ss-names ss-act-names" data-act-rest hidden>${list.slice(NAME_CAP).map(li).join("")}</ul>`;
}

function renderTiers(a) {
  const pick = root.querySelector("[data-ss-class-pick]");
  if (!pick) return;
  const domain = a.domains[0];
  const slots = ["high", "moderate", "light", "unscored"].map((k) =>
    root.querySelector(`[data-ss-tier="${k}"]`),
  );
  const unscoredBox = root.querySelector("[data-ss-unscored]");
  pick.hidden = false;
  if (!store.students().length) {
    for (const s of slots) if (s) s.hidden = true;
    if (unscoredBox) unscoredBox.hidden = true;
    pick.innerHTML = `<p class="ss-act-noclass">${esc(t("ss.act.tier.none"))} <a href="${BASE}class/">${esc(t("ss.act.tier.addClass"))}</a> · <a href="${location.pathname}?demo=1">${esc(t("ss.act.tier.demo"))}</a></p>`;
    return;
  }
  pick.innerHTML = `<div data-act-picker></div><p class="muted">${esc(t("ss.act.tier.domain", { domain }))}</p>`;
  const section = sectionPicker(pick.querySelector("[data-act-picker]"), () => {
    renderTiers(a);
    root.querySelector("#ss-section")?.focus();
  });
  const groups = tierGroups(store.students(section), domain, today());
  for (const k of ["high", "moderate", "light", "unscored"]) {
    const slot = root.querySelector(`[data-ss-tier="${k}"]`);
    if (!slot) continue;
    const list = groups[k];
    if (k === "unscored") {
      if (unscoredBox) unscoredBox.hidden = !list.length;
      slot.hidden = false;
      slot.innerHTML = list.length
        ? `<p class="muted">${esc(t("ss.act.tier.unscoredHelp"))} <a href="${BASE}class/">${esc(t("ss.act.tier.addLevels"))}</a></p>${studentList(list, domain)}`
        : "";
    } else {
      slot.hidden = false;
      slot.innerHTML = `<h4>${esc(t("ss.act.tier.inClass", { n: list.length, section }))}</h4>${list.length ? studentList(list, domain) : `<p class="muted">${esc(t("ss.act.tier.empty"))}</p>`}`;
    }
  }
  for (const b of root.querySelectorAll("[data-act-more]"))
    b.addEventListener("click", () => {
      const rest = b.nextElementSibling;
      rest.hidden = false;
      b.remove();
      rest.querySelector("li")?.setAttribute("tabindex", "-1");
      rest.querySelector("li")?.focus();
    });
}

/* ---------- organizers ---------- */

const draftNote = (lang) => (lang === "es" ? tl("ss.act.r.draft", "es") : "");

function printOrganizer(slug, org, lang) {
  printHtml(root, organizerHtml(org, lang, { draftNote: draftNote(lang) }));
  store.log("print", slug);
}

async function organizerDocx(org, lang) {
  const c = org.content[lang] || org.content.en;
  const blocks = orgBlocks(org, lang);
  const dn = draftNote(lang);
  if (dn) blocks.push({ k: "p", cls: "note", text: dn });
  try {
    const mod = await loadExporter();
    const label = lang === "es" ? ["Nombre", "Fecha"] : ["Name", "Date"];
    const blob = await mod.makeDocx({
      title: c.title,
      sections: [
        {
          heading: c.title,
          meta: [`${label[0]}: ____________________    ${label[1]}: __________`],
          blocks,
        },
      ],
    });
    const name = `${org.id}${lang === "es" ? "-es" : ""}.docx`;
    download(name, blob);
    toast(t("ss.act.gen.downloaded", { file: name }));
  } catch (err) {
    console.error(err);
    toast(t("ss.act.gen.exportFail"));
  }
}

function wireOrganizers(slug) {
  const orgs = meta.organizers || [];
  const find = (id) => orgs.find((o) => o.id === id);
  root.addEventListener("click", (e) => {
    const b = e.target.closest(
      "[data-ss-org-print],[data-ss-org-copy],[data-ss-org-docx],[data-ss-print-org]",
    );
    if (!b) return;
    if (b.hasAttribute("data-ss-print-org")) {
      if (orgs[0]) printOrganizer(slug, orgs[0], contentLang());
      return;
    }
    const id =
      b.getAttribute("data-ss-org-print") ||
      b.getAttribute("data-ss-org-copy") ||
      b.getAttribute("data-ss-org-docx");
    const org = find(id);
    if (!org) return;
    if (b.hasAttribute("data-ss-org-print"))
      printOrganizer(slug, org, b.getAttribute("data-lang") === "es" ? "es" : "en");
    else if (b.hasAttribute("data-ss-org-copy")) copyText(organizerText(org, contentLang()));
    else organizerDocx(org, contentLang());
  });
  const top = root.querySelector("[data-ss-print-org]");
  if (top && !orgs.length) top.disabled = true;
}

/* ---------- similar strategies ---------- */

function renderSimilar(index, row) {
  const box = root.querySelector("[data-ss-similar]");
  if (!box) return;
  const list = similar(index, row);
  if (!list.length) return;
  box.innerHTML = `<ul class="ss-links ss-act-similar">${list
    .map(
      (b) =>
        `<li><a href="${BASE}${esc(b.slug)}/">${esc(L(b.title))}</a> <a class="ss-act-compare" href="${BASE}compare/?ids=${esc(row.slug)},${esc(b.slug)}" aria-label="${esc(t("ss.act.compareWith", { title: L(b.title) }))}">${esc(t("ss.act.compareShort"))}</a></li>`,
    )
    .join("")}</ul>`;
}

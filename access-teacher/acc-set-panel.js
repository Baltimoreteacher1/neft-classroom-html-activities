// Teacher Hub, Plan & assign: share a set and collect completion codes. Choose up to 12 real lab activities, label the set,
// copy the student link, print an English and Spanish instructions card. Students need no account. When they finish they
// get a short code; paste the codes into Class data (Import class data) to see results. The set is remembered on this
// device only, so the importer can name it. Nothing is sent anywhere. See docs/language-page/assignment-loop.md.
import { h } from "/access-practice-lab/src/acc/engine/dom.js";
import { MAX_ACTIVITIES } from "../shared/assign-receipt/code.js";
import { instructionsCard } from "../shared/assign-receipt/card.js";
import { buildSetLink, cleanLabel, MAX_LABEL, registryFromIndex, SET_BANDS } from "../shared/assign-receipt/set.js";
import { saveSet } from "../shared/assign-receipt/set-store.js";

const BASE = "/access-practice-lab";
const SHOWN = 30;
const DOMAINS = ["Listening", "Reading", "Speaking", "Writing"];

export async function mountSetPanel(root, doc = document) {
  let registry;
  try {
    registry = registryFromIndex(await (await fetch(`${BASE}/content/index.json`)).json());
  } catch {
    root.replaceChildren(h(doc, "p", { class: "acc-state is-error", role: "alert", text: "The activity list could not be loaded." }));
    return;
  }
  const all = [...registry.values()];
  const st = { band: SET_BANDS[0], domain: "", q: "", ids: [], label: "", note: "" };
  const focusId = { value: "" };

  const field = (id, label, control) => h(doc, "div", { class: "acc-field" }, h(doc, "label", { for: id }, h(doc, "span", { text: label })), control);
  const select = (id, label, options, key) => {
    const el = h(doc, "select", { id, class: "acc-select" }, ...options.map(([v, t]) => h(doc, "option", { value: v, text: t })));
    el.value = st[key];
    el.addEventListener("change", () => ((st[key] = el.value), draw()));
    return field(id, label, el);
  };
  const act = (text, label, fn, extra = {}) => h(doc, "button", { type: "button", class: "acc-btn", "aria-label": label, text, onclick: fn, ...extra });

  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= st.ids.length) return;
    [st.ids[i], st.ids[j]] = [st.ids[j], st.ids[i]];
    focusId.value = `ss-sel-${d < 0 ? "up" : "down"}-${st.ids[j]}`;
    draw();
  };

  function draw() {
    const q = st.q.trim().toLowerCase();
    const matches = all.filter((r) => r.band === st.band && (!st.domain || r.domain === st.domain) && !st.ids.includes(r.id) && (!q || `${r.title} ${r.skill}`.toLowerCase().includes(q)));
    const label = cleanLabel(st.label);
    const built = st.ids.length && label.ok ? buildSetLink(location.origin, BASE, { ids: st.ids, label: label.label }, registry) : null;
    const search = h(doc, "input", { type: "search", id: "ss-q", class: "acc-input", value: st.q, autocomplete: "off" });
    search.addEventListener("input", () => {
      st.q = search.value;
      focusId.value = "ss-q";
      draw();
    });
    const labelIn = h(doc, "input", { type: "text", id: "ss-label", class: "acc-input", maxlength: String(MAX_LABEL + 10), value: st.label, placeholder: "Week 3 listening" });
    labelIn.addEventListener("input", () => {
      st.label = labelIn.value;
      focusId.value = "ss-label";
      draw();
    });
    const status = h(doc, "p", { class: "acc-hint", role: "status", id: "ssStatus", text: st.note });
    const copy = act("Copy student link", "Copy the student link", async () => {
      try {
        await navigator.clipboard.writeText(built.link);
        st.note = saveSet({ ids: st.ids, label: label.label }, localStorage, registry) ? "Link copied. This set is remembered on this device so Class data can name it." : "Link copied.";
      } catch {
        st.note = built.link;
      }
      status.textContent = st.note;
    }, { id: "ssCopy", class: "acc-btn primary", disabled: !built?.ok });
    const print = act("Print instructions card (English and Spanish)", "Print the instructions card", async () => {
      saveSet({ ids: st.ids, label: label.label }, localStorage, registry);
      const { openPrint } = await import(`${BASE}/src/studio/print/open-print.js`);
      await openPrint(instructionsCard({ link: built.link, label: label.label, count: st.ids.length }), { lang: "en", onFallback: (m) => (status.textContent = m) });
    }, { id: "ssPrint", disabled: !built?.ok });
    root.replaceChildren(
      h(doc, "div", { class: "acc-state is-info", role: "note" }, h(doc, "p", { text: "Students open the link on their own device. No account, no name and nothing stored on a server. At the end each student gets a short code. Paste the codes into Class data to see results. The code is a typo-checked receipt, not tamper-proof." })),
      h(doc, "div", { class: "acc-filters" },
        select("ss-band", "Grade band", SET_BANDS.map((b) => [b, `Grades ${b.replace("-", "–")}`]), "band"),
        select("ss-domain", "Skill", [["", "All four skills"], ...DOMAINS.map((d) => [d, d])], "domain"),
        field("ss-q", "Search activities", search)),
      h(doc, "h3", { text: `Choose activities (${matches.length} match)` }),
      h(doc, "ul", { class: "acc-assign-list", id: "ssMatches" }, ...matches.slice(0, SHOWN).map((r) => h(doc, "li", {},
        h(doc, "span", { class: "acc-q-meta", text: `${r.domain} · ${r.skill || r.title}` }), " ",
        h(doc, "strong", { lang: "en", "data-i18n-skip": "", text: r.title }), " ",
        act("Add", `Add ${r.title}`, () => {
          if (st.ids.length >= MAX_ACTIVITIES) { st.note = `A set holds up to ${MAX_ACTIVITIES} activities.`; return draw(); }
          st.ids.push(r.id);
          st.note = "";
          draw();
        }, { "data-act": "add-set-activity" })))),
      matches.length > SHOWN ? h(doc, "p", { class: "acc-hint", text: `Showing the first ${SHOWN}. Search to narrow the list.` }) : null,
      h(doc, "h3", { text: `Your set (${st.ids.length} of ${MAX_ACTIVITIES})` }),
      st.ids.length
        ? h(doc, "ol", { class: "acc-assign-list", id: "ssSelected" }, ...st.ids.map((id, i) => h(doc, "li", {},
            h(doc, "strong", { lang: "en", "data-i18n-skip": "", text: registry.get(id).title }), " ",
            act("Up", `Move ${registry.get(id).title} up`, () => move(i, -1), { id: `ss-sel-up-${id}`, disabled: i === 0 }),
            act("Down", `Move ${registry.get(id).title} down`, () => move(i, 1), { id: `ss-sel-down-${id}`, disabled: i === st.ids.length - 1 }),
            act("Remove", `Remove ${registry.get(id).title}`, () => { st.ids.splice(i, 1); focusId.value = "ss-q"; draw(); }))))
        : h(doc, "p", { class: "acc-hint", id: "ssEmpty", text: "Add at least one activity." }),
      h(doc, "div", { class: "acc-filters" }, field("ss-label", `Label (optional, up to ${MAX_LABEL} characters)`, labelIn)),
      h(doc, "p", { class: "acc-hint", text: "Students see the label. Do not put student names in it." }),
      label.ok ? null : h(doc, "p", { class: "acc-state is-error", role: "alert", text: label.message }),
      built && !built.ok ? h(doc, "p", { class: "acc-state is-error", role: "alert", text: built.message }) : null,
      built?.ok ? h(doc, "div", { class: "acc-field" }, h(doc, "label", { for: "ssLink" }, h(doc, "span", { text: "Student link" })), h(doc, "input", { id: "ssLink", class: "acc-input", readonly: true, value: built.link, "data-i18n-skip": "" })) : null,
      h(doc, "div", { class: "acc-actions no-print" }, copy, print,
        built?.ok ? h(doc, "a", { class: "acc-btn", href: built.link, target: "_blank", rel: "noopener", text: "Preview as a student" }) : null),
      status,
      h(doc, "p", { class: "acc-hint", text: "Spanish on the card is a machine-drafted translation that has not been reviewed." }));
    if (focusId.value) { doc.getElementById(focusId.value)?.focus(); focusId.value = ""; }
  }
  draw();
}

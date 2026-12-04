// Supporting your student with AI (/access-guide/families/ai-help/).
// Builds a safe, subject-neutral tutoring prompt on the device, copies it, and opens the family's AI tool.
// No network calls from this script: the family pastes the prompt into Gemini (or another tool) themselves.
import { $, $$, readJson, store, toast, tr } from "./lib.js";

const GRADE_KEY = "family-resources-grade";
const LANGS = ["en", "es"];

const pick = (items, value) => items.find((i) => i.value === value) || items[0];
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

/**
 * The prompt a family copies. `sel` holds the chosen values: grade, subject, need, reply, topic.
 * A Spanish reply gets the Spanish template; English and "both" use the English template with one reply line.
 */
export function buildPrompt(data, sel) {
  const lang = sel.reply === "es" ? "es" : "en";
  const reply = pick(data.replies, sel.reply);
  const topic = (sel.topic || "").replace(/\s+/g, " ").trim();
  return fill(data.template[lang], {
    student: pick(data.grades, sel.grade).phrase[lang],
    subject: pick(data.subjects, sel.subject).phrase[lang],
    topic: topic ? fill(data.topicLine[lang], { topic }) : "",
    need: pick(data.needs, sel.need).phrase[lang],
    reply: reply.line[lang] || reply.line.en || reply.line.es,
  }).replace(/\n{3,}/g, "\n\n");
}

/** The agreement text for the chosen items, in one language or both. */
export function buildAgreement(data, checked, view) {
  const langs = view === "bilingual" ? LANGS : [view === "es" ? "es" : "en"];
  const items = checked.map((i) => data.agreement.items[i]).filter(Boolean);
  return langs
    .map((l) =>
      [
        data.agreement.heading[l],
        ...items.map((i) => `- ${i[l]}`),
        `- ${data.agreement.closing[l]}`,
      ].join("\n"),
    )
    .join("\n\n");
}

async function copyString(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.className = "visually-hidden";
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

function init() {
  const root = $(".ai-root");
  const data = readJson("ai-data");
  const out = $("[data-ai-output]", root || document);
  if (!root || !data || !out) return;
  const field = (name) => $(`[data-ai-field="${name}"]`, root);
  const view = () => root.dataset.frView || "en";
  let replyTouched = false;

  const selection = () => ({
    grade: field("grade").value,
    subject: field("subject").value,
    need: field("need").value,
    reply: field("reply").value,
    topic: field("topic").value,
  });
  const render = () => {
    out.textContent = buildPrompt(data, selection());
  };

  // Option text follows the reading language: English, Spanish, or both.
  const labelOptions = () => {
    const v = view();
    for (const o of $$("option[data-en]", root)) {
      o.textContent =
        v === "es"
          ? o.dataset.es
          : v === "bilingual"
            ? `${o.dataset.en} / ${o.dataset.es}`
            : o.dataset.en;
    }
    const topic = field("topic");
    topic.placeholder = v === "es" ? topic.dataset.es : topic.dataset.en;
  };

  // The saved grade (set on the Family Resources hub) starts the grade picker; the reading language starts the reply language.
  const saved = store.get(GRADE_KEY, null);
  if (saved && data.grades.some((g) => g.value === saved)) field("grade").value = saved;
  const syncReply = () => {
    if (replyTouched) return;
    field("reply").value = view() === "es" ? "es" : view() === "bilingual" ? "both" : "en";
  };
  syncReply();
  labelOptions();
  render();

  new MutationObserver(() => {
    labelOptions();
    syncReply();
    render();
  }).observe(root, { attributes: true, attributeFilter: ["data-fr-view"] });

  root.addEventListener("input", (e) => {
    if (e.target.closest("[data-ai-field]")) render();
  });
  root.addEventListener("change", (e) => {
    if (e.target.closest('[data-ai-field="reply"]')) replyTouched = true;
    if (e.target.closest("[data-ai-field]")) render();
  });

  root.addEventListener("click", async (e) => {
    // The "open" links copy first and then follow their href (a new tab), so the prompt is ready to paste.
    if (e.target.closest("[data-ai-open]")) {
      await copyString(out.textContent);
      toast(tr("ai.copied", "Prompt copied. Paste it into your AI tool."));
      return;
    }
    if (e.target.closest("[data-ai-copy]")) {
      await copyString(out.textContent);
      toast(tr("ai.copied", "Prompt copied. Paste it into your AI tool."));
      return;
    }
    const checked = () => $$("[data-ai-agree]:checked", root).map((c) => Number(c.dataset.aiAgree));
    if (e.target.closest("[data-ai-agree-copy]")) {
      if (!checked().length) return toast(tr("ai.agreementPick", "Check at least one item first."));
      await copyString(buildAgreement(data, checked(), view()));
      toast(tr("ai.agreementCopied", "Agreement copied."));
      return;
    }
    if (e.target.closest("[data-ai-agree-print]")) {
      if (!checked().length) return toast(tr("ai.agreementPick", "Check at least one item first."));
      const langs = view() === "bilingual" ? LANGS : [view() === "es" ? "es" : "en"];
      $("[data-ai-print-title]", root).textContent = langs
        .map((l) => data.agreement.heading[l])
        .join(" · ");
      const list = $("[data-ai-print-list]", root);
      list.replaceChildren(
        ...checked().map((i) => {
          const li = document.createElement("li");
          li.textContent = langs.map((l) => data.agreement.items[i][l]).join(" · ");
          return li;
        }),
      );
      $("[data-ai-print-close]", root).textContent = langs
        .map((l) => data.agreement.closing[l])
        .join(" · ");
      document.body.classList.add("ai-printing");
      window.addEventListener("afterprint", () => document.body.classList.remove("ai-printing"), {
        once: true,
      });
      window.print();
    }
  });
}

if (typeof document !== "undefined") init();

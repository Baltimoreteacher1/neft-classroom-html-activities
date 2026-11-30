// Writing Lab talk-and-plan steps: Answer the Other Side (counterargument, argue units) and Say It, Then Write It
// (oral rehearsal, every unit), plus the counterargument paragraph in the essay plan. Copy: shared/bcpss/writing-talk.js.
import {
  COUNTER_DIRECTIONS,
  COUNTER_FRAMES,
  COUNTER_JOIN_LABEL,
  COUNTER_PARTS,
  ORAL_DIRECTIONS,
  ORAL_FRAMES,
  ORAL_SAID_LABEL,
  ORAL_WRITE_LABEL,
} from "../../shared/bcpss/writing-talk.js";
import { counterCoach, oralCoach, revisedFrom } from "./wl-coach.js";
import {
  announce,
  byLevel,
  feedback,
  get,
  h,
  isStarter,
  lessonTag,
  markDone,
  modelReveal,
  save,
  speakBtn,
  textBox,
  wl,
  wordBank,
  wordCount,
} from "./wl-core.js";
import { voiceControls } from "./wl-voice.js";

const vocabWords = () => (wl.studio?.vocab || []).map((v) => v.term);

// ---------- Answer the other side (counterargument) ----------
export function stepCounter(root) {
  const c = wl.w.counter;
  const fb = feedback();
  const refresh = () => {
    const r = counterCoach(get("counter"), {
      level: wl.level,
      evidence: c.evidence,
      vocab: vocabWords(),
    });
    fb.set(r.msg, r.tone);
  };
  const box = (k, label, hint, rows = 2) =>
    textBox({ section: "counter", field: k, label, hint, rows, onInput: refresh });
  const [claimP, oppP, rebP] = COUNTER_PARTS;
  const ts = String(get("spo").ts || "").trim();
  const claim = box("claim", claimP.label, claimP.hint);
  const useTs =
    ts && !String(get("counter").claim || "").trim()
      ? h(
          "button",
          {
            type: "button",
            class: "st-btn st-btn--ghost st-btn--sm",
            onclick: (e) => {
              const area = claim.querySelector("textarea");
              area.value = ts;
              area.dispatchEvent(new Event("input", { bubbles: true }));
              e.currentTarget.remove();
              area.focus();
            },
          },
          "Start from my topic sentence",
        )
      : null;
  const opp = box("opp", oppP.label, oppP.hint);
  // Starter: the strongest opposing view is offered as something to hear and talk about; the student still writes it.
  const oppHelp = isStarter()
    ? h(
        "div",
        { class: "wl-counter__idea" },
        h("p", null, h("b", null, "Someone might say: "), c.opposing),
        speakBtn(c.opposing, "Hear it"),
      )
    : h(
        "details",
        { class: "wl-starters" },
        h("summary", null, "Stuck? Hear one view on the other side"),
        h("p", null, c.opposing),
        speakBtn(c.opposing, "Hear it"),
      );
  const reb = box("reb", rebP.label, rebP.hint);
  const join = box(
    "join",
    COUNTER_JOIN_LABEL,
    "Use a frame. Fill the [blanks] with your own words.",
    3,
  );
  root.append(
    h("p", { class: "wl-rule" }, COUNTER_DIRECTIONS),
    h(
      "div",
      { class: "wl-prompt" },
      h("span", { class: "wl-prompt__k" }, "Your task"),
      h("p", null, byLevel(wl.w.prompt)),
    ),
    h(
      "section",
      { class: "wl-item wl-counter" },
      h(
        "div",
        { class: "wl-item__top" },
        h("h3", { class: "wl-sub" }, "1. My claim"),
        lessonTag(c.lesson),
      ),
      claim,
      useTs,
    ),
    h(
      "section",
      { class: "wl-item wl-counter" },
      h("h3", { class: "wl-sub" }, "2. The other side"),
      oppHelp,
      opp,
    ),
    h(
      "section",
      { class: "wl-item wl-counter" },
      h("h3", { class: "wl-sub" }, "3. My answer back"),
      h(
        "div",
        { class: "wl-counter__ev" },
        h("span", { class: "wl-bank__label" }, "Evidence notes"),
        h("ul", null, ...c.evidence.map((e) => h("li", null, e))),
      ),
      reb,
    ),
    h(
      "section",
      { class: "wl-item wl-counter" },
      h("h3", { class: "wl-sub" }, "4. Put it together"),
      wordBank(byLevel(COUNTER_FRAMES), "Frames"),
      join,
      modelReveal(
        byLevel(c.model),
        () =>
          counterCoach(get("counter"), {
            level: wl.level,
            evidence: c.evidence,
            vocab: vocabWords(),
          }).step === "done" || wordCount(get("counter").join) >= 12,
        {
          note: "Finish your plan and join it first.",
        },
      ),
    ),
    fb,
  );
  refresh();
  markDone("counter");
}

// ---------- Say it, then write it (oral rehearsal) ----------
export function stepOral(root) {
  const fb = feedback();
  const refresh = () => {
    const r = oralCoach(get("oral"));
    fb.set(r.msg, r.tone);
    addBtn.disabled = r.step !== "done";
  };
  const plan = String(get("spo").ts || "").trim() || byLevel(wl.w.spo.topic);
  const told = h("input", {
    type: "checkbox",
    id: "wl-oral-told",
    checked: get("oral").told ? true : null,
  });
  told.addEventListener("change", () => save("oral", { told: told.checked }));
  const said = textBox({
    section: "oral",
    field: "said",
    label: ORAL_SAID_LABEL,
    hint: "Type it, or use the microphone. You can fix the words any time.",
    rows: 2,
    onInput: () => refresh(),
  });
  const write = textBox({
    section: "oral",
    field: "text",
    label: ORAL_WRITE_LABEL,
    rows: 3,
    onInput: () => refresh(),
  });
  const writeBox = write.querySelector("textarea");
  const start = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--sm wl-oral-start",
      onclick: () => {
        const s = String(get("oral").said || "").trim();
        if (!s) return fb.set("Say or type your sentence in the first box first.", "hint");
        if (writeBox.value.trim())
          return fb.set("Your writing box already has words. Keep improving them.", "hint");
        writeBox.value = s;
        writeBox.dispatchEvent(new Event("input", { bubbles: true }));
        writeBox.focus();
        announce("Your sentence is in the writing box. Now make it better.");
      },
    },
    "Start my writing from what I said",
  );
  const addBtn = h(
    "button",
    { type: "button", class: "st-btn st-btn--primary st-btn--sm wl-oral-add" },
    "Add it to my draft",
  );
  addBtn.addEventListener("click", () => {
    const o = get("oral");
    if (!revisedFrom(o.said, o.text)) return refresh();
    const t = String(o.text).trim();
    const draft = String(get("draft").text || "");
    if (draft.includes(t)) return fb.set("That sentence is already in your draft.", "ok");
    save("draft", { text: draft.trim() ? `${t}\n${draft}` : t });
    save("oral", { added: true });
    fb.set("Added to the start of your draft. Keep writing there.", "ok");
    announce("Added to your draft.");
  });
  root.append(
    h("p", { class: "wl-rule" }, ORAL_DIRECTIONS),
    h(
      "div",
      { class: "wl-prompt" },
      h("span", { class: "wl-prompt__k" }, "Say this part first"),
      h("p", null, plan),
      speakBtn(plan, "Hear it"),
    ),
    wordBank(byLevel(ORAL_FRAMES), "Talk frames"),
    h(
      "p",
      { class: "wl-oral__told" },
      told,
      h("label", { for: "wl-oral-told" }, "I said it out loud to a partner (or to myself)."),
    ),
    said,
    voiceControls({
      key: `${wl.unitId}:oral`,
      box: said.querySelector("textarea"),
      onText: () => refresh(),
    }),
    h("div", { class: "wl-publish" }, start),
    write,
    fb,
    h("div", { class: "wl-publish" }, addBtn),
  );
  refresh();
  markDone("oral");
}

// ---------- Essay plan: counterargument paragraph (argue units with an essay plan) ----------
export function mpoCounter(root) {
  const c = get("counter");
  const mine = [c.opp, c.reb].map((x) => String(x || "").trim()).filter(Boolean);
  root.append(
    textBox({
      section: "mpo",
      field: "ctr",
      label: "Counterargument paragraph: the other side + my answer back (key words)",
      hint: mine.length
        ? `From my plan: ${mine.join(" → ")}`
        : "Plan it on the Answer the Other Side step, or write key words here.",
      rows: 3,
    }),
  );
}

// Writing Lab K-2 step: Draw and Tell. Choose a picture, place word stickers (the unit's own words and icons) on a
// 3 x 3 board, then tell about the picture in 1-3 sentences (typed, or said with the microphone).
// Why stickers and not a drawing canvas: every action here is a button or a radio, so it works with Tab, Enter, Space
// and arrow keys and a screen reader hears each placement; free drawing has no keyboard equivalent. Drawing stays
// available on paper (the printed packet has a drawing box).
import {
  decodeStickers,
  encodeStickers,
  PIC_DIRECTIONS,
  PIC_FRAMES,
  PIC_MAX_STICKERS,
  PIC_PAPER_NOTE,
  PIC_SCENES,
  PIC_SPOTS,
  PIC_TELL_LABEL,
} from "../../shared/bcpss/writing-talk.js";
import {
  announce,
  feedback,
  get,
  h,
  markDone,
  save,
  sentenceCount,
  textBox,
  wl,
  wordBank,
} from "./wl-core.js";
import { voiceControls } from "./wl-voice.js";

/** Sticker choices: the unit's vocabulary (icon + word); falls back to the unit's own extra words. */
function stickerBank() {
  const vocab = (wl.studio?.vocab || []).map((v) => ({ w: v.term, icon: v.icon || "" }));
  const extra = (wl.w.extra_words || []).map((x) => ({
    w: typeof x === "string" ? x : x.text,
    icon: "",
  }));
  const seen = new Set();
  return [...vocab, ...extra].filter((x) => x.w && !seen.has(x.w) && seen.add(x.w)).slice(0, 9);
}

export function stepPicture(root) {
  const fb = feedback();
  const bank = stickerBank();
  const iconOf = (w) => bank.find((b) => b.w === w)?.icon || "";
  let placed = decodeStickers(get("pic").st);
  let held = "";
  const persist = () => save("pic", { st: encodeStickers(placed) });

  // Scene: a radio group (arrow keys move between scenes natively).
  const sceneId = PIC_SCENES.some((s) => s.id === get("pic").scene) ? get("pic").scene : "blank";
  const img = h("img", { class: "wl-pic__bg", alt: "", hidden: true });
  const setScene = (id) => {
    const s = PIC_SCENES.find((x) => x.id === id) || PIC_SCENES.at(-1);
    img.hidden = !s.src;
    if (s.src) img.src = s.src;
    img.alt = s.alt;
    board.setAttribute("aria-label", `My picture: ${s.label}`);
  };
  const scenes = h(
    "fieldset",
    { class: "wl-pic__scenes" },
    h("legend", null, "1. Choose a picture"),
    ...PIC_SCENES.map((s) => {
      const id = `wl-scene-${s.id}`;
      const r = h("input", {
        type: "radio",
        name: "wl-scene",
        id,
        value: s.id,
        checked: s.id === sceneId ? true : null,
      });
      r.addEventListener("change", () => {
        save("pic", { scene: s.id });
        setScene(s.id);
        announce(`${s.label} picture chosen.`);
      });
      return h("label", { for: id, class: "wl-pic__scene" }, r, h("span", null, s.label));
    }),
  );

  // Board: nine spot buttons over the picture. Arrow keys move between spots.
  const board = h("div", { class: "wl-pic__board", role: "group" });
  const grid = h("div", { class: "wl-pic__grid" });
  const spotBtns = PIC_SPOTS.map((name, i) => {
    const b = h("button", { type: "button", class: "wl-pic__spot", "data-spot": String(i) });
    b.addEventListener("click", () => place(i));
    b.addEventListener("keydown", (e) => {
      const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
      if (move === undefined) return;
      const j = i + move;
      if (j < 0 || j > 8 || (Math.abs(move) === 1 && Math.floor(j / 3) !== Math.floor(i / 3)))
        return;
      e.preventDefault();
      spotBtns[j].focus();
    });
    grid.append(b);
    return b;
  });
  board.append(img, grid);

  const tray = h("div", { class: "wl-pic__tray", role: "group", "aria-label": "Word stickers" });
  const trayBtns = bank.map((s) => {
    const b = h(
      "button",
      { type: "button", class: "st-chip wl-pic__sticker", "aria-pressed": "false" },
      s.icon ? h("span", { "aria-hidden": "true" }, `${s.icon} `) : null,
      s.w,
    );
    b.addEventListener("click", () => {
      held = held === s.w ? "" : s.w;
      for (const x of trayBtns) x.setAttribute("aria-pressed", String(x === b && held === s.w));
      fb.set(
        held ? `"${s.w}" picked. Now choose a spot on the picture.` : "Sticker put back.",
        "hint",
      );
    });
    tray.append(b);
    return b;
  });
  const list = h("ul", { class: "wl-pic__placed", "aria-label": "Stickers on my picture" });

  function draw() {
    spotBtns.forEach((b, i) => {
      const here = placed.filter((p) => p.s === i);
      b.replaceChildren(
        ...here.map((p) => h("span", { class: "wl-pic__label" }, `${iconOf(p.w)} ${p.w}`.trim())),
      );
      b.setAttribute(
        "aria-label",
        `${PIC_SPOTS[i]}: ${here.length ? here.map((p) => p.w).join(", ") : "empty"}`,
      );
    });
    list.replaceChildren(
      ...placed.map((p, k) =>
        h(
          "li",
          null,
          h("span", null, `${p.w} — ${PIC_SPOTS[p.s]}`),
          h(
            "button",
            {
              type: "button",
              class: "st-btn st-btn--ghost st-btn--sm",
              "aria-label": `Remove ${p.w}`,
              onclick: () => {
                placed.splice(k, 1);
                persist();
                draw();
                announce(`${p.w} removed.`);
                (list.querySelector("button") || tray.querySelector("button"))?.focus();
              },
            },
            "Remove",
          ),
        ),
      ),
    );
  }
  function place(i) {
    if (!held) return fb.set("First pick a word sticker, then choose a spot.", "hint");
    const existing = placed.find((p) => p.w === held);
    if (existing) existing.s = i;
    else if (placed.length >= PIC_MAX_STICKERS)
      return fb.set(
        `Your picture has ${PIC_MAX_STICKERS} stickers. Remove one to add another.`,
        "hint",
      );
    else placed.push({ w: held, s: i });
    const msg = `${held} placed at ${PIC_SPOTS[i]}.`;
    held = "";
    for (const x of trayBtns) x.setAttribute("aria-pressed", "false");
    persist();
    draw();
    fb.set(msg, "ok");
  }

  const tell = textBox({
    section: "pic",
    field: "tell",
    label: PIC_TELL_LABEL,
    hint: "Use your sticker words. Say it first, then type it.",
    rows: 3,
    onInput: (v) => {
      const n = sentenceCount(v);
      if (n > 3) fb.set("That is more than 3 sentences. Keep your best 3.", "hint");
      else if (n >= 1) fb.set("Good. Read it aloud and check it tells about your picture.", "ok");
    },
  });
  const paper = h("input", {
    type: "checkbox",
    id: "wl-pic-paper",
    checked: get("pic").paper ? true : null,
  });
  paper.addEventListener("change", () => save("pic", { paper: paper.checked }));
  root.append(
    h("p", { class: "wl-rule" }, PIC_DIRECTIONS),
    scenes,
    h("h3", { class: "wl-sub", id: "wlPicStickers" }, "2. Put word stickers on your picture"),
    bank.length
      ? tray
      : h("p", { class: "wl-field__hint" }, "Write labels for your picture in the box below."),
    board,
    list,
    h("p", { class: "wl-oral__told" }, paper, h("label", { for: "wl-pic-paper" }, PIC_PAPER_NOTE)),
    h("h3", { class: "wl-sub" }, "3. Tell about your picture"),
    wordBank([...PIC_FRAMES, ...placed.map((p) => p.w)], "Frames and my words"),
    tell,
    voiceControls({ key: `${wl.unitId}:pic`, box: tell.querySelector("textarea") }),
    fb,
  );
  setScene(sceneId);
  draw();
  markDone("pic");
}

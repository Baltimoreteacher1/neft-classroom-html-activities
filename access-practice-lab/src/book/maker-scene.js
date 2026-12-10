// The Book Maker's scene director (used by src/book/maker.js): the student owns the picture on every page.
//   - Picture tab: place, characters (up to 2), a thing and a mood (fireflies, snow, rain, dust)
//   - Talk tab: what the character says, thinks or shouts (a bubble on the page) and how each character feels
//   - On the stage: drag any character or thing to move it; tap it to pick it, then make it bigger or smaller, flip
//     it, nudge it with arrow buttons, or take it off the page. Every control is a button, so keyboard and screen
//     reader users can do everything the drag does.
// Positions live in the page record (p.pos[slot]); maker-layout.js draws them, so the reader and editor see the same.
import { MOODS, FEELINGS, SAY_KINDS, isSideLayout, pictureItems } from "./maker-layout.js";
import { PICKER } from "./maker-ideas.js";
import { artInfo, artSrc, esc, exprFace } from "./render.js";

const MOOD_NAMES = {
  "": ["Clear", "Despejado"],
  fireflies: ["Twinkles", "Destellos"],
  snow: ["Snow", "Nieve"],
  rain: ["Rain", "Lluvia"],
  dust: ["Windy", "Viento"],
};
const FEEL_NAMES = {
  happy: ["happy", "feliz"],
  surprised: ["surprised", "sorprendido"],
  worried: ["worried", "preocupado"],
  sad: ["sad", "triste"],
  angry: ["angry", "enojado"],
  thinking: ["thinking", "pensativo"],
};
const SAY_NAMES = {
  speech: ["says", "dice"],
  thought: ["thinks", "piensa"],
  shout: ["shouts", "grita"],
};

const tile = (key, on, kind, L) => {
  const info = artInfo(key);
  return `<button type="button" class="mk-tile is-${kind}" data-mk-art="${kind}" data-key="${esc(key)}" aria-pressed="${on}"><img src="${artSrc(key)}" alt="" loading="lazy" draggable="false" /><span>${esc(info ? L(info) : key)}</span></button>`;
};

export const itemName = (it, L, nameOf) => {
  const own = nameOf?.(it.key);
  if (own) return own;
  const info = artInfo(it.key);
  return info ? L(info) : it.key;
};

/** The Picture tab: place / who / thing / mood. */
export function pictureTabHTML(p, I, L) {
  const pane = (id, inner, hidden) =>
    `<div class="mk-tiles is-${id}" data-mk-pane="${id}"${hidden ? " hidden" : ""}>${inner}</div>`;
  return `<div class="mk-tabs is-sub" role="group" aria-label="${esc(I.S("Picture parts", "Partes de la imagen"))}">
      ${[
        ["bg", I.S("Place", "Lugar")],
        ["who", I.S("Who", "Quién")],
        ["thing", I.S("Thing", "Cosa")],
        ["mood", I.S("Mood", "Ambiente")],
      ]
        .map(
          ([id, label], n) =>
            `<button type="button" class="mk-tab" data-mk-sub="${id}" aria-pressed="${n === 0}">${esc(label)}</button>`,
        )
        .join("")}
    </div>
    ${pane("bg", PICKER.bg.map((k) => tile(k, p.bg === k, "bg", L)).join(""))}
    ${pane("who", `<p class="mk-hint">${esc(I.S("Pick up to 2. Tap again to take one off.", "Elige hasta 2. Toca otra vez para quitarlo."))}</p>${PICKER.who.map((k) => tile(k, p.who.includes(k), "who", L)).join("")}`, true)}
    ${pane("thing", `<button type="button" class="mk-tile is-none" data-mk-art="thing" data-key="" aria-pressed="${!p.thing}"><span>${esc(I.S("Nothing", "Nada"))}</span></button>${PICKER.thing.map((k) => tile(k, p.thing === k, "thing", L)).join("")}`, true)}
    ${pane(
      "mood",
      MOODS.map(
        (m) =>
          `<button type="button" class="mk-tile is-mood is-mood-${m || "clear"}" data-mk-mood="${m}" aria-pressed="${(p.mood || "") === m}"><span class="mk-mood-swatch" aria-hidden="true"></span><span>${esc(I.S(...MOOD_NAMES[m]))}</span></button>`,
      ).join(""),
      true,
    )}`;
}

/** The Talk & feel tab: the bubble and each character's feeling. */
export function talkTabHTML(p, I, L, group, nameOf) {
  const items = pictureItems(p, group, isSideLayout(p, group)).filter((it) => it.slot !== "thing");
  if (!items.length)
    return `<p class="mk-empty-note">${esc(I.S("Add a character in Picture first. Then they can talk and show feelings.", "Primero agrega un personaje en Imagen. Luego puede hablar y mostrar sentimientos."))}</p>`;
  const speaker = itemName(items[0], L, nameOf);
  const kind = SAY_KINDS.includes(p.say?.kind) ? p.say.kind : "speech";
  return `<div class="mk-say-box">
      <p class="mk-label">${esc(I.S(`What does ${speaker} say?`, `¿Qué dice ${speaker}?`))}</p>
      <div class="mk-chips" role="group" aria-label="${esc(I.S("Kind of bubble", "Tipo de globo"))}">${SAY_KINDS.map((k) => `<button type="button" class="mk-chip is-kind" data-mk-saykind="${k}" aria-pressed="${kind === k}">${esc(`${speaker} ${I.S(...SAY_NAMES[k])}`)}</button>`).join("")}</div>
      <label class="sr-only" for="mkSay">${esc(I.S("Words in the bubble", "Palabras del globo"))}</label>
      <input id="mkSay" class="mk-say-input" data-mk-say-text maxlength="90" autocomplete="off" data-nsr-ignore value="${esc(p.say?.text || "")}" placeholder="${esc(I.S("Hello! Let's go!", "¡Hola! ¡Vamos!"))}" />
    </div>
    ${items
      .map(
        (it) =>
          `<div class="mk-feel-row"><p class="mk-label">${esc(I.S(`How does ${itemName(it, L, nameOf)} feel?`, `¿Cómo se siente ${itemName(it, L, nameOf)}?`))}</p><div class="mk-chips">${[
            "",
            ...FEELINGS,
          ]
            .map((f) => {
              const on = (p.feel?.[it.slot] || "") === f;
              return `<button type="button" class="mk-chip is-feel" data-mk-feel="${f}" data-slot="${it.slot}" aria-pressed="${on}">${f ? `<span class="mk-face" aria-hidden="true">${exprFace(f)}</span>` : ""}${esc(f ? I.S(...FEEL_NAMES[f]) : I.S("calm", "tranquilo"))}</button>`;
            })
            .join("")}</div></div>`,
      )
      .join("")}`;
}

/** The "On the page" strip under the stage: one button per part, and the controls for the part that is picked. */
export function itemsBarHTML(p, group, picked, I, L, nameOf) {
  const items = pictureItems(p, group, isSideLayout(p, group));
  if (!items.length)
    return `<p class="mk-hint">${esc(I.S("Your page is empty. Add a place and a character in Picture.", "Tu página está vacía. Agrega un lugar y un personaje en Imagen."))}</p>`;
  const sel = items.find((it) => it.slot === picked);
  const ctl = (act, label, icon) =>
    `<button type="button" class="mk-ctl" data-mk-item="${act}" aria-label="${esc(label)}" title="${esc(label)}">${icon}</button>`;
  return `<div class="mk-items" role="group" aria-label="${esc(I.S("On the page", "En la página"))}"><span class="mk-items-label">${esc(I.S("On the page:", "En la página:"))}</span>${items
    .map(
      (it) =>
        `<button type="button" class="mk-item" data-mk-pick="${it.slot}" aria-pressed="${it.slot === picked}"><img src="${artSrc(it.key)}" alt="" />${esc(itemName(it, L, nameOf))}</button>`,
    )
    .join("")}</div>
    ${
      sel
        ? `<div class="mk-ctls" role="group" aria-label="${esc(I.S(`Move or change ${itemName(sel, L, nameOf)}`, `Mover o cambiar ${itemName(sel, L, nameOf)}`))}">
        ${ctl("left", I.S("Move left", "Mover a la izquierda"), "←")}${ctl("up", I.S("Move up", "Mover arriba"), "↑")}${ctl("down", I.S("Move down", "Mover abajo"), "↓")}${ctl("right", I.S("Move right", "Mover a la derecha"), "→")}
        ${ctl("bigger", I.S("Bigger", "Más grande"), "＋")}${ctl("smaller", I.S("Smaller", "Más pequeño"), "－")}${ctl("flip", I.S("Turn around", "Voltear"), "⇋")}${ctl("reset", I.S("Back to its spot", "A su lugar"), "↺")}${ctl("remove", I.S("Take it off the page", "Quitar de la página"), "✕")}
      </div>`
        : `<p class="mk-hint">${esc(I.S("Drag things on the page to move them, or tap one to change it.", "Arrastra las cosas en la página para moverlas, o toca una para cambiarla."))}</p>`
    }`;
}

/** Applies one item control to the page record. Returns true when the page changed. */
export function applyItemControl(p, group, slot, act) {
  const items = pictureItems(p, group, isSideLayout(p, group));
  const it = items.find((x) => x.slot === slot);
  if (!it) return false;
  p.pos ||= {};
  const cur = { x: it.x, y: it.y, s: p.pos[slot]?.s || 1, f: !!p.pos[slot]?.f };
  const step = 4;
  if (act === "left") cur.x -= step;
  else if (act === "right") cur.x += step;
  else if (act === "up") cur.y -= step;
  else if (act === "down") cur.y += step;
  else if (act === "bigger") cur.s = Math.min(2.2, cur.s * 1.15);
  else if (act === "smaller") cur.s = Math.max(0.4, cur.s / 1.15);
  else if (act === "flip") cur.f = !cur.f;
  else if (act === "reset") {
    delete p.pos[slot];
    return true;
  } else if (act === "remove") {
    removeSlot(p, slot);
    return true;
  } else return false;
  // Size changes keep the part where it is: the layout scales from the default box, so carry x/y as they are now.
  p.pos[slot] = {
    x: Math.round(cur.x * 10) / 10,
    y: Math.round(cur.y * 10) / 10,
    s: Math.round(cur.s * 100) / 100,
    f: cur.f,
  };
  return true;
}

/** Takes a character or the thing off the page; the second character moves into the first one's slot. */
export function removeSlot(p, slot) {
  p.pos ||= {};
  p.feel ||= {};
  if (slot === "thing") {
    p.thing = "";
    delete p.pos.thing;
    return;
  }
  const n = slot === "who0" ? 0 : 1;
  p.who = p.who.filter((_, i) => i !== n);
  if (n === 0) {
    p.pos.who0 = p.pos.who1;
    p.feel.who0 = p.feel.who1;
  }
  delete p.pos.who1;
  delete p.feel.who1;
  if (!p.pos.who0) delete p.pos.who0;
  if (!p.feel.who0) delete p.feel.who0;
}

/**
 * Drag on the stage: characters and things move with the pointer and land where they are dropped. `slots()` returns
 * the slot of each art element in page order; `onDrop(slot, x, y)` stores the new spot; `onTap(slot)` picks it.
 */
export function bindStageDrag(stage, { slots, onDrop, onTap }) {
  let drag = null;
  const down = (e) => {
    const el = e.target.closest(".bk-el.bk-t-art");
    if (!el || !stage.contains(el) || e.button > 0) return;
    const arts = [...stage.querySelectorAll(".bk-cam > .bk-el.bk-t-art")];
    const slot = slots()[arts.indexOf(el)];
    if (!slot) return;
    const page = stage.querySelector(".bk-page").getBoundingClientRect();
    drag = {
      el,
      slot,
      page,
      sx: e.clientX,
      sy: e.clientY,
      x0: Number.parseFloat(el.style.left),
      y0: Number.parseFloat(el.style.top),
      moved: false,
    };
    el.setPointerCapture?.(e.pointerId);
    el.classList.add("is-dragging");
    e.preventDefault();
  };
  const move = (e) => {
    if (!drag) return;
    const dx = ((e.clientX - drag.sx) / drag.page.width) * 100;
    const dy = ((e.clientY - drag.sy) / drag.page.height) * 100;
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true;
    drag.el.style.left = `${drag.x0 + dx}%`;
    drag.el.style.top = `${drag.y0 + dy}%`;
  };
  const up = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    d.el.classList.remove("is-dragging");
    if (d.moved)
      onDrop(d.slot, Number.parseFloat(d.el.style.left), Number.parseFloat(d.el.style.top));
    else onTap(d.slot);
  };
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  return () => {
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", up);
  };
}

/** A random scene for "Surprise me": a place, one or two characters, maybe a thing and a mood. */
export function surpriseScene(p, rnd = Math.random) {
  const any = (list) => list[Math.floor(rnd() * list.length)];
  p.bg = any(PICKER.bg);
  const a = any(PICKER.who);
  let b = any(PICKER.who);
  if (b === a) b = "";
  p.who = rnd() < 0.55 && b ? [a, b] : [a];
  p.thing = rnd() < 0.7 ? any(PICKER.thing) : "";
  p.mood = rnd() < 0.3 ? any(MOODS.filter(Boolean)) : "";
  p.pos = {};
  p.feel = {};
}

/** Pressed state of every picture tile and mood tile after the page changed. */
export function syncPictureTiles(box, p) {
  for (const b of box.querySelectorAll("[data-mk-art]")) {
    const k = b.dataset.key;
    const kind = b.dataset.mkArt;
    if (kind === "bg") b.setAttribute("aria-pressed", String(p.bg === k));
    else if (kind === "who") b.setAttribute("aria-pressed", String(p.who.includes(k)));
    else if (kind === "thing") b.setAttribute("aria-pressed", String((p.thing || "") === k));
  }
  for (const b of box.querySelectorAll("[data-mk-mood]"))
    b.setAttribute("aria-pressed", String((p.mood || "") === b.dataset.mkMood));
}

/**
 * A picture tile was tapped: set the place or the thing, or add/take off a character (at most two; a third replaces
 * the second). Returns the slot that just arrived ("" when nothing new appeared), for the pop-in.
 */
export function applyPick(p, group, kind, key) {
  if (kind === "bg") {
    p.bg = key;
    return "";
  }
  if (kind === "thing") {
    p.thing = key;
    return key ? "thing" : "";
  }
  if (kind !== "who") return "";
  if (p.who.includes(key)) {
    applyItemControl(p, group, p.who.indexOf(key) === 0 ? "who0" : "who1", "remove");
    return "";
  }
  if (p.who.length >= 2) applyItemControl(p, group, "who1", "remove");
  p.who = [...p.who, key];
  return p.who.length === 1 ? "who0" : "who1";
}

// Prove: the three things a student can show a grown-up who is wrong. Each calls done() when the evidence is on screen.
import { button, calm, h, note, s, t, wait } from "./kit.mjs";
import { cups } from "./game-pitcher.mjs";

/* ---- 3⁴ is not 12: keep multiplying by 3 and count the 3s ---- */
const growWords = {
  times: { en: "Multiply by 3", es: "Multiplicar por 3" },
  stop: { en: "Stop. This is 3⁴", es: "Basta. Esto es 3⁴" },
  few: { en: "You have used {n} of the 3s. What does the exponent say?", es: "Han usado {n} de los 3. ¿Qué dice el exponente?" },
  many: { en: "That is too many 3s. What does the exponent say?", es: "Son demasiados 3. ¿Qué dice el exponente?" },
  back: { en: "Take one 3 away", es: "Quitar un 3" },
  theirs: { en: "Grown-up: 3 × 4 = 12", es: "Persona adulta: 3 × 4 = 12" },
  yours: { en: "Student", es: "Estudiante" },
};
function dots(power) {
  // Every step makes three copies of the picture before it, so the growth can be seen and not only counted.
  if (power === 0) return h("i", {});
  return h("span", { class: "ft-dots", "data-p": power }, Array.from({ length: 3 }, () => dots(power - 1)));
}
function grow(done) {
  let n = 1;
  const say = note();
  const pic = h("div", { class: "ft-grow", "aria-hidden": "true" });
  const line = h("p", { class: "ft-eq", "aria-live": "polite" });
  const more = button(t(growWords.times), () => set(n + 1), "ft-btn ft-btn--gold");
  const less = button(t(growWords.back), () => set(n - 1), "ft-link");
  const stop = button(t(growWords.stop), () => {
    if (n !== 4) return say.set(n < 4 ? growWords.few : growWords.many, "try", { n });
    say.set(null);
    controls.remove();
    done();
  }, "ft-btn ft-btn--quiet");
  const controls = h("div", { class: "ft-row" }, more, stop, less);
  function set(next) {
    n = next;
    say.set(null);
    pic.replaceChildren(dots(n));
    line.textContent = `${Array(n).fill(3).join(" × ")} = ${3 ** n}`;
    more.disabled = n >= 5;
    less.hidden = n <= 1;
  }
  set(1);
  const twelve = h("div", { class: "ft-twelve", "aria-hidden": "true" }, Array.from({ length: 12 }, () => h("i", {})));
  return h(
    "div",
    { class: "ft-stack" },
    h("div", { class: "ft-versus" }, h("div", {}, h("h3", {}, t(growWords.yours)), pic, line), h("div", {}, h("h3", {}, t(growWords.theirs)), twelve)),
    controls,
    say.el,
  );
}

/* ---- 6 to 7 is not 3 to 4: pack full batches ---- */
const packWords = {
  pack: { en: "Pack a batch", es: "Armar una tanda" },
  pool: { en: "6 cups of mix and 7 cups of milk", es: "6 tazas de mezcla y 7 tazas de leche" },
  batch: { en: "Batch {n}", es: "Tanda {n}" },
  short: { en: "The second batch is not full. What does it need?", es: "La segunda tanda no está completa. ¿Qué le falta?" },
  mix: { en: "Add 1 mix", es: "Agregar 1 de mezcla" },
  milk: { en: "Add 1 milk", es: "Agregar 1 de leche" },
  no: { en: "It already has 3 cups of mix. Look for the empty space.", es: "Ya tiene 3 tazas de mezcla. Busquen el espacio vacío." },
  full: { en: "Now both batches are full.", es: "Ahora las dos tandas están completas." },
};
function pack(done) {
  let packed = 0;
  const say = note();
  const pool = h("div", { class: "ft-pool" }, h("p", {}, t(packWords.pool)), cups(6, "mix"), cups(7, "milk"));
  const slots = (kind, n) => h("span", { class: "ft-cups", "aria-hidden": "true" }, Array.from({ length: n }, () => h("i", { "data-kind": kind, "data-empty": "" })));
  const trays = [1, 2].map((n) => h("div", { class: "ft-tray" }, h("h3", {}, t(packWords.batch, { n })), slots("mix", 3), slots("milk", 4)));
  const move = (tray, kind, count) => {
    const from = [...pool.querySelectorAll(`[data-kind="${kind}"]:not([data-gone])`)].slice(0, count);
    const to = [...tray.querySelectorAll(`[data-kind="${kind}"][data-empty]`)];
    from.forEach((cup, i) => {
      cup.dataset.gone = "";
      delete to[i].dataset.empty;
    });
  };
  const go = button(t(packWords.pack), () => {
    move(trays[packed], "mix", 3);
    move(trays[packed], "milk", 4);
    packed++;
    if (packed < 2) return;
    trays[1].dataset.short = "";
    say.set(packWords.short);
    controls.replaceChildren(
      button(t(packWords.mix), () => say.set(packWords.no), "ft-btn ft-btn--quiet"),
      button(t(packWords.milk), () => {
        delete trays[1].querySelector("[data-empty]").dataset.empty;
        delete trays[1].dataset.short;
        say.set(packWords.full, "good");
        controls.remove();
        done();
      }, "ft-btn ft-btn--quiet"),
    );
    controls.firstChild.focus({ preventScroll: true });
  }, "ft-btn ft-btn--gold");
  const controls = h("div", { class: "ft-row" }, go);
  return h("div", { class: "ft-stack" }, pool, h("div", { class: "ft-trays" }, trays), controls, say.el);
}

/* ---- a triangle is not base times height: turn the corners onto it ---- */
const cornerWords = {
  left: { en: "Turn the left corner", es: "Girar la esquina izquierda" },
  right: { en: "Turn the right corner", es: "Girar la esquina derecha" },
  fit: { en: "They fit exactly. No gaps and nothing left over.", es: "Caben exactamente. Sin huecos y sin sobrantes." },
};
function corners(done) {
  const U = 24;
  const P = 26;
  const at = (x, y) => `${P + x * U},${P + (8 - y) * U}`;
  const say = note();
  let turned = 0;
  const piece = (points, cx, cy) => {
    const el = s("polygon", { points: points.map((p) => at(...p)).join(" "), class: "ft-corner" });
    let angle = 0;
    const place = () => el.setAttribute("transform", `rotate(${angle} ${P + cx * U} ${P + (8 - cy) * U})`);
    return {
      el,
      async turn() {
        if (el.dataset.on) return;
        el.dataset.on = "1";
        const start = performance.now();
        const span = calm() ? 1 : 900;
        await new Promise((ok) => {
          const tick = (now) => {
            const k = Math.min(1, (now - start) / span);
            angle = 180 * (1 - (1 - k) ** 3);
            place();
            if (k < 1) requestAnimationFrame(tick);
            else ok();
          };
          requestAnimationFrame(tick);
        });
        turned++;
        if (turned < 2) return;
        say.set(cornerWords.fit, "good");
        await wait(300);
        controls.remove();
        done();
      },
    };
  };
  const left = piece([[0, 0], [0, 8], [4, 8]], 2, 4);
  const right = piece([[12, 0], [12, 8], [4, 8]], 8, 4);
  const svg = s(
    "svg",
    { viewBox: `0 0 ${12 * U + P * 2} ${8 * U + P * 2}`, class: "ft-plan ft-plan--proof", "aria-hidden": "true" },
    s("rect", { x: P, y: P, width: 12 * U, height: 8 * U, class: "ft-plan__rect" }),
    s("polygon", { points: [at(0, 0), at(12, 0), at(4, 8)].join(" "), class: "ft-plan__tri" }),
    left.el,
    right.el,
    s("text", { x: P + 6 * U, y: P + 8 * U + 19, "text-anchor": "middle" }, "12"),
    s("text", { x: P - 13, y: P + 4 * U + 5, "text-anchor": "middle" }, "8"),
  );
  left.el.addEventListener("click", () => lb.click());
  right.el.addEventListener("click", () => rb.click());
  const press = (part) => (e) => {
    e.currentTarget.disabled = true;
    part.turn();
  };
  const lb = button(t(cornerWords.left), press(left), "ft-btn ft-btn--quiet");
  const rb = button(t(cornerWords.right), press(right), "ft-btn ft-btn--quiet");
  const controls = h("div", { class: "ft-row" }, lb, rb);
  return h("div", { class: "ft-stack" }, svg, controls, say.el);
}

export const MODELS = Object.freeze({ grow, pack, corners });

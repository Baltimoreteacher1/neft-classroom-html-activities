/**
 * Gearworks FX — the excitement layer: particle bursts, floating rewards, chain-heat tiers,
 * engineer ranks and the collectible Sticker Crates.
 *
 * Pure presentation. It never grades, never changes the main save, and every effect is skipped
 * in Calm mode or when the student's system asks for reduced motion.
 */

export const STICKER_KEY = "gearworks-stickers-v1";

/* Palette matches gearworks.css: navy / teal / amber / paper. No purple. */
const COLORS = ["#F2C15B", "#1FA6A2", "#F7F4EC", "#7BC7C2", "#FFD98A"];

export const CHAIN_TIERS = [
  { min: 0, id: "idle", name: { en: "Idle", es: "En reposo" } },
  { min: 1, id: "warm", name: { en: "Warm", es: "Tibio" } },
  { min: 3, id: "hot", name: { en: "Hot", es: "Caliente" } },
  { min: 6, id: "blazing", name: { en: "Blazing", es: "Ardiente" } },
  { min: 9, id: "overdrive", name: { en: "OVERDRIVE", es: "SOBRECARGA" } },
];

export const RANKS = [
  { min: 0, name: { en: "Rookie Tinkerer", es: "Aprendiz de taller" } },
  { min: 3, name: { en: "Wrench Wielder", es: "Maestro de la llave" } },
  { min: 8, name: { en: "Circuit Smith", es: "Herrero de circuitos" } },
  { min: 15, name: { en: "Gear Captain", es: "Capitán de engranajes" } },
  { min: 25, name: { en: "Reactor Legend", es: "Leyenda del reactor" } },
];

/* Every fact is checked arithmetic or a standard Unit 6 definition. */
export const STICKERS = [
  { id: "cube", icon: "🧊", name: { en: "Cube Core", es: "Núcleo cúbico" }, fact: { en: "A cube with edge 2 has volume 2³ = 8.", es: "Un cubo de arista 2 tiene volumen 2³ = 8." } },
  { id: "tens", icon: "💥", name: { en: "Mega Ten", es: "Diez mega" }, fact: { en: "10⁶ means six 10s multiplied: 1,000,000.", es: "10⁶ significa seis 10 multiplicados: 1,000,000." } },
  { id: "gcf", icon: "🧰", name: { en: "Big Divider", es: "Gran divisor" }, fact: { en: "The GCF of 12 and 18 is 6: the largest group size that splits both evenly.", es: "El MCD de 12 y 18 es 6: el grupo más grande que divide a ambos exactamente." } },
  { id: "lcm", icon: "⚙️", name: { en: "Meshing Gears", es: "Engranajes en sintonía" }, fact: { en: "Gears with 4 and 6 teeth line up again after 12 teeth pass: LCM = 12.", es: "Engranajes de 4 y 6 dientes vuelven a alinearse tras 12 dientes: mcm = 12." } },
  { id: "dist", icon: "🔀", name: { en: "Distributor", es: "Distribuidor" }, fact: { en: "3(x + 2) = 3x + 6. Multiply every part inside.", es: "3(x + 2) = 3x + 6. Multiplica cada parte dentro." } },
  { id: "like", icon: "🧲", name: { en: "Like Magnet", es: "Imán de términos" }, fact: { en: "x + x + x = 3x. Like terms combine.", es: "x + x + x = 3x. Los términos semejantes se combinan." } },
  { id: "power", icon: "🚀", name: { en: "Power Rocket", es: "Cohete de potencia" }, fact: { en: "5³ = 5 × 5 × 5 = 125, not 5 × 3 = 15.", es: "5³ = 5 × 5 × 5 = 125, no 5 × 3 = 15." } },
  { id: "coef", icon: "🔩", name: { en: "Coefficient Bolt", es: "Perno coeficiente" }, fact: { en: "In 7y, the coefficient is 7: the number that multiplies the variable.", es: "En 7y, el coeficiente es 7: el número que multiplica a la variable." } },
  { id: "term", icon: "🧩", name: { en: "Term Piece", es: "Pieza de término" }, fact: { en: "Terms are separated by + and − signs. 4x + 9 has two terms.", es: "Los términos se separan con + y −. 4x + 9 tiene dos términos." } },
  { id: "var", icon: "🔤", name: { en: "Mystery Letter", es: "Letra misteriosa" }, fact: { en: "A variable is a letter that stands for a number that can change.", es: "Una variable es una letra que representa un número que puede cambiar." } },
  { id: "one", icon: "1️⃣", name: { en: "Lone One", es: "El uno solitario" }, fact: { en: "1 to any power stays 1: 1⁹ = 1.", es: "1 elevado a cualquier potencia sigue siendo 1: 1⁹ = 1." } },
  { id: "order", icon: "📋", name: { en: "Order Badge", es: "Insignia de orden" }, fact: { en: "Exponents come before multiplying: 2 × 3² = 2 × 9 = 18.", es: "Los exponentes van antes de multiplicar: 2 × 3² = 2 × 9 = 18." } },
];

export function chainTier(chain) {
  let tier = CHAIN_TIERS[0];
  for (const candidate of CHAIN_TIERS) if (chain >= candidate.min) tier = candidate;
  return tier;
}

export function rankFor(bolts) {
  let index = 0;
  RANKS.forEach((rank, i) => {
    if (bolts >= rank.min) index = i;
  });
  return { index, rank: RANKS[index], next: RANKS[index + 1] || null };
}

/* --------------------------------------------------------------- stickers -- */

export function readStickers() {
  try {
    const raw = JSON.parse(localStorage.getItem(STICKER_KEY) || "[]");
    const known = new Set(STICKERS.map((s) => s.id));
    return Array.isArray(raw) ? raw.filter((id) => known.has(id)) : [];
  } catch {
    return [];
  }
}

function writeStickers(ids) {
  try {
    localStorage.setItem(STICKER_KEY, JSON.stringify(ids));
  } catch {
    /* private mode: the crate still opens, it just is not remembered */
  }
}

/** Opens a crate: an uncollected sticker first, a duplicate once the book is full. */
export function rollSticker(random = Math.random) {
  const owned = readStickers();
  const fresh = STICKERS.filter((s) => !owned.includes(s.id));
  const pool = fresh.length ? fresh : STICKERS;
  const sticker = pool[Math.floor(random() * pool.length)];
  const isNew = !owned.includes(sticker.id);
  if (isNew) writeStickers([...owned, sticker.id]);
  return { sticker, isNew, collected: isNew ? owned.length + 1 : owned.length };
}

/* -------------------------------------------------------------- particles -- */

export function createFx({ isQuiet }) {
  const canvas = document.createElement("canvas");
  canvas.className = "fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  let particles = [];
  let raf = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.life > 0 && p.y < canvas.height + 40);
    for (const p of particles) {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.992;
      p.rot += p.spin;
      p.life -= 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 24);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === "gear") {
        ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
        ctx.fillRect(-p.size * 0.35, -p.size, p.size * 0.7, p.size * 2);
      } else if (p.shape === "dot") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      }
      ctx.restore();
    }
    raf = particles.length ? requestAnimationFrame(frame) : 0;
    if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * kind: "spark" (a clean solve), "combo" (chain of 3, 6, ...), "mega" (rank-up, boss down).
   * `origin` is an element or a {x, y} point; the burst starts at its center.
   */
  function burst(kind, origin, scale = 1) {
    if (isQuiet() || !ctx) return;
    const rect = origin?.getBoundingClientRect?.();
    const x = rect ? rect.left + rect.width / 2 : (origin?.x ?? window.innerWidth / 2);
    const y = rect ? rect.top + rect.height / 2 : (origin?.y ?? window.innerHeight / 2);
    const count = Math.round({ spark: 22, combo: 46, mega: 90 }[kind] * scale);
    const power = { spark: 5, combo: 8, mega: 11 }[kind];
    const shapes = kind === "spark" ? ["gear", "dot"] : ["gear", "dot", "bit"];
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 0.65) * power;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - power * 0.5,
        gravity: 0.16,
        size: 3 + Math.random() * (kind === "spark" ? 3 : 5),
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        life: 50 + Math.random() * 40,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  /** A short rising label ("+1 ⚙") that fades out over the element. */
  function floatText(text, origin) {
    const rect = origin?.getBoundingClientRect?.();
    const el = document.createElement("span");
    el.className = "fx-float";
    el.setAttribute("aria-hidden", "true");
    el.textContent = text;
    el.style.left = `${rect ? rect.left + rect.width / 2 : window.innerWidth / 2}px`;
    el.style.top = `${rect ? rect.top : window.innerHeight / 2}px`;
    document.body.append(el);
    window.setTimeout(() => el.remove(), 1500);
  }

  /** A one-shot shake class on an element; CSS removes it for Calm mode. */
  function shake(el) {
    if (isQuiet() || !el) return;
    el.classList.remove("fx-shake");
    void el.offsetWidth;
    el.classList.add("fx-shake");
    window.setTimeout(() => el.classList.remove("fx-shake"), 500);
  }

  return { burst, floatText, shake };
}

/* ------------------------------------------------------------ crates + book -- */

export const CRATE_KEY = "gearworks-crates-v1";

function readCrates() {
  try {
    return Math.max(0, Math.min(99, Number(localStorage.getItem(CRATE_KEY)) || 0));
  } catch {
    return 0;
  }
}

function writeCrates(n) {
  try {
    localStorage.setItem(CRATE_KEY, String(n));
  } catch {
    /* not remembered in private mode */
  }
}

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * Builds the Crate button (HUD) and the Sticker Book dialog. `award(n)` adds crates; opening one
 * rolls a sticker with a short reveal. The book is a plain labelled grid, so it works without motion.
 */
export function mountCrates({ anchor, getLang, play, fx, onToast }) {
  let crates = readCrates();
  const es = () => getLang() === "es";
  const tr = (copy) => copy[es() ? "es" : "en"];

  const button = el("button", "icon-btn icon-btn--crate");
  button.type = "button";
  const countBadge = el("b", "hud-badge-pill", "0");
  anchor.before(button);

  const modal = el("div", "banner crate-modal");
  modal.hidden = true;
  const card = el("div", "garage-card crate-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  const title = el("h2", "crate-title");
  title.id = "crate-title";
  card.setAttribute("aria-labelledby", "crate-title");
  const reveal = el("div", "crate-reveal");
  reveal.setAttribute("role", "status");
  reveal.setAttribute("aria-live", "polite");
  const openBtn = el("button", "btn btn-primary");
  openBtn.type = "button";
  const closeBtn = el("button", "btn btn-ghost btn-sm");
  closeBtn.type = "button";
  const head = el("header", "garage-head");
  head.append(title, closeBtn);
  const grid = el("ul", "sticker-grid");
  card.append(head, reveal, openBtn, grid);
  modal.append(card);
  document.body.append(modal);
  let returnFocus = null;

  function renderBook() {
    const owned = readStickers();
    title.textContent = es() ? "Cajas y álbum de stickers" : "Crates & Sticker Book";
    closeBtn.textContent = es() ? "Cerrar" : "Close";
    openBtn.textContent = es() ? `Abrir caja (${crates})` : `Open crate (${crates})`;
    openBtn.disabled = crates === 0;
    grid.textContent = "";
    for (const s of STICKERS) {
      const have = owned.includes(s.id);
      const li = el("li", have ? "sticker is-owned" : "sticker");
      li.append(el("span", "sticker-icon", have ? s.icon : "?"));
      li.append(el("b", "", have ? tr(s.name) : es() ? "Sin descubrir" : "Not found yet"));
      if (have) li.append(el("span", "sticker-fact", tr(s.fact)));
      grid.append(li);
    }
    const idle = es()
      ? `${owned.length} de ${STICKERS.length} stickers. Gana cajas con rachas de 3, rangos nuevos y sectores completados.`
      : `${owned.length} of ${STICKERS.length} stickers. Earn crates from 3-in-a-row chains, new ranks and cleared sectors.`;
    if (!reveal.dataset.fresh) reveal.textContent = idle;
  }

  function syncButton() {
    // The accessible name is the visible text ("Crates 2") plus a screen-reader-only tail.
    const icon = el("span", "", "🎁");
    icon.setAttribute("aria-hidden", "true");
    const tail = el("span", "sr-only", es() ? " sin abrir, álbum de stickers" : " unopened, sticker book");
    button.textContent = "";
    button.append(icon, el("span", "", es() ? "Cajas" : "Crates"), countBadge, tail);
    countBadge.textContent = String(crates);
    button.classList.toggle("has-crates", crates > 0);
    button.removeAttribute("aria-label");
  }

  function open() {
    returnFocus = document.activeElement;
    delete reveal.dataset.fresh;
    renderBook();
    modal.hidden = false;
    (crates > 0 ? openBtn : closeBtn).focus();
    play("click");
  }

  function close() {
    if (modal.hidden) return;
    modal.hidden = true;
    returnFocus?.focus?.();
  }

  function openOne() {
    if (crates < 1) return;
    crates -= 1;
    writeCrates(crates);
    const { sticker, isNew, collected } = rollSticker();
    reveal.dataset.fresh = "1";
    reveal.textContent = "";
    reveal.classList.remove("is-pop");
    void reveal.offsetWidth;
    reveal.classList.add("is-pop");
    reveal.append(
      el("span", "crate-prize", sticker.icon),
      el("b", "", `${tr(sticker.name)}${isNew ? (es() ? " · ¡NUEVO!" : " · NEW!") : es() ? " · repetido" : " · duplicate"}`),
      el("span", "sticker-fact", tr(sticker.fact)),
    );
    if (isNew) {
      reveal.append(el("span", "crate-count", es() ? `Álbum: ${collected} de ${STICKERS.length}` : `Book: ${collected} of ${STICKERS.length}`));
    }
    fx.burst(isNew ? "combo" : "spark", reveal.querySelector(".crate-prize"));
    play("crate");
    syncButton();
    renderBook();
    openBtn.focus();
  }

  button.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  openBtn.addEventListener("click", openOne);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      event.stopPropagation();
      close();
    }
  });

  syncButton();
  return {
    isOpen: () => !modal.hidden,
    refresh: () => {
      syncButton();
      if (!modal.hidden) renderBook();
    },
    award(n = 1, why) {
      crates = Math.min(99, crates + n);
      writeCrates(crates);
      syncButton();
      onToast?.(
        es() ? `🎁 +${n} caja${n > 1 ? "s" : ""}${why ? ` · ${why}` : ""}` : `🎁 +${n} crate${n > 1 ? "s" : ""}${why ? ` · ${why}` : ""}`,
      );
    },
  };
}

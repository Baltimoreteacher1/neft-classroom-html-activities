// The Singing Mural: a grown-up and a student take turns building sentences. Each one paints something on a shared
// picture and becomes a line of a song, one note per syllable. They sing and clap it, draw on it, and keep it as an
// image. Nothing is uploaded and no names are asked.
import { aria, button, calm, h, icon, lang, langMode, s, t } from "./kit.mjs";
import { backdrop, drawThing, SPOTS } from "./mural-art.mjs";
import { drum, noteFor, sing, wake } from "./mural-sound.mjs";
import { parts, phrase, sentence, verbWord } from "./mural-words.mjs";
import { listen, say } from "./voice.mjs";

const LINES = 4;
const INKS = ["#14263e", "#d9483b", "#2f78c4", "#ffffff"];
const KEY = "ewl_family_mural_v1";

export async function mount(ctx) {
  const res = await fetch("/assets/family-table/mural.json");
  if (!res.ok) throw new Error(`family-table: mural words did not load (${res.status})`);
  const data = await res.json();
  const { words, ui } = data;
  const by = (list, id) => list.find((x) => x.id === id);
  let saved = read(words, by);
  let run = 0;

  const resolve = (line) => ({
    color: by(words.colors, line.color),
    thing: by(words.things, line.thing),
    verb: by(words.verbs, line.verb),
  });
  const textOf = (line, l) => {
    const r = resolve(line);
    return sentence(r.color, r.thing, r.verb, l);
  };
  const spoken = (line) => {
    const r = resolve(line);
    const side = (l) => phrase(r.color, r.thing, l);
    return [
      { en: side("en"), es: side("es") },
      { en: verbWord(r.verb, "en"), es: verbWord(r.verb, "es") },
    ];
  };

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      /* still works for this visit */
    }
  }

  /* ---------------------------------------------------------------- the picture -- */
  function picture({ onthing } = {}) {
    const things = saved.lines.map((line, i) => {
      const r = resolve(line);
      const spot = SPOTS[i];
      const art = s("g", { class: "ft-art", "data-verb": r.verb.id }, drawThing(r.thing.id, r.color.hex));
      const g = s("g", { transform: `translate(${spot.x} ${spot.y})`, "data-line": i }, art);
      if (onthing) {
        g.setAttribute("class", "ft-hit");
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        for (const [k, v] of Object.entries(aria({ en: textOf(line, "en"), es: textOf(line, "es") }))) g.setAttribute(k, v);
        g.addEventListener("click", () => onthing(i));
        g.addEventListener("keydown", (e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          onthing(i);
        });
      }
      return g;
    });
    const ink = s("g", { class: "ft-ink" }, saved.strokes.map(strokeEl));
    const all = (l) => saved.lines.map((x) => textOf(x, l)).join(" ");
    const label = saved.lines.length
      ? aria(ui.picture, { s: all(lang()) })
      : aria(ui.empty);
    return s(
      "svg",
      { viewBox: "0 0 360 300", class: "ft-mural", role: onthing ? "group" : "img", ...label },
      backdrop(),
      things,
      ink,
    );
  }
  function strokeEl({ c, d }) {
    return s("path", { d, stroke: INKS[c], "stroke-width": 5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
  }

  /* ---------------------------------------------------------------- the words -- */
  /** One sentence as syllable chips, one row per language on screen. */
  function chips(line, i) {
    const r = resolve(line);
    const langs = langMode() === "bilingual" ? ["en", "es"] : [lang()];
    let n = 0;
    return h(
      "div",
      { class: "ft-lines" },
      langs.map((l) =>
        h(
          "p",
          { class: "ft-sylline", lang: l, "data-lang": l },
          [...parts(r.color, r.thing, l), { role: "verb", syl: r.verb[l] }].map((word) =>
            h(
              "span",
              { class: "ft-word", "data-role": word.role },
              word.syl.map((syllable) => h("span", { class: "ft-syl", "data-note": noteFor(i, n++) }, syllable)),
            ),
          ),
        ),
      ),
    );
  }

  /** Light each syllable with its note; the picture moves while its own line plays. */
  async function perform(i, box, svg, mine) {
    const art = svg.querySelector(`[data-line="${i}"] .ft-art`);
    art?.setAttribute("data-on", "");
    for (const row of box.querySelectorAll(".ft-sylline")) {
      for (const syl of row.querySelectorAll(".ft-syl")) {
        if (mine !== run) break;
        syl.dataset.on = "";
        sing(Number(syl.dataset.note));
        await new Promise((ok) => setTimeout(ok, 430));
        delete syl.dataset.on;
      }
    }
    art?.removeAttribute("data-on");
  }
  async function voice(i, mine) {
    for (const pair of spoken(saved.lines[i])) {
      if (mine !== run) return;
      await say(pair);
    }
  }

  /* ---------------------------------------------------------------- screens -- */
  function intro() {
    const has = saved.lines.length > 0;
    ctx.screen(
      h("h2", {}, t(ui.title)),
      h("p", { class: "ft-lead" }, t(ui.lead)),
      listen(ui.lead),
      picture(),
      button(
        t(has ? ui.keepGoing : ui.start),
        () => {
          wake();
          if (saved.lines.length >= LINES) song();
          else turn();
        },
        "ft-btn ft-btn--gold",
      ),
      has
        ? button(t(ui.fresh), () => {
            saved = { lines: [], strokes: [] };
            persist();
            intro();
          }, "ft-link")
        : null,
    );
  }

  function turn() {
    run++;
    const i = saved.lines.length;
    const who = i % 2 === 0 ? ui.grown : ui.child;
    const pick = {};
    const out = h("div", { class: "ft-stack", "aria-live": "polite" });
    const scene = picture();
    const choice = (kind, list, label, face) => {
      const group = h("div", { class: `ft-picks ft-picks--${kind}`, role: "group", ...aria(label) });
      for (const item of list)
        group.append(
          button(face(item), () => {
            pick[kind] = item.id;
            for (const b of group.children) b.setAttribute("aria-pressed", String(b === btnFor(group, item.id)));
            wake();
            sing(noteFor(i, list.indexOf(item)));
            ready();
          }, "ft-pick", { "data-id": item.id, "aria-pressed": "false" }),
        );
      return h("div", { class: "ft-stack" }, h("h3", {}, t(label)), group);
    };
    const btnFor = (group, id) => group.querySelector(`[data-id="${id}"]`);
    const word = (syl) => syl.join("");
    function ready() {
      if (!pick.color || !pick.thing || !pick.verb) return;
      const line = { ...pick };
      const box = chips(line, i);
      const paint = button(t(ui.paint), () => {
        saved.lines.push(line);
        persist();
        painted(i);
      }, "ft-btn ft-btn--gold");
      const pairs = spoken(line);
      const full = {
        en: textOf(line, "en"),
        es: textOf(line, "es"),
      };
      out.replaceChildren(
        h("h3", {}, t(ui.sayIt)),
        box,
        button([icon("speaker"), h("span", {}, t(ctx.common.nav.listen))], async () => {
          const mine = ++run;
          for (const pair of pairs) if (mine === run) await say(pair);
        }, "ft-listen"),
        paint,
      );
      out.dataset.text = full[lang()];
      paint.scrollIntoView({ block: "nearest" });
    }
    ctx.screen(
      h("p", { class: "ft-round" }, t(ui.line, { n: i + 1 })),
      h("h2", {}, t(who)),
      listen(who),
      scene,
      choice("color", words.colors, ui.color, (x) => [
        h("i", { class: "ft-swatch", style: { background: x.hex }, "aria-hidden": "true" }),
        h("span", { class: "lang-en" }, word(x.en)),
        h("span", { class: "lang-es", lang: "es" }, word(x.m)),
      ]),
      choice("thing", words.things, ui.thing, (x) => [
        s("svg", { viewBox: "-48 -48 96 96", "aria-hidden": "true" }, drawThing(x.id, "#8fb8d8")),
        h("span", { class: "lang-en" }, word(x.en)),
        h("span", { class: "lang-es", lang: "es" }, word(x.es)),
      ]),
      choice("verb", words.verbs, ui.verb, (x) => [
        h("span", { class: "lang-en" }, word(x.en)),
        h("span", { class: "lang-es", lang: "es" }, word(x.es)),
      ]),
      out,
    );
  }

  function painted(i) {
    const mine = ++run;
    const scene = picture();
    const box = chips(saved.lines[i], i);
    const last = saved.lines.length >= LINES;
    ctx.screen(
      h("h2", {}, t(i % 2 === 0 ? ui.grown : ui.child)),
      scene,
      box,
      h("p", { class: "ft-small" }, t(ui.order)),
      button([t(last ? ui.toSong : ui.nextLine), icon("arrow")], () => (last ? song() : turn()), "ft-btn ft-btn--gold"),
    );
    run = mine;
    perform(i, box, scene, mine).then(() => voice(i, mine));
  }

  function song() {
    run++;
    let playing = false;
    const scene = picture({ onthing: (i) => one(i) });
    const rows = saved.lines.map((line, i) => h("li", {}, chips(line, i)));
    const playBtn = button(t(ui.play), () => (playing ? halt() : playAll()), "ft-btn ft-btn--gold");
    const halt = () => {
      run++;
      playing = false;
      playBtn.replaceChildren(...t(ui.play));
    };
    async function one(i) {
      halt();
      wake();
      const mine = ++run;
      await perform(i, rows[i], scene, mine);
      await voice(i, mine);
    }
    async function playAll() {
      wake();
      const mine = ++run;
      playing = true;
      playBtn.replaceChildren(...t(ui.stop));
      for (let i = 0; i < saved.lines.length && mine === run; i++) {
        rows[i].scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
        await perform(i, rows[i], scene, mine);
        await voice(i, mine);
      }
      if (mine === run) halt();
    }
    let beats = 0;
    const count = h("output", { class: "ft-drum__n" }, "0");
    const math = data.math[ctx.lesson];
    ctx.screen(
      h("h2", {}, t(ui.song)),
      scene,
      h("p", { class: "ft-small" }, t(ui.tapThing)),
      playBtn,
      h("p", { class: "ft-lead" }, t(ui.clap)),
      listen(ui.clap),
      button([h("span", {}, t(ui.drum)), count], () => {
        wake();
        drum();
        count.textContent = ++beats;
      }, "ft-drum"),
      h("ol", { class: "ft-verses" }, rows),
      math ? h("div", { class: "ft-say" }, h("p", { class: "ft-say__line" }, t(math)), listen(math)) : null,
      button(t(ui.draw), () => draw(), "ft-btn"),
      button(t(ui.save), (e) => save(e.currentTarget), "ft-btn ft-btn--quiet"),
      h("p", { class: "ft-note", role: "status", "data-tone": "good" }),
    );
  }

  function draw() {
    run++;
    const svg = picture();
    const ink = svg.querySelector(".ft-ink");
    svg.classList.add("ft-mural--draw");
    let color = 0;
    let live = null;
    const point = (e) => {
      const box = svg.getBoundingClientRect();
      const x = Math.round(((e.clientX - box.left) / box.width) * 360);
      const y = Math.round(((e.clientY - box.top) / box.height) * 300);
      return `${x} ${y}`;
    };
    svg.addEventListener("pointerdown", (e) => {
      svg.setPointerCapture(e.pointerId);
      const d = `M${point(e)}l0 0`;
      live = { c: color, d };
      ink.append(strokeEl(live));
    });
    svg.addEventListener("pointermove", (e) => {
      if (!live || !svg.hasPointerCapture(e.pointerId)) return;
      live.d += `L${point(e)}`;
      ink.lastChild.setAttribute("d", live.d);
    });
    const lift = () => {
      if (!live) return;
      if (saved.strokes.length < 80) saved.strokes.push(live);
      live = null;
      persist();
    };
    svg.addEventListener("pointerup", lift);
    svg.addEventListener("pointercancel", lift);
    const names = [
      { en: "Dark pencil", es: "Lápiz oscuro" },
      { en: "Red pencil", es: "Lápiz rojo" },
      { en: "Blue pencil", es: "Lápiz azul" },
      { en: "White pencil", es: "Lápiz blanco" },
    ];
    const inks = h(
      "div",
      { class: "ft-inks" },
      INKS.map((hex, i) =>
        button("", (e) => {
          color = i;
          for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
        }, "ft-inkb", { style: `background:${hex}`, "aria-pressed": String(i === 0), ...aria(names[i]) }),
      ),
    );
    ctx.screen(
      h("h2", {}, t(ui.draw)),
      h("p", { class: "ft-lead" }, t(ui.drawNote)),
      listen(ui.drawNote),
      svg,
      inks,
      h("div", { class: "ft-row" },
        button(t(ui.undo), () => {
          saved.strokes.pop();
          ink.lastChild?.remove();
          persist();
        }, "ft-btn ft-btn--quiet"),
        button(t(ui.doneDraw), song, "ft-btn ft-btn--gold"),
      ),
    );
  }

  async function save(btn) {
    const status = btn.parentNode.querySelector(".ft-note");
    try {
      const blob = await poster(picture(), saved.lines.flatMap((x) => (langMode() === "bilingual" ? [textOf(x, "en"), textOf(x, "es")] : [textOf(x, lang())])), ui.title[lang()]);
      const file = new File([blob], "our-mural.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const a = h("a", { href: URL.createObjectURL(blob), download: "our-mural.png" });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        status.replaceChildren(...t(ui.saved));
      }
    } catch (error) {
      if (error?.name !== "AbortError") status.replaceChildren(...t(ui.saveFail));
    }
  }

  intro();
  return () => {
    run++;
  };
}

/** The mural and its sentences as one picture a family can keep or send. */
async function poster(svg, lines, title) {
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", "1080");
  svg.setAttribute("height", "900");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1060 + lines.length * 64;
    const g = canvas.getContext("2d");
    g.fillStyle = "#f2f5f8";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#14263e";
    g.font = "700 56px 'Baloo 2', Nunito, sans-serif";
    g.textAlign = "center";
    g.fillText(title, 540, 84);
    g.drawImage(img, 0, 120, 1080, 900);
    g.font = "700 40px Nunito, sans-serif";
    lines.forEach((line, i) => g.fillText(line, 540, 1086 + i * 64, 1020));
    return await new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("no image"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Saved work is data from storage: keep only lines made of known words and well-formed strokes. */
function read(words, by) {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    /* start a new mural */
  }
  const lines = (Array.isArray(raw?.lines) ? raw.lines : [])
    .filter((x) => by(words.colors, x?.color) && by(words.things, x?.thing) && by(words.verbs, x?.verb))
    .slice(0, LINES);
  const strokes = (Array.isArray(raw?.strokes) ? raw.strokes : [])
    .filter((x) => INKS[x?.c] && typeof x.d === "string" && /^[MlL0-9 -]+$/.test(x.d))
    .slice(0, 80);
  return { lines, strokes };
}

// Word Lab: Match it, Fill the gap, Build it. Three short word games for the set on the page, built at publish time
// from the set's own words and sentences (tools/lp/site/wordlab.mjs). No timer, no score to lose: a miss just says
// "try another" and the stars on this device only count games finished. Everything is a native button, so it works
// with a keyboard, a switch or a screen reader. Nothing leaves the device.
import { $, $$, escapeHtml, readJson, speech, store, toast, tr, uiLang } from "./lib.js";

const mount = $("[data-wordlab]");
const lab = readJson("wordlab-data");
const setId = mount?.dataset.wordlab;
if (mount && lab && setId) init();

function init() {
  const GAMES = ["match", "fill", "build"].filter((g) => (g === "match" ? lab.terms.length : g === "fill" ? lab.fill.length : lab.build.length));
  const locked = mount.hasAttribute("data-locked");
  const progress = () => store.get(`wl:${setId}`, {}) || {};
  const label = {
    match: tr("wl.match", "Match it"),
    fill: tr("wl.fill", "Fill the gap"),
    build: tr("wl.build", "Build it"),
  };
  const help = {
    match: tr("wl.matchHelp", "Tap a word, then tap its meaning."),
    fill: tr("wl.fillHelp", "Tap a word from the bank, then tap the gap where it fits."),
    build: tr("wl.buildHelp", "Tap the words in order to make the sentence. Tap a word in your sentence to take it back."),
  };
  const showEs = () => uiLang() === "es" || store.get("spanishHelp") === true;

  mount.innerHTML = `<h2 class="atlas-display-md">${escapeHtml(tr("wl.title", "Word Lab"))}</h2>
<p class="muted">${escapeHtml(tr("wl.sub", "Play three short word games. There is no timer."))} <span class="wl-stars" data-wl-stars aria-live="polite"></span></p>
<div class="wl-locked" data-wl-locked hidden><p>${escapeHtml(tr("wl.locked", "Finish the questions first. Then the Word Lab will open."))}</p></div>
<div class="wl-body" data-wl-body>
  <div class="seg wl-tabs" role="tablist" aria-label="${escapeHtml(tr("wl.title", "Word Lab"))}">${GAMES.map((g) => `<button type="button" role="tab" id="wl-tab-${g}" data-wl-tab="${g}" aria-controls="wl-panel" aria-selected="false">${escapeHtml(label[g])}<span class="wl-check" aria-hidden="true"></span></button>`).join("")}</div>
  <div class="wl-panel" id="wl-panel" role="tabpanel" tabindex="-1"></div>
</div>`;
  mount.hidden = false;

  const panel = $("#wl-panel", mount);
  const body = $("[data-wl-body]", mount);
  const lockedBox = $("[data-wl-locked]", mount);

  function applyLock() {
    const isLocked = locked && !store.get(`done:${setId}`);
    body.hidden = isLocked;
    lockedBox.hidden = !isLocked;
  }
  window.addEventListener("lp:set-done", () => {
    applyLock();
  });
  applyLock();

  function stars() {
    const p = progress();
    const n = GAMES.filter((g) => p[g]).length;
    $("[data-wl-stars]", mount).textContent = `${"★".repeat(n)}${"☆".repeat(GAMES.length - n)} ${n} / ${GAMES.length}`;
    for (const g of GAMES) {
      const tab = $(`[data-wl-tab="${g}"]`, mount);
      tab.classList.toggle("is-done", !!p[g]);
      $(".wl-check", tab).textContent = p[g] ? " ✓" : "";
    }
  }
  function complete(game) {
    const p = progress();
    if (!p[game]) {
      store.set(`wl:${setId}`, { ...p, [game]: true });
      stars();
      const all = GAMES.every((g) => progress()[g]);
      toast(all ? tr("wl.allDone", "All Word Lab games finished. Great work!") : tr("wl.gameDone", "Game finished. Nice!"));
    }
    const msg = $("[data-wl-msg]", panel);
    if (msg) {
      msg.className = "wl-msg right";
      const next = GAMES[(GAMES.indexOf(game) + 1) % GAMES.length];
      msg.innerHTML = `<strong>${escapeHtml(tr("wl.great", "You finished this game."))}</strong> ${next !== game ? `<button type="button" class="btn small" data-wl-go="${next}">${escapeHtml(label[next])} →</button>` : ""}`;
    }
  }
  const say = (msg, kind = "") => {
    const m = $("[data-wl-msg]", panel);
    if (!m) return;
    m.className = `wl-msg ${kind}`;
    m.textContent = msg;
  };
  const rngFrom = (text) => {
    let h = 2166136261;
    for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  };
  const shuffle = (list, seed) => {
    const r = rngFrom(seed);
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ---------- Match it ---------- */
  function renderMatch() {
    const terms = lab.terms;
    const left = shuffle(terms.map((t, i) => i), `${setId}:ml`);
    const right = shuffle(terms.map((t, i) => i), `${setId}:mr`);
    let picked = null;
    let matched = 0;
    panel.innerHTML = `<p class="muted">${escapeHtml(help.match)}</p>
<div class="wl-match">
  <ul class="wl-col" aria-label="${escapeHtml(tr("wl.words", "Words"))}">${left.map((i) => `<li><button type="button" class="wl-card wl-word" data-w="${i}" aria-pressed="false"><span class="wl-emoji" aria-hidden="true">${terms[i].emoji}</span><span>${escapeHtml(terms[i].term)}</span></button></li>`).join("")}</ul>
  <ul class="wl-col" aria-label="${escapeHtml(tr("wl.meanings", "Meanings"))}">${right.map((i) => `<li><button type="button" class="wl-card wl-def" data-d="${i}"><span>${escapeHtml(terms[i].def)}</span>${terms[i].es && showEs() ? `<span class="muted" lang="es">${escapeHtml(terms[i].es)}</span>` : ""}</button></li>`).join("")}</ul>
</div>
<p class="wl-msg" data-wl-msg aria-live="polite"></p>`;
    panel.addEventListener("click", onClick, { signal: ctl.signal });
    function onClick(e) {
      const w = e.target.closest(".wl-word:not(.is-matched)");
      const d = e.target.closest(".wl-def:not(.is-matched)");
      if (w) {
        for (const b of $$(".wl-word", panel)) b.setAttribute("aria-pressed", String(b === w));
        picked = Number(w.dataset.w);
        speech.speak(terms[picked].term).catch?.(() => {});
        say(tr("wl.nowMeaning", "Now tap its meaning."));
      } else if (d) {
        if (picked == null) return say(tr("wl.pickWord", "Tap a word first."), "wrong");
        if (Number(d.dataset.d) === picked) {
          const wb = $(`.wl-word[data-w="${picked}"]`, panel);
          for (const b of [wb, d]) {
            b.classList.add("is-matched");
            b.disabled = true;
          }
          wb.setAttribute("aria-pressed", "false");
          picked = null;
          matched++;
          say(tr("wl.matched", "Matched!"), "right");
          if (matched === terms.length) {
            complete("match");
          }
        } else {
          d.classList.add("is-miss");
          setTimeout(() => d.classList.remove("is-miss"), 500);
          say(tr("wl.miss", "That is not the meaning. Read each meaning and try again."), "wrong");
        }
      }
    }
  }

  /* ---------- Fill the gap ---------- */
  function renderFill() {
    const items = lab.fill;
    const bank = lab.fillBank;
    let picked = null;
    let filled = 0;
    panel.innerHTML = `<p class="muted">${escapeHtml(help.fill)}</p>
<ul class="wl-bank" aria-label="${escapeHtml(tr("wl.bank", "Word bank"))}">${bank.map((w, i) => `<li><button type="button" class="chip wl-bankword" data-b="${i}" aria-pressed="false">${escapeHtml(w)}</button></li>`).join("")}</ul>
<ol class="wl-fill">${items.map((f, i) => `<li><span>${escapeHtml(f.before)}</span><button type="button" class="wl-gap" data-g="${i}" aria-label="${escapeHtml(tr("wl.gap", "gap"))} ${i + 1}">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</button><span>${escapeHtml(f.after)}</span></li>`).join("")}</ol>
<p class="wl-msg" data-wl-msg aria-live="polite"></p>`;
    panel.addEventListener("click", onClick, { signal: ctl.signal });
    function onClick(e) {
      const b = e.target.closest(".wl-bankword:not(:disabled)");
      const g = e.target.closest(".wl-gap:not(.is-filled)");
      if (b) {
        for (const x of $$(".wl-bankword", panel)) x.setAttribute("aria-pressed", String(x === b));
        picked = b;
        say(tr("wl.nowGap", "Now tap the gap where it fits."));
      } else if (g) {
        if (!picked) return say(tr("wl.pickBank", "Tap a word from the bank first."), "wrong");
        const item = items[Number(g.dataset.g)];
        if (picked.textContent.toLowerCase() === item.answer.toLowerCase()) {
          g.textContent = item.answer;
          g.classList.add("is-filled");
          g.disabled = true;
          picked.disabled = true;
          picked.setAttribute("aria-pressed", "false");
          picked = null;
          filled++;
          say(tr("wl.yes", "Yes, that word fits."), "right");
          speech.speak(`${item.before}${item.answer}${item.after}`).catch?.(() => {});
          if (filled === items.length) {
            complete("fill");
          }
        } else {
          g.classList.add("is-miss");
          setTimeout(() => g.classList.remove("is-miss"), 500);
          say(tr("wl.missGap", "That word does not go there. Read the sentence. Try another gap or word."), "wrong");
        }
      }
    }
  }

  /* ---------- Build it ---------- */
  function renderBuild() {
    const items = lab.build;
    let doneCount = 0;
    panel.innerHTML = `<p class="muted">${escapeHtml(help.build)}</p>
<ol class="wl-build">${items.map((it, i) => `<li data-s="${i}"><p class="label">${escapeHtml(tr("wl.yourSentence", "Your sentence"))} ${i + 1}</p>
<div class="wl-line" data-line aria-live="polite"></div>
<ul class="wl-tokens" data-tokens>${it.tokens.map((t, j) => `<li><button type="button" class="chip wl-token" data-t="${j}">${escapeHtml(t)}</button></li>`).join("")}</ul>
<div class="btn-row"><button type="button" class="btn small secondary" data-reset>${escapeHtml(tr("wl.reset", "Start over"))}</button><button type="button" class="btn small ghost" data-hear>${escapeHtml(tr("wl.hint", "Hear the first word"))}</button></div></li>`).join("")}</ol>
<p class="wl-msg" data-wl-msg aria-live="polite"></p>`;
    for (const li of $$(".wl-build > li", panel)) {
      const it = items[Number(li.dataset.s)];
      const line = $("[data-line]", li);
      const placed = [];
      let solved = false;
      const draw = () => {
        line.innerHTML = placed.map((j) => `<button type="button" class="chip wl-placed" data-p="${j}">${escapeHtml(it.tokens[j])}</button>`).join("");
        for (const b of $$(".wl-token", li)) b.parentElement.hidden = placed.includes(Number(b.dataset.t));
      };
      li.addEventListener("click", (e) => {
        if (solved) return;
        const tok = e.target.closest(".wl-token");
        const back = e.target.closest(".wl-placed");
        if (tok) {
          placed.push(Number(tok.dataset.t));
          draw();
          if (placed.length === it.tokens.length) {
            const text = placed.map((j) => it.tokens[j]).join(" ");
            if (text === it.text) {
              solved = true;
              line.classList.add("is-right");
              for (const b of $$(".wl-placed", li)) b.disabled = true;
              say(tr("wl.sentenceYes", "Yes! That is the sentence."), "right");
              speech.speak(it.text).catch?.(() => {});
              doneCount++;
              if (doneCount === items.length) complete("build");
            } else {
              line.classList.add("is-miss");
              setTimeout(() => line.classList.remove("is-miss"), 500);
              say(tr("wl.sentenceMiss", "Not quite. Tap a word to take it back and try a new order."), "wrong");
            }
          }
        } else if (back) {
          placed.splice(placed.indexOf(Number(back.dataset.p)), 1);
          draw();
        } else if (e.target.closest("[data-reset]")) {
          placed.length = 0;
          draw();
        } else if (e.target.closest("[data-hear]")) {
          speech.speak(it.text.split(" ")[0].replace(/[^\p{L}\p{N}'’-]/gu, "")).catch?.(() => {});
          say(`${tr("wl.startsWith", "It starts with")}: “${it.text.split(" ")[0]}”`);
        }
      });
    }
  }

  let ctl = null;
  function open(game) {
    ctl?.abort();
    ctl = new AbortController();
    for (const t of $$("[data-wl-tab]", mount)) {
      const on = t.dataset.wlTab === game;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    }
    panel.setAttribute("aria-labelledby", `wl-tab-${game}`);
    ({ match: renderMatch, fill: renderFill, build: renderBuild })[game]();
  }
  mount.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-wl-tab]");
    const go = e.target.closest("[data-wl-go]");
    const g = tab?.dataset.wlTab || go?.dataset.wlGo;
    if (!g) return;
    open(g);
    if (go) panel.focus();
  });
  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  mount.addEventListener("keydown", (e) => {
    const tab = e.target.closest("[data-wl-tab]");
    if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const i = GAMES.indexOf(tab.dataset.wlTab);
    const n = e.key === "Home" ? 0 : e.key === "End" ? GAMES.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + GAMES.length) % GAMES.length;
    open(GAMES[n]);
    $(`[data-wl-tab="${GAMES[n]}"]`, mount).focus();
  });
  stars();
  open(GAMES[0]);
}

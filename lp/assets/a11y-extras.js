// Loaded by a11y-profile.js only when the reading ruler or tap-to-hear is on (or the panel plays a sample).
// Adds window.lpA11y.speak, the one read-aloud call that honors the saved voice and speed, plus the two helpers.
(function () {
  "use strict";
  var A = window.lpA11y;
  if (!A || A.speak) return;
  var root = document.documentElement;
  A.loadStyles();
  var synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  var lit = null;

  function pick(lang) {
    if (!synth) return null;
    var p = A.get();
    var wanted = lang === "es" ? p.voiceEs : p.voice;
    var all = synth.getVoices();
    var byName = all.filter(function (v) {
      return wanted && (v.voiceURI === wanted || v.name === wanted);
    })[0];
    if (byName) return byName;
    var re = new RegExp("^" + lang + "(-|_|$)", "i");
    return (
      all.filter(function (v) {
        return re.test(v.lang);
      })[0] || null
    );
  }
  // Recorded voice: pre-rendered clips (assets/tts/), an opt-in choice in the voice list. The player is a module, loaded
  // only when that choice is saved; a passage with no clip is read by the device voice below, as it always was.
  var clips = null;
  function clipPlayer() {
    clips =
      clips ||
      import("/assets/tts/clip-player.js").catch(function () {
        return null;
      });
    return clips;
  }
  function recordedChosen(lang) {
    var p = A.get();
    return (lang === "es" ? p.voiceEs : p.voice) === "recorded";
  }
  // Start reading the player in ahead of the first tap, so the clip can begin inside it. Low-data mode waits for the tap.
  var warm = function () {
    if (!A.resolved().lowData && (recordedChosen("en") || recordedChosen("es"))) clipPlayer();
  };
  warm();
  A.subscribe(function (p, changed) {
    if (changed.indexOf("voice") > -1 || changed.indexOf("voiceEs") > -1) warm();
  });
  function stopClips() {
    if (clips)
      clips.then(function (m) {
        if (m) m.stopRecorded();
      });
  }

  /**
   * Speak one passage with the saved voice and speed. opts: lang ("en" | "es"), rate, onStart, onEnd, onWord.
   * Resolves when the passage ends or is stopped. Some devices never fire "end" (no voices installed, a stalled
   * engine), so a timer settles it; a button can never stay stuck on "Stop".
   */
  function speak(text, opts) {
    opts = opts || {};
    if (!text) return Promise.resolve(false);
    var lang = opts.lang === "es" ? "es" : "en";
    if (!recordedChosen(lang)) {
      stopClips();
      return speakDevice(text, opts, lang);
    }
    return clipPlayer().then(function (m) {
      if (!m) return speakDevice(text, opts, lang);
      return m
        .playClipAsync(text, {
          lang: lang === "es" ? "es-US" : "en-US",
          rate: opts.rate || A.get().rate,
          onStart: opts.onStart,
          onWord: opts.onWord,
        })
        .then(function (outcome) {
          if (outcome === "missing") return speakDevice(text, opts, lang);
          if (opts.onEnd) opts.onEnd();
          return true;
        });
    });
  }
  function speakDevice(text, opts, lang) {
    if (!synth) return Promise.resolve(false);
    synth.cancel();
    return new Promise(function (resolve) {
      var u = new SpeechSynthesisUtterance(text);
      var v = pick(lang);
      if (v) u.voice = v;
      u.lang = v ? v.lang : lang === "es" ? "es-US" : "en-US";
      u.rate = opts.rate || A.get().rate;
      var done = false;
      var timer;
      var finish = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (opts.onEnd) opts.onEnd();
        resolve(true);
      };
      var words = String(text).split(/\s+/).length;
      timer = setTimeout(finish, ((words / 2.3) * 1000) / (u.rate || 1) + 3000);
      u.onstart = function () {
        if (opts.onStart) opts.onStart();
      };
      u.onend = u.onerror = finish;
      synth.speak(u);
    });
  }
  var stopped = false;
  /** Speak a list of chunks ({text, el?}) in order, so long passages are not cut off by some engines. */
  function speakChunks(chunks, opts) {
    opts = opts || {};
    stopped = false;
    return chunks
      .reduce(function (chain, chunk) {
        return chain.then(function () {
          if (stopped) return;
          if (opts.onChunk) opts.onChunk(chunk);
          return speak(chunk.text || chunk, opts);
        });
      }, Promise.resolve())
      .then(function () {
        if (opts.onDone) opts.onDone();
      });
  }
  A.speak = speak;
  A.speakChunks = speakChunks;
  A.supported = !!synth;
  A.stopSpeaking = function () {
    stopped = true;
    stopClips();
    if (synth) synth.cancel();
  };

  // ── read this page aloud ─────────────────────────────────────────────────
  var reading = false;
  function light(el) {
    if (lit) lit.classList.remove("a11y-speaking");
    lit = el;
    if (el) el.classList.add("a11y-speaking");
  }
  /** Read the page's main text block by block, highlighting each. Calling it again stops. Returns true while reading. */
  A.toggleReadPage = function (onChange) {
    if (reading) {
      A.stopSpeaking();
      reading = false;
      light(null);
      if (onChange) onChange(false);
      return false;
    }
    var main = document.querySelector("main, [role='main']") || document.body;
    var blocks = [].slice
      .call(main.querySelectorAll("h1, h2, h3, p, li, td, th, blockquote, .q-stem, .choice"))
      .filter(function (el) {
        return el.offsetParent !== null && el.textContent.trim() && !el.closest("[aria-hidden='true'], .no-read, dialog");
      })
      .map(function (el) {
        return { el: el, text: el.textContent.replace(/\s+/g, " ").trim() };
      });
    reading = true;
    if (onChange) onChange(true);
    speakChunks(blocks, {
      lang: /^es/i.test(root.lang || "") ? "es" : "en",
      onChunk: function (c) {
        light(c.el);
      },
      onDone: function () {
        reading = false;
        light(null);
        if (onChange) onChange(false);
      },
    });
    return true;
  };
  A.isReading = function () {
    return reading;
  };
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && reading) A.toggleReadPage();
  });

  // ── tap to hear ──────────────────────────────────────────────────────────
  var TAP =
    "main p, main li, main td, main h1, main h2, main h3, main .sentence, [role='main'] p, [role='main'] li";
  document.addEventListener("click", function (e) {
    if (!root.hasAttribute("data-a11y-tap")) return;
    if (e.target.closest("a, button, input, textarea, select, label, summary, dialog")) return;
    var el = e.target.closest(TAP);
    if (!el) return;
    if (lit) lit.classList.remove("a11y-speaking");
    lit = el;
    el.classList.add("a11y-speaking");
    var lang = (el.closest("[lang]") || root).lang || "en";
    speak(el.textContent.replace(/\s+/g, " ").trim(), {
      lang: /^es/i.test(lang) ? "es" : "en",
      onEnd: function () {
        el.classList.remove("a11y-speaking");
      },
    });
  });

  // ── reading ruler: dims everything but one band that follows the pointer, a finger or keyboard focus ──
  var ruler = null;
  var BAND = 56;
  function move(y) {
    if (!ruler) return;
    var top = Math.max(0, Math.min(window.innerHeight - BAND, y - BAND / 2));
    ruler.style.setProperty("--a11y-ruler-top", top + "px");
    ruler.style.setProperty("--a11y-ruler-bottom", top + BAND + "px");
  }
  function onPointer(e) {
    move(e.clientY);
  }
  function onTouch(e) {
    if (e.touches[0]) move(e.touches[0].clientY);
  }
  function onFocus(e) {
    var el = e.target;
    if (!(el instanceof Element) || el.closest("dialog")) return;
    var box = el.getBoundingClientRect();
    if (box.height) move(box.top + Math.min(box.height / 2, 60));
  }
  function sync() {
    var on = root.hasAttribute("data-a11y-ruler");
    if (on && !ruler) {
      ruler = document.createElement("div");
      ruler.className = "a11y-ruler";
      ruler.setAttribute("aria-hidden", "true");
      ruler.innerHTML =
        '<span class="a11y-ruler-above"></span><span class="a11y-ruler-below"></span>';
      document.body.append(ruler);
      move(window.innerHeight * 0.4);
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("touchmove", onTouch, { passive: true });
      document.addEventListener("focusin", onFocus);
    } else if (!on && ruler) {
      ruler.remove();
      ruler = null;
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchmove", onTouch);
      document.removeEventListener("focusin", onFocus);
    }
  }
  if (document.body) sync();
  else document.addEventListener("DOMContentLoaded", sync);
  A.subscribe(function (p, changed) {
    if (changed.indexOf("ruler") > -1) sync();
  });
})();

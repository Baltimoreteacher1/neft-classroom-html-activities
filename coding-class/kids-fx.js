/* Sounds, read-aloud, confetti, saved stars and a tiny DOM helper. Every device feature is optional. */
(() => {
  "use strict";
  const KEY = "coding-kids-v1";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    saved = {};
  }
  const persist = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch (e) {
      /* storage blocked: keep stars in memory */
    }
  };

  let audio = null;
  function tone(notes, gap = 0.1) {
    if (saved.muted) return;
    try {
      audio = audio || new AudioContext();
      notes.forEach((freq, i) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const at = audio.currentTime + i * gap;
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
        osc.connect(gain).connect(audio.destination);
        osc.start(at);
        osc.stop(at + 0.2);
      });
    } catch (e) {
      /* no sound on this device */
    }
  }

  function speak(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      const words = new SpeechSynthesisUtterance(text);
      words.lang = "en-US";
      words.rate = 0.85;
      speechSynthesis.speak(words);
    } catch (e) {
      /* read-aloud is a bonus */
    }
  }

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    node.append(...kids.flat().filter((kid) => kid !== null && kid !== undefined && kid !== false));
    return node;
  }

  function confetti() {
    if (reduced.matches) return;
    const bits = ["🎉", "⭐", "🎈", "✨", "🌟"];
    for (let i = 0; i < 36; i++) {
      const bit = el("span", { class: "confetti", "aria-hidden": "true" }, bits[i % bits.length]);
      bit.style.left = `${Math.random() * 96}vw`;
      bit.style.animationDelay = `${Math.random() * 0.4}s`;
      document.body.append(bit);
      setTimeout(() => bit.remove(), 2800);
    }
  }

  window.KidsFx = {
    el,
    tone,
    speak,
    confetti,
    reduced,
    done: (week) => (Array.isArray(saved[week]) ? saved[week] : []),
    finish(week, level) {
      const set = new Set(this.done(week));
      set.add(level);
      saved[week] = [...set];
      persist();
    },
    muteButton(button) {
      const paint = () => {
        button.textContent = saved.muted ? "🔇" : "🔊";
        button.setAttribute("aria-pressed", String(!!saved.muted));
      };
      button.addEventListener("click", () => {
        saved.muted = !saved.muted;
        persist();
        paint();
      });
      paint();
    },
  };
})();

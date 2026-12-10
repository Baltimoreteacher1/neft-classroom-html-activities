/* AI for the Classroom · participant pages (/pd/part-1/, /pd/part-2/).
   One screen at a time. This file runs the flow: saved work, Back and Next, progress, the "My build" shelf,
   timers, copy, toasts, celebrations and the finish certificate. The hands-on pieces live in pd-labs.js,
   which uses window.PDX from here. Task wording comes from activities.js, never from this file.
   Everything is saved in localStorage on this device only. */
(() => {
  "use strict";
  const body = document.body;
  const SESSION = body.dataset.pdSession;
  if (!SESSION) throw new Error("pd-flow.js: <body data-pd-session> is required");
  const KEY = `pdx:${SESSION}`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  /* ---------- saved state ---------- */
  const fresh = () => ({ at: "", done: {}, f: {}, f2f: {}, teach: null, celebrated: false });
  let state = fresh();
  try {
    state = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}"));
  } catch {
    /* unreadable save: start fresh */
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* private mode or full storage: the page still works, it just won't remember */
    }
  };
  const listeners = [];
  const changed = () => {
    save();
    listeners.forEach((fn) => fn());
  };

  const live = $("#pd-live");
  const say = (msg) => {
    if (!live) return;
    live.textContent = "";
    setTimeout(() => {
      live.textContent = msg;
    }, 30);
  };

  /* ---------- toast + celebration ---------- */
  const toastEl = $("[data-toast]");
  let toastTimer;
  const toast = (msg, kind = "ok") => {
    if (!toastEl) return;
    toastEl.className = `pdx-toast is-${kind}`;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3600);
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const confetti = (n = 36) => {
    if (calm) return;
    const layer = document.createElement("div");
    layer.className = "pdx-confetti";
    layer.setAttribute("aria-hidden", "true");
    const cols = ["#fdb71b", "#2575a9", "#42c1ea", "#157347", "#0e2841"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = `${Math.random() * 0.4}s`;
      p.style.animationDuration = `${1.6 + Math.random() * 1.2}s`;
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      layer.appendChild(p);
    }
    body.appendChild(layer);
    setTimeout(() => layer.remove(), 3400);
  };

  /* ---------- copy ---------- */
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  };
  const copied = (btn, ok) => {
    const label = btn.dataset.label || btn.textContent;
    btn.dataset.label = label;
    btn.classList.toggle("is-copied", ok);
    btn.textContent = ok ? "Copied. Now paste it." : "Select the text and copy it";
    say(
      ok
        ? "Copied. Paste it into Gemini."
        : "Could not copy. Select the text and copy it yourself.",
    );
    setTimeout(() => {
      btn.textContent = label;
      btn.classList.remove("is-copied");
    }, 2600);
  };
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (btn) copied(btn, await copy(btn.dataset.copy));
  });

  /* ---------- saved fields (inputs, textareas, checkboxes) ---------- */
  $$("[data-save]").forEach((el) => {
    const k = el.dataset.save;
    if (el.type === "checkbox") el.checked = !!state.f[k];
    else if (state.f[k] != null) el.value = state.f[k];
    el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
      state.f[k] = el.type === "checkbox" ? el.checked : el.value;
      changed();
    });
  });
  const setField = (k, v) => {
    state.f[k] = v;
    $$(`[data-save="${k}"]`).forEach((el) => {
      if (el.type === "checkbox") el.checked = !!v;
      else el.value = v;
    });
    changed();
  };

  /* ---------- screens ---------- */
  const screens = $$("[data-screen]");
  const ids = screens.map((s) => s.dataset.screen);
  const byId = (id) => screens.find((s) => s.dataset.screen === id);
  const backBtn = $("button[data-back]");
  const nextBtn = $("button[data-next]");
  const stepNo = $("[data-stepno]");
  const fill = $("[data-progress-fill]");
  const shelfItems = $$("[data-shelf]");
  const artifactScreens = screens.filter((s) => s.dataset.artifact);

  const made = (artifact) => {
    const s = artifactScreens.find((x) => x.dataset.artifact === artifact);
    return !!(s && state.done[s.dataset.screen]);
  };

  const paintShelf = () => {
    shelfItems.forEach((li) => {
      const on = made(li.dataset.shelf);
      li.classList.toggle("is-made", on);
      const b = $("button", li);
      if (!b) return;
      /* Status goes in hidden text, not aria-label, so the name keeps the visible words (WCAG 2.5.3). */
      let status = $(".sr-only", b);
      if (!status) {
        status = document.createElement("span");
        status.className = "sr-only";
        b.append(status);
      }
      status.textContent = on ? ", made" : ", not made yet";
    });
    const n = shelfItems.filter((li) => li.classList.contains("is-made")).length;
    const c = $("[data-shelf-count]");
    if (c) c.textContent = `${n} of ${shelfItems.length}`;
  };

  const paintProgress = () => {
    const n = ids.filter((id) => state.done[id]).length;
    if (fill) fill.style.width = `${(n / ids.length) * 100}%`;
    $$("[data-steplist] li").forEach((li) =>
      li.classList.toggle("is-done", !!state.done[li.dataset.id]),
    );
  };

  const current = () => (ids.includes(state.at) ? state.at : ids[0]);

  const go = (id, { focus = true } = {}) => {
    if (!ids.includes(id)) id = ids[0];
    state.at = id;
    save();
    const i = ids.indexOf(id);
    screens.forEach((s) => {
      s.hidden = s.dataset.screen !== id;
    });
    const scr = byId(id);
    if (history.replaceState) history.replaceState(null, "", `#${id}`);
    backBtn.hidden = i === 0;
    const last = i === ids.length - 1;
    nextBtn.hidden = last;
    if (!last)
      nextBtn.textContent = scr.dataset.nextLabel || `Next: ${byId(ids[i + 1]).dataset.title}`;
    stepNo.textContent = `Step ${i + 1} of ${ids.length}`;
    $$("[data-steplist] li").forEach((li) => {
      const on = li.dataset.id === id;
      li.classList.toggle("is-now", on);
      const b = $("button", li);
      if (on) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    paintProgress();
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    if (focus) {
      const h = $("h1", scr);
      if (h) h.focus({ preventScroll: true });
    }
    if (scr.hasAttribute("data-finish")) arriveFinish();
    listeners.forEach((fn) => fn());
  };

  const complete = (id) => {
    if (state.done[id]) return false;
    state.done[id] = true;
    save();
    return true;
  };

  nextBtn.addEventListener("click", () => {
    const id = current();
    if (ids.indexOf(id) >= ids.length - 1) return;
    const scr = byId(id);
    const first = complete(id);
    if (first && scr.dataset.artifact) {
      const n = artifactScreens.filter((s) => state.done[s.dataset.screen]).length;
      const name = (
        shelfItems.find((li) => li.dataset.shelf === scr.dataset.artifact)?.querySelector("b")
          ?.textContent || "Piece"
      ).trim();
      toast(`${name} made. ${n} of ${artifactScreens.length} done.`);
      say(`${name} added to My build. ${n} of ${artifactScreens.length} done.`);
      confetti(24);
    }
    paintShelf();
    go(ids[ids.indexOf(id) + 1]);
  });
  backBtn.addEventListener("click", () => go(ids[Math.max(0, ids.indexOf(current()) - 1)]));
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) go(b.dataset.go);
  });

  /* ---------- steps dialog ---------- */
  const dlg = $("[data-steps-dialog]");
  const list = $("[data-steplist]");
  if (list) {
    list.innerHTML = screens
      .map(
        (s, i) =>
          `<li data-id="${esc(s.dataset.screen)}"><button type="button" data-go="${esc(s.dataset.screen)}" data-close-steps>` +
          `<i aria-hidden="true">${i + 1}</i><b>${esc(s.dataset.title)}</b><span>${esc(s.dataset.mins)} min</span></button></li>`,
      )
      .join("");
  }
  $("[data-open-steps]")?.addEventListener("click", () => dlg?.showModal());
  dlg?.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-close-steps]")) dlg.close();
  });
  $("[data-reset]")?.addEventListener("click", () => {
    if (!confirm("Clear everything saved on this page and start over?")) return;
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing saved */
    }
    location.hash = "";
    location.reload();
  });

  /* ---------- timers ---------- */
  $$("[data-timer], [data-timer-secs]").forEach((box) => {
    const total = box.dataset.timerSecs
      ? Number(box.dataset.timerSecs)
      : Number(box.dataset.timer) * 60;
    let left = total;
    let handle = null;
    box.innerHTML =
      `<span class="pdx-timer-t" aria-hidden="true"></span>` +
      `<button type="button" class="pdx-timer-go"></button><button type="button" class="pdx-timer-reset" aria-label="Reset timer">Reset</button>`;
    const t = $(".pdx-timer-t", box);
    const goBtn = $(".pdx-timer-go", box);
    const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const paint = () => {
      t.textContent = fmt(left);
      goBtn.textContent = handle
        ? "Pause"
        : left === 0
          ? "Again"
          : left === total
            ? `Start ${fmt(total)} timer`
            : "Resume";
      goBtn.setAttribute(
        "aria-label",
        handle ? `Pause timer, ${fmt(left)} left` : `${goBtn.textContent}, ${fmt(left)} left`,
      );
      box.classList.toggle("is-running", !!handle);
      box.classList.toggle("is-up", left === 0);
    };
    const stop = () => {
      clearInterval(handle);
      handle = null;
    };
    goBtn.addEventListener("click", () => {
      if (handle) {
        stop();
      } else {
        if (left === 0) left = total;
        handle = setInterval(() => {
          left = Math.max(0, left - 1);
          if (left === 0) {
            stop();
            say("Time is up.");
          }
          paint();
        }, 1000);
      }
      paint();
    });
    $(".pdx-timer-reset", box).addEventListener("click", () => {
      stop();
      left = total;
      paint();
    });
    paint();
  });

  /* ---------- finish: certificate and takeaways ---------- */
  const certItems = () =>
    shelfItems.map((li) => ({
      on: made(li.dataset.shelf),
      text:
        $("b", li).textContent.trim() +
        (li.dataset.cert ? "" : ` (${$("span", li).textContent.trim()})`),
    }));
  const extraLines = []; /* pd-labs.js adds session-specific lines, e.g. the TEACH moves */
  const paintCert = () => {
    const ul = $("[data-cert-list]");
    if (ul) {
      ul.innerHTML = certItems()
        .map(
          (x) =>
            `<li class="${x.on ? "is-made" : ""}">${esc(x.text)}${x.on ? "" : " <small>not finished yet</small>"}</li>`,
        )
        .join("");
    }
    const meta = $("[data-cert-meta]");
    if (meta) {
      const date = new Date().toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      meta.innerHTML = [...extraLines.map((fn) => fn()).filter(Boolean), esc(date)].join("<br>");
    }
    const g = $("[data-f2f-growth]");
    if (g) {
      const a = state.f2f.start;
      const b = state.f2f.end;
      g.hidden = a == null || b == null;
      if (!g.hidden) {
        const d = Number(b) - Number(a);
        g.textContent =
          d > 0
            ? `You moved from ${a} to ${b}. That is +${d} in one session.`
            : d === 0
              ? `You started at ${a} and stayed at ${b}.`
              : `You started at ${a} and ended at ${b}. Keep exploring helps.`;
      }
    }
  };
  listeners.push(paintCert);

  const arriveFinish = () => {
    complete(current());
    paintProgress();
    paintCert();
    const all = artifactScreens.every((s) => state.done[s.dataset.screen]);
    if (all && !state.celebrated) {
      state.celebrated = true;
      save();
      confetti(80);
      toast("Everything made. Well done.");
    }
  };

  $("[data-print-cert]")?.addEventListener("click", () => {
    body.classList.add("print-cert");
    const off = () => {
      body.classList.remove("print-cert");
      window.removeEventListener("afterprint", off);
    };
    window.addEventListener("afterprint", off);
    window.print();
  });
  $("[data-copy-summary]")?.addEventListener("click", async (e) => {
    const title = $(".pdx-cert h2")?.textContent || document.title;
    const lines = [
      `AI for the Classroom · ${title}`,
      state.f.name ? `Name: ${state.f.name}` : "",
      "Made:",
      ...certItems().map((x) => `- ${x.text}${x.on ? "" : " (not finished yet)"}`),
      ...extraLines.map((fn) => fn()?.replace(/<[^>]+>/g, "")).filter(Boolean),
      state.f2f.start != null || state.f2f.end != null
        ? `Confidence: ${state.f2f.start ?? "-"} to ${state.f2f.end ?? "-"} (out of 5)`
        : "",
      ...Object.entries({
        week: "This week I will use my",
        keep: "Keep",
        change: "Change",
        sugg: "My helper suggested",
        day: "Class Helper day",
        wrong: "What the AI got wrong or left out",
        fix: "What I asked it to change",
      })
        .filter(([k]) => state.f[k])
        .map(([k, label]) => `${label}: ${state.f[k]}`),
    ].filter(Boolean);
    copied(e.currentTarget, await copy(lines.join("\n")));
  });

  /* ---------- API for pd-labs.js ---------- */
  window.PDX = {
    state,
    save,
    changed,
    setField,
    say,
    toast,
    copy,
    copied,
    esc,
    $,
    $$,
    onChange: (fn) => listeners.push(fn),
    certLine: (fn) => extraLines.push(fn),
  };

  /* start where the teacher left off, or where the link points */
  paintShelf();
  const fromHash = location.hash.slice(1);
  document.addEventListener("DOMContentLoaded", () =>
    go(ids.includes(fromHash) ? fromHash : current(), { focus: false }),
  );
  window.addEventListener("hashchange", () => {
    const h = location.hash.slice(1);
    if (ids.includes(h) && h !== state.at) go(h);
  });
})();

/* PD helpers for the two session decks, on top of district.js (official City Schools template).
   PD.task(id)  one slide per hands-on task, read from activities.js.
   PD.run(o)    checks the 70 minutes, stamps clock times into the notes, draws the "Now" bar and starts the deck. */
(function () {
  const E = window.Engine,
    DC = window.DC;
  const PD = (window.PD = {});
  if (!DC) throw new Error("pd-kit.js needs district.js loaded first");
  const h = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  /* "quoted words" are buttons or things to type */
  const rich = (s) => h(s).replace(/"([^"]+)"/g, '<b class="key">$1</b>');
  const blanks = (s) => h(s).replace(/\[([A-Z ]+)\]/g, '<span class="blank">[$1]</span>');
  const previewIcon = (kind) => {
    const icons = {
      browser: '<rect x="5" y="9" width="78" height="54" rx="7"/><path d="M5 23h78M15 16h1m8 0h1m8 0h1M18 34h52M18 44h34"/>',
      account: '<rect x="5" y="9" width="78" height="54" rx="7"/><path d="M5 23h78"/><circle cx="30" cy="42" r="9"/><path d="M14 59c2-8 30-8 32 0m8-16h17m-17 8h12"/>',
      chat: '<path d="M12 11h58a9 9 0 0 1 9 9v27a9 9 0 0 1-9 9H40L23 68v-12h-2a9 9 0 0 1-9-9V20a9 9 0 0 1 9-9Z"/><path d="M24 29h34M24 39h42M24 49h24"/>',
      lesson: '<path d="M20 7h38l12 12v45H20zM58 7v13h12"/><path d="M28 31h30M28 41h24M28 51h16"/><rect x="54" y="36" width="12" height="7" rx="2"/><rect x="54" y="47" width="12" height="7" rx="2"/>',
      answer: '<path d="M20 7h38l12 12v45H20zM58 7v13h12"/><path d="M28 31h29M28 42h13m5 0h14"/><circle cx="33" cy="54" r="5"/><path d="m31 54 2 2 4-5"/>',
      document: '<path d="M20 7h38l12 12v45H20zM58 7v13h12"/><path d="M29 31h30M29 41h30M29 51h23"/><path d="m51 59 5 5 10-12"/>',
      text: '<path d="M13 12h28v49H13zM55 12h18v49H55z"/><path d="M19 23h16M19 32h16M19 41h12M59 23h9M59 32h9M59 41h9"/>',
      table: '<rect x="8" y="12" width="72" height="48" rx="3"/><path d="M8 27h72M8 43h72M32 12v48M56 12v48"/>',
      handout: '<path d="M26 11h42v54H18V17h8"/><path d="M31 7h23v12H31zM29 31h26M29 41h26M29 51h20"/><circle cx="22" cy="31" r="2"/><circle cx="22" cy="41" r="2"/><circle cx="22" cy="51" r="2"/>',
      gem: '<path d="M44 8 52 29l22-8-12 20 18 14-23 1-7 22-9-21-22 8 13-19-18-15 23 1z"/><circle cx="44" cy="43" r="10"/>',
      preview: '<rect x="8" y="9" width="72" height="54" rx="7"/><path d="M8 23h72M20 34h42M20 44h31"/><circle cx="65" cy="52" r="12"/><path d="m59 52 4 4 8-9"/>',
      compare: '<rect x="6" y="13" width="32" height="45" rx="4"/><rect x="51" y="13" width="32" height="45" rx="4"/><path d="M13 25h18M13 34h15M58 25h18M58 34h15"/><path d="m57 48 5 5 12-13"/>',
    };
    return `<svg viewBox="0 0 88 76" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${icons[kind] || icons.browser}</g></svg>`;
  };

  /* convenience: build a beat. o: id,title,steps,notes,html,dur,dc,pages */
  PD.beat = (o) => Object.assign({ dur: 8000, steps: 0 }, o);

  /* "Now" bar: where we are in the 70 minutes. A presenter aid, shown only while the mouse is moving. */
  const agenda = (blocks, map) => {
    let bar;
    const tot = blocks.reduce((a, k) => a + k.m, 0);
    E.listen.push((b) => {
      if (!bar) {
        bar = document.createElement("div");
        bar.className = "agbar off";
        bar.innerHTML = `<b class="ag-k">Now</b><span class="ag-n"></span><div class="ag-segs">${blocks.map((k) => `<i style="flex:${k.m}"><s></s></i>`).join("")}<u class="ag-dot"></u></div><span class="ag-t"></span>`;
        document.getElementById("stage").appendChild(bar);
      }
      const k = map[b.id];
      bar.classList.toggle("off", k == null);
      if (k == null) return;
      bar.querySelector(".ag-n").textContent = blocks[k].n;
      bar.querySelector(".ag-t").textContent = blocks[k].t;
      const ids = E.beats.filter((x) => map[x.id] === k),
        pos = ids.indexOf(b);
      const start = blocks.slice(0, k).reduce((a, q) => a + q.m, 0);
      bar.querySelector(".ag-dot").style.left = ((start + blocks[k].m * ((pos + 0.5) / ids.length)) / tot) * 100 + "%";
      bar.querySelectorAll(".ag-segs i").forEach((x, j) => {
        x.classList.toggle("done", j < k);
        x.classList.toggle("now", j === k);
        x.firstChild.style.width = j < k ? "100%" : j === k ? ((pos + 1) / ids.length) * 100 + "%" : "0";
      });
    });
  };

  const find = (id) => {
    const a = (window.ACTIVITIES || []).find((x) => x.id === id);
    if (!a) throw new Error("PD.task: no activity " + id);
    if (a.steps.length > 3) throw new Error("PD.task: " + id + " has more than 3 steps");
    if (!a.title.endsWith(a.blue)) throw new Error("PD.task: " + id + " `blue` must end its title");
    if (a.see && a.see.length !== a.steps.length) throw new Error("PD.task: " + id + " needs one `see` cue per step");
    return a;
  };

  /* The one task layout: three illustrated action cards with an expected-result cue for each step.
     o: { n: "Task 1 of 3", right: html used instead of the paste box, say: facilitator line } */
  PD.task = (id, o) => {
    const a = find(id);
    const right =
      o.right ||
      (a.paste ? `<div class="tsk-paste"><b class="dc-pill navy">Paste this</b><p>${blanks(a.paste)}</p></div>` : "");
    const guidedNote = a.paste
      ? "Use the prompt on your participant page or handout. Follow each card; type the printed prompt if using paper."
      : "Follow each card. Pause after each step and check what appears.";
    return PD.beat({
      id: a.id,
      title: a.title,
      minutes: a.minutes,
      steps: 0,
      dur: [12000],
      notes:
        `${o.n.toUpperCase()} · {T}\n` +
        `SAY: '${o.say}'\n` +
        `DO: Point to the handout prompt. Press T to start the ${a.minutes}-minute timer. Leave this slide up. Walk the room.\n` +
        a.steps.map((x, i) => `${i + 1}. ${x}`).join("\n") +
        (a.see ? `\nYOU SHOULD SEE:\n${a.see.map((x, i) => `${i + 1}. ${x.text}`).join("\n")}` : "") +
        `\nDONE WHEN: ${a.done}\nIF STUCK: ${a.stuck}`,
      html:
        `<div class="dc-slide tsk${o.right ? " wide" : right ? "" : " solo"}">` +
        `<div class="tsk-top"><b class="dc-pill gold">${h(o.n)}</b><span class="dc-label">${a.minutes} minutes</span></div>` +
        `<h1 class="dc-title" data-split="words">${h(a.title.slice(0, -a.blue.length))}<em>${h(a.blue)}</em></h1>` +
        `<div class="tsk-ring"><div class="cd" data-min="${a.minutes}"></div></div>` +
        (a.see
          ? `<div class="tsk-main tsk-main-guided"><p class="tsk-guided-banner dc-label">${guidedNote}</p><div class="tsk-guide" aria-label="Three illustrated steps and what you should see">${a.steps.map((step, i) => `<article class="tsk-guide-card"><div class="tsk-guide-head"><i class="dc-num">${i + 1}</i><div class="tsk-guide-icon">${previewIcon(a.see[i].kind)}</div><b class="dc-label">Step ${i + 1}</b></div><p class="tsk-guide-do">${rich(step)}</p><div class="tsk-guide-expect"><b class="dc-label">You should see</b><span class="tsk-guide-copy dc-label">${h(a.see[i].text)}</span></div></article>`).join("")}</div></div>`
          : `<div class="tsk-main"><ol class="tsk-steps">${a.steps.map((x, i) => `<li><i class="dc-num">${i + 1}</i><span>${rich(x)}</span></li>`).join("")}</ol>${right}</div>`) +
        (!a.see && a.path ? `<div class="tsk-path dc-label" aria-hidden="true">${a.path.map((p) => `<b>${h(p)}</b>`).join("<i>›</i>")}</div>` : "") +
        `<p class="tsk-done dc-label"><b>Done when:</b> ${rich(a.done)}</p>` +
        `<p class="tsk-stuck dc-label"><b>Stuck?</b> ${rich(a.stuck)}</p>` +
        `</div>`,
    });
  };

  /* o: { title, plan: [[blockName, [[beat, minutes?], ...]], ...] }. Task slides carry their own minutes. */
  PD.run = (o) => {
    const clock = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
    const beats = [],
      map = {};
    let at = 0;
    const blocks = o.plan.map(([n, items], k) => {
      const start = at;
      items.forEach(([b, m = b.minutes]) => {
        if (!m) throw new Error(`${o.title}: no minutes for ${b.id}`);
        b.notes = b.notes.replace("{T}", `${m} min · starts ${clock(at)}`);
        at += m;
        map[b.id] = k;
        beats.push(b);
      });
      return { n, t: `${clock(start)}–${clock(at)}`, m: at - start };
    });
    if (at !== 70) throw new Error(`${o.title}: adds to ${at} min, expected 70`);
    agenda(blocks, map);
    E.deck({
      title: o.title,
      beats,
      hint: "arrow keys to move  ·  T starts the timer  ·  N facilitator notes  ·  O overview  ·  F fullscreen",
    });
  };
})();

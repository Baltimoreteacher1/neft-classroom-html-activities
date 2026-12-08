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
    return a;
  };

  /* The one task layout: steps on the left, the words to paste on the right, then done and stuck.
     o: { n: "Task 1 of 3", right: html used instead of the paste box, say: facilitator line } */
  PD.task = (id, o) => {
    const a = find(id);
    const right =
      o.right ||
      (a.paste ? `<div class="tsk-paste"><b class="dc-pill navy">Paste this</b><p>${blanks(a.paste)}</p></div>` : "");
    return PD.beat({
      id: a.id,
      title: a.title,
      minutes: a.minutes,
      steps: 0,
      dur: [12000],
      notes:
        `${o.n.toUpperCase()} · {T}\n` +
        `SAY: '${o.say}'\n` +
        `DO: Press T to start the ${a.minutes}-minute timer. Leave this slide up. Walk the room.\n` +
        a.steps.map((x, i) => `${i + 1}. ${x}`).join("\n") +
        `\nDONE WHEN: ${a.done}\nIF STUCK: ${a.stuck}`,
      html:
        `<div class="dc-slide tsk${o.right ? " wide" : right ? "" : " solo"}">` +
        `<div class="tsk-top"><b class="dc-pill gold">${h(o.n)}</b><span class="dc-label">${a.minutes} minutes</span></div>` +
        `<h1 class="dc-title" data-split="words">${h(a.title.slice(0, -a.blue.length))}<em>${h(a.blue)}</em></h1>` +
        `<div class="tsk-ring"><div class="cd" data-min="${a.minutes}"></div></div>` +
        `<div class="tsk-main"><ol class="tsk-steps">${a.steps.map((x, i) => `<li><i class="dc-num">${i + 1}</i><span>${rich(x)}</span></li>`).join("")}</ol>${right}</div>` +
        (a.path ? `<div class="tsk-path dc-label" aria-hidden="true">${a.path.map((p) => `<b>${h(p)}</b>`).join("<i>›</i>")}</div>` : "") +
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

/* Session 2 live pieces: "watch the names disappear", the counts the room just made, and "would you trust this?".
   deck-session2.js places them. The class table is in live-s2-more.js. Everything is invented; no Wi-Fi needed. */
(function () {
  const L = window.LIVE,
    DC = window.DC,
    at = L.at;
  const play = (n) => window.Interact && window.Interact.sfx.play(n);

  /* ---------- Stay safe: watch the names disappear (the one demo, 2 min) ---------- */
  const ROWS = [
    ["Ava Mitchell", "3310427", "IEP · reading", "Q1: 7 cups", 0],
    ["Jordan Tate", "3310512", "none", "Q1: 9 cups", 1],
    ["Mateo Ruiz", "3310688", "ELL · level 2", "Q2: $8", 0],
    ["Kayla Wright", "3310741", "504 · ADHD", "Q2: $5", 1],
    ["Malik Dorsey", "3310803", "none", "Q1: 7 cups", 0],
    ["Sofia Lane", "3310956", "IEP · math", "Q3: 50 mph", 1],
  ];
  const rd = (t, k, col) =>
    `<span class="rd" data-mark="3" data-col="${col}" style="--k:${k}">${t}</span>`;
  const syncMeter = (api) => {
    const rem = api.$$(".rd").filter((x) => !x.classList.contains("mk")).length;
    const m = api.$("#pii-meter");
    if (!m) return;
    m.classList.toggle("safe", rem === 0);
    m.textContent =
      rem === 0 ? "Nothing private showing" : `Private details showing: ${rem}`;
  };
  const redact = L.beat({
    id: "redact-live",
    title: "Watch the names disappear",
    steps: 3,
    dur: [4000, 6000, 5000, 8000],
    notes:
      "STAY SAFE · {T} · every name and number here is invented; no Wi-Fi needed.\n" +
      "CLICK 1: the table. CLICK 2: the stamp. Ask 'What must come out first?' and click a column header to black it out. CLICK 3: everything goes at once.\n" +
      "SAY: 'What is left is the question and the result. That is all the AI needs.'\n" +
      "BRIDGE OUT: 'Here is a clean class like that. Before any AI sees it, you count it.'",
    html: L.slide({
      kicker: "Watch · made-up sample, every name invented",
      title: "Watch the names <em>disappear</em>",
      body:
        `<div class="s2-meter-row dc-label"><div class="ix ix-pii-meter" id="pii-meter" ${at(1, "pop")}>Private details showing: 18</div>${L.stamp("no", "Never paste this", "names · IDs · support plans", "", 2)}</div>` +
        `<table class="dc-table" ${at(1, "rise")}><thead><tr><th class="ix-col" data-col="0" title="Click to black out the column">Student ✕</th><th class="ix-col" data-col="1" title="Click to black out the column">ID ✕</th><th class="ix-col" data-col="2" title="Click to black out the column">Support plan ✕</th><th>Exit ticket</th><th>Result</th></tr></thead><tbody>` +
        ROWS.map(
          (r, i) =>
            `<tr><td>${rd(r[0], i, 0)}</td><td>${rd(r[1], i + 1, 1)}</td><td>${rd(r[2], i + 2, 2)}</td><td>${r[3]}</td><td class="${r[4] ? "k" : "x"}">${r[4] ? "correct" : "added"}</td></tr>`,
        ).join("") +
        `</tbody></table>`,
    }),
    on: {
      enter(api) {
        if (!api.el._rdWired) {
          api.el._rdWired = true;
          const click = (cells, toggle) => {
            toggle(cells);
            syncMeter(api);
            play(api.$$(".rd:not(.mk)").length === 0 ? "chime" : "swipe");
          };
          api.$$(".ix-col").forEach((th) =>
            th.addEventListener("click", (e) => {
              e.stopPropagation();
              const cells = api.$$(`.rd[data-col="${th.dataset.col}"]`);
              const anyUn = cells.some((c) => !c.classList.contains("mk"));
              click(cells, (cs) =>
                cs.forEach((c) => c.classList.toggle("mk", anyUn)),
              );
            }),
          );
          api.$$(".rd").forEach((cell) =>
            cell.addEventListener("click", (e) => {
              e.stopPropagation();
              click([cell], (cs) => cs[0].classList.toggle("mk"));
            }),
          );
        }
        setTimeout(() => syncMeter(api), 30);
      },
      step: (api) => syncMeter(api),
    },
  });

  /* ---------- the answer key the room just made, drawn from the one class table ---------- */
  const countsBeat = () => {
    const rows = window.S2DATA.rows;
    const n = (m) => rows.filter((r) => r[3] === m).length;
    const BARS = [
      ["Both correct", n("None"), "ok"],
      ["Added instead of multiplying", n("Added instead of multiplying"), ""],
      ["Flipped the ratio", n("Flipped the ratio"), ""],
      ["Skipped Q2", n("Skipped Q2"), ""],
    ];
    if (BARS.reduce((a, b) => a + b[1], 0) !== rows.length)
      throw new Error("live-s2.js: counts do not add up to the class table");
    return L.beat({
      id: "counts",
      title: "Your counts are your answer key",
      steps: 5,
      pages: [5],
      dur: [4000, 3000, 3000, 3000, 3000, 7000],
      notes:
        "COUNT · {T} · check the partner counts\n" +
        "ASK for each bar before you click: 'How many did you get?'\n" +
        "SAY: 'These four numbers are your answer key. Soon you check an AI against them. You cannot check a tool if you do not know the answer.'\n" +
        "BRIDGE OUT: 'Now build the helper that will count for you.'",
      html: DC.slide({
        title: "Your Counts, <em>Your Answer Key</em>",
        body:
          `<div class="s2-bars">${BARS.map(
            (b, i) =>
              `<div class="s2-bar ${b[2]}" ${at(i + 1, "left")}><span>${b[0]}</span><i style="--w:${(b[1] / rows.length) * 100}%"></i><b>${b[1]}</b></div>`,
          ).join("")}</div>` +
          `<p class="s2-punch" ${at(5, "pop")}>Keep these numbers. <b>You will test AI against them.</b></p>`,
      }),
    });
  };

  /* ---------- would you trust this? ---------- */
  const trust = L.beat({
    id: "gem-test-reveal",
    title: "Live: Would you trust this?",
    steps: 2,
    pages: [0, 1, 2],
    dur: [6000, 7000, 8000],
    notes:
      "TEST · {T} · model the check before people try it\n" +
      "SAY: 'A Gem answers like this. Thumbs up or down: would you plan tomorrow from it?'\n" +
      "BRIDGE OUT: 'Vague answers are why you test. Test yours against your counts.'\n" +
      "CLICK 1: 'Compare it with your key. It named no mistake. Which skill? It never said.'\n" +
      "CLICK 2: 'Ask for counts first. That is why your helper is told to count.'",
    html: L.slide({
      kicker: "Quick vote · made-up AI answer",
      title: "Would You <em>Trust This?</em>",
      body:
        `<div class="s2-quote">“Most students understand ratios. Review ratio skills.”${L.stamp("no dc-label", "Too vague", "", "", 1)}</div>` +
        `<div class="s2-vote"><div class="dc-card sky"><h3>Trust it</h3></div><div class="dc-card cream"><h3>Do not trust it</h3></div></div>` +
        `<div class="dc-card cream s2-step" ${at(1, "rise")}><p><b>Your key says:</b> only 3 of 8 got both. 2 added, 2 flipped, 1 skipped.</p></div>` +
        `<div class="dc-card sky s2-step" ${at(2, "rise")}><p><b>Better:</b> “Count each mistake. Then give one 10-minute lesson.”</p></div>`,
    }),
  });

  window.LIVE_S2 = { redact, countsBeat, trust };
})();

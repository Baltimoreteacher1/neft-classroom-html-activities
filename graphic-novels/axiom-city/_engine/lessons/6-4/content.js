const VOLUME = {
  num: 6041,
  slug: "l64",
  title: "The Order Lock",
  unit: "Lesson 6-4 · Write and Evaluate Expressions with Exponents",
  accent: "#F2C15B",
  nextTeaser: "LESSON 6-5: LETTERS JOIN THE MATH",
};

const BADGES = [
  { id: "g1", icon: "#sig-ops", label: "Order Keeper: Order of Operations" },
  { id: "g2", icon: "#sig-tile", label: "Math Writer: Write &amp; Evaluate" },
  { id: "g3", icon: "#sig-table", label: "Shop Keeper: Stories to Math" },
  { id: "boss", icon: "#sig-boss", label: "Lock Breaker: Boss Gate" },
];

function mkfeed(el, msg, ok) {
  el.textContent = msg;
  el.className = "gatefeedback " + (ok ? "good" : "bad");
}

/* two-or-more choice groups per gate: one pick per group, data-q names the group */
function wirePicks(body, api) {
  const picks = {};
  body.querySelectorAll("[data-q]").forEach((b) =>
    b.addEventListener("click", () => {
      body
        .querySelectorAll(`[data-q="${b.dataset.q}"]`)
        .forEach((x) => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", "true");
      picks[b.dataset.q] = b.dataset.v;
      api.sound("blip");
    }),
  );
  return picks;
}
const LBL = "font:900 1.05rem 'Arial Black',Arial;color:var(--navy)";
const ROW = "display:flex;align-items:center;gap:10px;flex-wrap:wrap";

const PAGES = [
  /* p1 — title + the jam */
  {
    ch: "Lesson 6-4 · The Order Lock",
    html: `
  <div style="text-align:center;margin-top:8px"><div class="kicker">EduWonderLab Presents</div>
  <h2 class="splashtitle" style="margin:8px 0">THE ORDER <em>LOCK</em></h2>
  <div class="caption" style="display:inline-block">Lesson 6-4: write and evaluate expressions with exponents. Solve four gates to open the last lock and go home!</div></div>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p1-lock")}
      <div class="sfx" style="top:8px;right:14px">CL-CLUNK</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p1-zara")}
      <div class="balloon" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">LAYLA</span>The last lock is stuck! It shows a whole line of math, not just one power. We can't get out!</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p1-theo")}
      <div class="balloon tail-r" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">ANDRE</span>GLITCH read the line from left to right. That's the wrong order! Math has its own order.</div>
    </div>
    <div class="caption">GLITCH is a messy little monster. It loves wrong answers.</div>
    <div class="caption">The crew wants to go home for pizza night. But each wrong answer makes the lock tighter. If it gets too tight, it will never open!</div>
  </div>`,
  },

  /* p2 — lesson: order of operations with powers */
  {
    ch: "Chapter 1 · The Right Order",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p2-board")}
      <div class="caption loc">Andre writes a line of math. Keiko holds the light.</div>
      <div class="gn-sign gn-key gn-chalk" data-gn-skip style="left:65%;top:44%">3 + 4 × 2²<br>= 3 + 4 × 4<br>= 3 + 16 = 19</div>
      <div class="balloon" style="bottom:8px;left:28%;max-width:36%;--tx:12px"><span class="who">ANDRE</span>The exponent goes first: 2² = 4. Then multiply: 4 × 4 = 16. Then add: 3 + 16 = 19.</div>
    </div>
    <div class="panel gn-panel gn-third">${globalThis.ART("p2-glitch")}
      <div class="balloon" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">GLITCH</span>LEFT TO RIGHT! 3 + 4 = 7. Times 2 is 14. Squared is 196! My number is BIGGER!</div>
    </div>
    <div class="panel gn-panel gn-two-thirds">${globalThis.ART("p2-vex")}
      <div class="balloon vex gn-side" style="top:6px;left:6px;max-width:72%"><span class="who">VEX</span>Here is the order! First, parentheses. Next, exponents. Then × and ÷, left to right. Last, + and −, left to right.</div>
    </div>
    <div class="caption">This is the <b>order of operations</b>. Parentheses are <b>grouping symbols</b>. They show what to do first.</div>
    <div class="caption">A <b>numerical expression</b> has numbers and operations, but no equal sign. <b>Evaluate</b> means find its value.</div>
  </div>`,
  },

  /* p3 — GATE g1 */
  {
    ch: "Chapter 1 · Reader Gate",
    gate: "g1",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p4-maya")}
      <div class="balloon" style="top:6px;right:6px;max-width:66%;--tx:10px"><span class="who">KEIKO</span>Two lines, one lock, reader! They look almost the same. Watch the parentheses!</div>
    </div>
  </div>`,
  },

  /* p4 — lesson: write the expression from a situation */
  {
    ch: "Chapter 2 · Write the Math",
    html: `
  <div class="kicker">Chapter Two</div><h2 class="splashtitle">WRITE THE <em>MATH</em></h2>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p3-crates")}
      <div class="caption loc">Click! Now the lock tells a story. The crew must write it as math.</div>
      <div class="gn-sign gn-key gn-chalk" data-gn-skip style="left:70%;top:30%">3 crates of 4² bolts,<br>plus 5 loose bolts</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p3-maya")}
      <div class="balloon" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">KEIKO</span>There are 3 crates. Each crate has 4² bolts. That's 3 × 4². Then we add the 5 loose bolts.</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p3-zara")}
      <div class="balloon tail-r" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">LAYLA</span>So the expression is 3 × 4² + 5. Remember, the exponent goes first!</div>
    </div>
    <div class="caption">Bolts are small metal parts. The <b>loose</b> bolts are not in a crate, so we add them.</div>
    <div class="caption">First, 4² = 16. Then 3 × 16 = 48. Then 48 + 5 = 53 bolts.</div>
  </div>`,
  },

  /* p5 — GATE g2 */
  {
    ch: "Chapter 2 · Reader Gate",
    gate: "g2",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p2-vex")}
      <div class="balloon vex gn-side" style="top:6px;left:6px;max-width:60%"><span class="who">VEX</span>Write the math first. Then find the answer. GLITCH wants to square the crates too. Please don't let it!</div>
    </div>
  </div>`,
  },

  /* p6 — lesson: stories with powers and sharing */
  {
    ch: "Chapter 3 · The Hidden Shop",
    html: `
  <div class="kicker">Chapter Three</div><h2 class="splashtitle">THE HIDDEN <em>SHOP</em></h2>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p6-market")}
      <div class="caption loc">Behind the lock is an old shop. Every price tag is a math story.</div>
      <div class="gn-sign gn-key gn-chalk" data-gn-skip style="left:58%;top:36%">2 lanterns at $6<br>+ 3 gear boxes at $2³<br>= 2 × 6 + 3 × 2³</div>
    </div>
    <div class="caption">2 × 6 = 12. Next, 2³ = 8, and 3 × 8 = 24. Then add: 12 + 24 = 36. The total is $36.</div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p6-garden")}
      <div class="caption" style="max-width:none">This square garden has 6 tiles on each side. It has 6² = 36 tiles. Two gardens and 4 extra tiles: 2 × 36 + 4 = 76 tiles.</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p1-theo")}
      <div class="balloon tail-r" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">ANDRE</span>Now 4 friends share all the tiles. Put the total in parentheses! (2 × 6² + 4) ÷ 4.</div>
    </div>
    <div class="caption">Do the inside first: 2 × 36 + 4 = 76. Then 76 ÷ 4 = 19 tiles for each friend.</div>
    <div class="caption">Without parentheses, only the extra 4 tiles are shared. That is GLITCH's favorite mistake!</div>
  </div>`,
  },

  /* p7 — GATE g3 */
  {
    ch: "Chapter 3 · Reader Gate",
    gate: "g3",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p4-maya")}
      <div class="balloon" style="top:6px;right:6px;max-width:62%;--tx:10px"><span class="who">KEIKO</span>Two more price tags, reader! Write the math, then solve it. I think GLITCH is hiding in this shop.</div>
    </div>
  </div>`,
  },

  /* p8 — the last line */
  {
    ch: "Chapter 3 · The Last Lock",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p4-lock")}
      <div class="balloon" style="top:6px;left:6px;max-width:44%;--tx:30px"><span class="who">ANDRE</span>This is the last lock. GLITCH put a fake answer on it! Follow the order, and don't trust GLITCH.</div>
      <div class="balloon tail-r" style="bottom:8px;right:6px;max-width:44%;--tx:20px"><span class="who">GLITCH</span>LEFT TO RIGHT FOREVER! You will live down here with ME!</div>
    </div>
    <div class="caption">Each wrong answer makes the lock tighter. If it stays shut: no pizza. Only GLITCH.</div>
  </div>`,
  },

  /* p9 — BOSS */
  {
    ch: "Boss Gate · Break the Lock",
    gate: "boss",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p4-vex")}
      <div class="balloon vex gn-side" style="top:6px;right:6px;max-width:62%"><span class="who">VEX</span>BOSS GATE! Open three locks in the right order. Then we go home. I can't eat pizza, but I can smell it.</div>
    </div>
  </div>`,
  },

  /* p10 — victory + links */
  {
    ch: "Chapter 4 · The Lock Opens",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p5-open")}
      <div class="sfx" style="top:8px;left:14px">KRRRUNNK!</div>
    </div>
    <div class="caption" style="text-align:center">The lock opens! Upstairs, the pizza is still hot. GLITCH asks for 2² slices. It gets 1² slice.</div>
    <div class="caption" style="text-align:center"><b>NEXT: ${VOLUME.nextTeaser}.</b><br> <a href="/graphic-novels/axiom-city/episodes/axiom-city-l6-3-the-power-dial.html">Read The Power Dial (Lesson 6-3)</a>.<br> <a href="/graphic-novels/axiom-city/episodes/axiom-city-u6-e2-the-power-ring.html">Read the full Power Ring episode (Lessons 6-3, 6-4 and 6-5)</a>.</div>
  </div>`,
  },

  /* p11 — journal */
  {
    ch: "End Matter · Ada Vex's Journal",
    html: `
  <h2 class="splashtitle" style="font-size:1.4rem">ADA VEX'S <em>JOURNAL</em></h2>
  <div class="journal"><h4>Lesson 6-4: what we learned</h4>
    <div class="jrow"><b>Order of operations.</b><span>First, grouping symbols. Next, exponents. Then × and ÷, from left to right. Last, + and −, from left to right.</span></div>
    <div class="jrow"><b>Numerical expression.</b><span>It has numbers and operations. It has no equal sign and no letters. To evaluate it, find its value.</span></div>
    <div class="jrow"><b>Writing from a story.</b><span>Write each part of the story as math. 3 crates of 4² bolts, plus 5 loose bolts: 3 × 4² + 5 = 53.</span></div>
    <div class="jrow"><b>Sharing a total.</b><span>Put the whole total in parentheses. Then divide. 5 friends share 2 boxes of 3³ gems and 6 loose gems: (2 × 3³ + 6) ÷ 5 = 60 ÷ 5 = 12 each.</span></div>
    <div class="jrow"><b>GLITCH's mistake.</b><span>GLITCH always goes left to right. In (6 + 3) × 2², only the 2 is squared. So the value is 9 × 4 = 36, not 324.</span></div>
  </div>
  <div class="caption">"Follow the order, and everyone gets the same answer." — A.V.</div>`,
  },

  /* p12 — certificate */
  {
    ch: "End Matter · Certificate",
    html: `
  <div id="certificate">
    <div class="kicker">Axiom City · EduWonderLab</div>
    <h3>READER CERTIFICATE</h3>
    <p style="font:600 .9rem Georgia,serif">This certifies that</p>
    <input id="certName" maxlength="40" placeholder="write your name" aria-label="Your name for the certificate">
    <p style="font:600 .9rem Georgia,serif">completed <b>Lesson 6-4: The Order Lock</b> and can write numerical expressions from stories and evaluate them with the order of operations.</p>
    <div class="certbadges" id="certBadges"></div>
    <button class="gatecheck" id="printCert" style="align-self:center">PRINT CERTIFICATE</button>
  </div>
  <div class="caption" style="text-align:center">Next is Lesson 6-5. The math gets letters!</div>`,
  },
];

const GATES = {
  g1: {
    title: "Gate 1 · The Right Order",
    icon: "#sig-ops",
    prompt: "Evaluate <b>6 + 3 × 2²</b> and <b>(6 + 3) × 2²</b>. Use the order of operations.",
    hints: ["Think: What is different about the two lines? What do the parentheses tell you to do first?", "Try: Do any parentheses first. Next, find the value of the power. Then multiply. Add last if there is still a + sign."],
    worked: {
      steps: ["Andre tries 3 + 4 × 2². There are no parentheses, so the exponent goes first: 2² = 4.", "Now it says 3 + 4 × 4. Multiply before you add: 4 × 4 = 16.", "Add last: 3 + 16 = 19. GLITCH went left to right and got 196."],
      q: "Evaluate 10 − 2³ ÷ 4.",
      a: "8",
    },
    render(body, api) {
      body.innerHTML = `<svg viewBox="0 0 360 120" style="width:100%;border:3px solid var(--navy);border-radius:8px;background:#0d1f33" role="img" aria-label="The order lock readout. Line A shows 6 plus 3 times 2 squared. Line B shows the quantity 6 plus 3, times 2 squared. A warning reads: read in order or do not read.">
      <rect x="26" y="14" width="308" height="34" rx="7" fill="#22456a" stroke="#1FA6A2" stroke-width="2.5"/>
      <text x="44" y="37" font-family="Consolas,monospace" font-weight="700" font-size="17" fill="#7CF2EC">A:  6 + 3 × 2²</text>
      <rect x="26" y="58" width="308" height="34" rx="7" fill="#22456a" stroke="#1FA6A2" stroke-width="2.5"/>
      <text x="44" y="81" font-family="Consolas,monospace" font-weight="700" font-size="17" fill="#7CF2EC">B:  (6 + 3) × 2²</text>
      <text x="180" y="112" text-anchor="middle" font-family="Arial" font-weight="800" font-size="11" fill="#E2674A">READ IN ORDER OR DO NOT READ</text></svg>
      <div style="${ROW}"><span style="${LBL}">A =</span><input class="numin" id="a" inputmode="numeric" aria-label="value of line A"><span style="${LBL}">B =</span><input class="numin" id="b" inputmode="numeric" aria-label="value of line B"></div>`;
      api.onCheck(() => {
        const A = body.querySelector("#a"),
          B = body.querySelector("#b"),
          a = parseFloat(A.value),
          b = parseFloat(B.value);
        A.className = "numin " + (a === 18 ? "ok" : "no");
        B.className = "numin " + (b === 36 ? "ok" : "no");
        if (a !== 18) {
          if (a === 36)
            return api.fail(
              "You added 6 + 3 first. Line A has no parentheses, so add last. Do the exponent first. Then multiply.",
            );
          return api.fail(
            "Line A is not right yet. Do the exponent first. Then multiply. Then add.",
          );
        }
        if (b !== 36) {
          if (b === 18)
            return api.fail(
              "Line B has parentheses. Do 6 + 3 first. Then do the exponent. Then multiply.",
            );
          if (b === 324)
            return api.fail(
              "You did 9 × 2 = 18, then squared it. Only the 2 is squared. Find 2² first. Then multiply by 9.",
            );
          return api.fail(
            "Line A is right! Now fix line B. Do the parentheses first. Then the exponent. Then multiply.",
          );
        }
        api.pass(
          "Yes! A = 6 + 12 = 18. B = 9 × 4 = 36. Click! The lock turns, and a story appears on it.",
        );
      });
    },
  },
  g2: {
    title: "Gate 2 · Write It, Then Solve It",
    icon: "#sig-tile",
    prompt: "The lock says: <i>\"4 crates have 3² bolts each. There are 5 more loose bolts.\"</i> Pick the expression that matches. Then find how many bolts there are.",
    hints: ["Think: How many groups are there? How many bolts are in each group? What do you do with the loose bolts?", "Try: For equal groups, multiply. For the loose bolts, add. When you evaluate, do the exponent first, then multiply, then add."],
    worked: {
      steps: ["Keiko tries this story: 3 crates have 4² bolts each. There are 5 loose bolts. Three groups of 4² is 3 × 4².", "Add the 5 loose bolts: 3 × 4² + 5.", "Evaluate it. 4² = 16. Then 3 × 16 = 48. Then 48 + 5 = 53 bolts."],
      q: "Evaluate 2 × 5² + 4.",
      a: "54",
    },
    render(body, api) {
      body.innerHTML = `<div style="font:600 .9rem 'Segoe UI'">Which expression matches the story?</div>
      <div class="choicebtns">
        <button class="choicebtn" data-q="ex" data-v="right" aria-pressed="false">4 × 3² + 5</button>
        <button class="choicebtn" data-q="ex" data-v="sq" aria-pressed="false">(4 × 3)² + 5</button>
        <button class="choicebtn" data-q="ex" data-v="dbl" aria-pressed="false">4 × 3 × 2 + 5</button>
        <button class="choicebtn" data-q="ex" data-v="sum" aria-pressed="false">4 + 3² + 5</button></div>
      <div style="${ROW};margin-top:6px"><span style="${LBL}">Bolts:</span><input class="numin" id="a" inputmode="numeric" aria-label="number of bolts"></div>`;
      const picks = wirePicks(body, api);
      api.onCheck(() => {
        if (!picks.ex) return api.fail("Pick an expression first. Then find how many bolts there are.");
        if (picks.ex !== "right") {
          if (picks.ex === "sq")
            return api.fail(
              "These parentheses square the 4 crates too. The story squares only the 3.",
            );
          if (picks.ex === "dbl")
            return api.fail(
              "3² is not 3 × 2. The exponent 2 means 3 × 3.",
            );
          return api.fail(
            "You added the crates. There are 4 equal groups of 3² bolts. What do you do with equal groups?",
          );
        }
        const A = body.querySelector("#a"),
          a = parseFloat(A.value);
        if (a === 41) {
          A.className = "numin ok";
          return api.pass(
            "Yes! 3² = 9. Then 4 × 9 = 36. Then 36 + 5 = 41 bolts. The lock clicks, and a hidden door opens!",
          );
        }
        A.className = "numin no";
        if (a === 149)
          return api.fail(
            "You did 4 × 3 = 12, then squared it. Square only the 3. Then multiply by 4. Then add 5.",
          );
        if (a === 29) return api.fail("You used 3 × 2 = 6 for 3². But 3² means 3 × 3. Try again.");
        api.fail("Not yet. Do the exponent first. Then multiply by 4. Then add the 5 loose bolts.");
      });
    },
  },
  g3: {
    title: "Gate 3 · Two Price Tags",
    icon: "#sig-table",
    prompt: "There are two price tags. Tag one: <i>\"5 friends share 2 boxes of gems and 6 loose gems equally. Each box has 3³ gems.\"</i> Tag two: <i>\"There are 3 square gardens. Each has 5 tiles on every side. In all, 7 tiles are broken. How many are good?\"</i>",
    hints: ["Think: On tag one, what do the friends share: only the 6 loose gems, or all the gems? How can you show that?", "Try: Work inside the parentheses first: exponent, then multiply, then add. Then divide. For tag two, do the exponent, then multiply, then subtract."],
    worked: {
      steps: ["Andre tries this story: 5 friends share 3 bags of marbles and 6 loose marbles. Each bag has 2³ marbles. They share all of them, so use parentheses: (3 × 2³ + 6) ÷ 5.", "Work inside first. 2³ = 8. Then 3 × 8 = 24. Then 24 + 6 = 30.", "Now divide: 30 ÷ 5 = 6 marbles for each friend."],
      q: "Evaluate (2 × 2³ + 4) ÷ 5.",
      a: "4",
    },
    render(body, api) {
      body.innerHTML = `<div style="font:600 .9rem 'Segoe UI'">Which expression matches tag one?</div>
      <div class="choicebtns">
        <button class="choicebtn" data-q="ex" data-v="right" aria-pressed="false">(2 × 3³ + 6) ÷ 5</button>
        <button class="choicebtn" data-q="ex" data-v="nogroup" aria-pressed="false">2 × 3³ + 6 ÷ 5</button>
        <button class="choicebtn" data-q="ex" data-v="cube" aria-pressed="false">((2 × 3)³ + 6) ÷ 5</button>
        <button class="choicebtn" data-q="ex" data-v="sq" aria-pressed="false">(2 × 3 × 3 + 6) ÷ 5</button></div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:6px">
      <div style="${ROW}"><span style="${LBL}">Gems each:</span><input class="numin" id="a" inputmode="decimal" aria-label="gems each friend gets"></div>
      <div style="${ROW}"><span style="${LBL}">Tag two: 3 × 5² − 7 =</span><input class="numin" id="b" inputmode="numeric" aria-label="value of 3 times 5 squared minus 7"></div></div>`;
      const picks = wirePicks(body, api);
      api.onCheck(() => {
        if (!picks.ex) return api.fail("Pick the expression for tag one first.");
        if (picks.ex !== "right") {
          if (picks.ex === "nogroup")
            return api.fail(
              "With no parentheses, only the 6 loose gems are divided. The friends share all the gems.",
            );
          if (picks.ex === "cube")
            return api.fail(
              "This cubes the 2 boxes too. The story cubes only the 3.",
            );
          return api.fail("3³ means three 3s: 3 × 3 × 3. This one has only two 3s.");
        }
        const A = body.querySelector("#a"),
          a = parseFloat(A.value);
        A.className = "numin " + (a === 12 ? "ok" : "no");
        if (a !== 12) {
          if (a === 60)
            return api.fail("60 is all the gems. Now share them with 5 friends.");
          if (a === 55.2)
            return api.fail(
              "You divided only the 6 loose gems. Finish the parentheses first. Then divide the total by 5.",
            );
          return api.fail("Not yet. Work inside first: 3³ = 27, then 2 × 27, then add 6. Then divide by 5.");
        }
        const B = body.querySelector("#b"),
          b = parseFloat(B.value);
        B.className = "numin " + (b === 68 ? "ok" : "no");
        if (b !== 68) {
          if (b === 218)
            return api.fail(
              "You did 3 × 5 = 15, then squared it. Only the 5 is squared. Find 5² first.",
            );
          if (b === 23) return api.fail("You used 5 × 2 = 10 for 5². But 5² means 5 × 5.");
          return api.fail("Not yet. Do 5² first. Then multiply by 3. Then subtract 7.");
        }
        api.pass(
          "Yes! Each friend gets 60 ÷ 5 = 12 gems. There are 75 − 7 = 68 good tiles. The shop's back door opens, and there is the last lock!",
        );
      });
    },
  },
  boss: {
    title: "BOSS GATE · Open the Last Lock",
    icon: "#sig-boss",
    prompt: "This is the last lock. It has three parts. Use the order of operations, not left to right!",
    hints: ["Think: What do the parentheses tell you to do first? In Lock 3, which number is squared?", "Try: Lock 1: finish the parentheses, then divide. Lock 2: do the exponent, then multiply three times, then add. Lock 3: add inside, square that number, then subtract."],
    worked: {
      steps: ["Try (2 × 3² + 2) ÷ 4. Work inside the parentheses. Exponent first: 3² = 9.", "Then 2 × 9 = 18, and 18 + 2 = 20. Now divide: 20 ÷ 4 = 5.", "With no parentheses, you divide only the 2: 18 + 2 ÷ 4 = 18.5. That is a different answer."],
      q: "Evaluate (3 × 2² + 4) ÷ 2.",
      a: "8",
    },
    render(body, api) {
      body.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      <div style="${ROW}"><b style="font:900 .75rem 'Arial Black'">LOCK 1</b><span style="font:600 .88rem 'Segoe UI'">(5 × 2² + 4) ÷ 8 =</span><input class="numin" id="L1" inputmode="numeric" aria-label="value of 5 times 2 squared plus 4, all divided by 8"></div>
      <div style="${ROW}"><b style="font:900 .75rem 'Arial Black'">LOCK 2</b><span style="font:600 .88rem 'Segoe UI'">3 × 12 + 2 × 25 + 5 × 2³ =</span><input class="numin" id="L2" inputmode="numeric" aria-label="value of 3 times 12 plus 2 times 25 plus 5 times 2 cubed"></div>
      <div style="${ROW}"><b style="font:900 .75rem 'Arial Black'">LOCK 3</b><span style="font:600 .88rem 'Segoe UI'">GLITCH writes "(4 + 1)² − 3 = 2." That is wrong. (4 + 1)² − 3 =</span><input class="numin" id="L3" inputmode="numeric" aria-label="value of the quantity 4 plus 1 squared, minus 3"></div></div>`;
      api.onCheck(() => {
        const e1 = body.querySelector("#L1"),
          v1 = parseFloat(e1.value);
        e1.className = "numin " + (v1 === 3 ? "ok" : "no");
        if (v1 !== 3) {
          if (v1 === 20.5)
            return api.fail(
              "Lock 1 is still shut. You divided only the 4 by 8. Finish everything in the parentheses first. Then divide by 8.",
            );
          if (v1 === 13)
            return api.fail(
              "Lock 1 is still shut. You did 5 × 2 = 10, then squared it. Only the 2 is squared. Find 2² first.",
            );
          return api.fail(
            "Lock 1 is still shut. Work inside the parentheses: exponent, then multiply, then add. Then divide by 8.",
          );
        }
        const e2 = body.querySelector("#L2"),
          v2 = parseFloat(e2.value);
        e2.className = "numin " + (v2 === 126 ? "ok" : "no");
        if (v2 !== 126) {
          if (v2 === 5 * 8)
            return api.fail(
              "Lock 2 is still shut. 40 is only the last part, 5 × 2³. Add all three parts.",
            );
          return api.fail(
            "Lock 2 is still shut. First find 2³ = 8. Then multiply three times: 3 × 12, 2 × 25, and 5 × 8. Then add.",
          );
        }
        const e3 = body.querySelector("#L3"),
          v3 = parseFloat(e3.value);
        e3.className = "numin " + (v3 === 22 ? "ok" : "no");
        if (v3 !== 22) {
          if (v3 === 2)
            return api.fail(
              "Lock 3 is still shut. GLITCH squared only the 1. Add 4 + 1 first. Then square that number.",
            );
          if (v3 === 7)
            return api.fail(
              "Lock 3 is still shut. You did 5 × 2. Squared means 5 × 5.",
            );
          return api.fail(
            "Lock 3 is still shut. Add 4 + 1 first. Then square that number. Then subtract 3.",
          );
        }
        api.pass(
          "ALL LOCKS OPEN! 24 ÷ 8 = 3. 36 + 50 + 40 = 126. 25 − 3 = 22. GLITCH says, \"Left to right... is wrong?\" Pizza time!",
        );
      });
    },
  },
};

const TEACHER = {
  suggested:
    "Use during or after lesson 6-4 (Write and Evaluate Numerical Expressions with Exponents) as a single focused read. Whole-class on a projector, pairs on devices, or independent practice. The book covers only this lesson: the order of operations with exponents and grouping symbols, and writing a numerical expression from a situation (including a power, and a shared total in grouping symbols). Exponent meaning belongs to lesson 6-3 (The Power Dial); expressions with letters belong to lesson 6-5. Progress saves on the device.",
  standards: [
    [
      "6.AT.5",
      "Write and evaluate numerical expressions involving whole-number exponents",
      "Gate 1, Gate 2, Gate 3, Boss",
    ],
    [
      "6.AT.6c",
      "Evaluate expressions at specific values, including expressions that arise from real-world problems",
      "Gate 2, Gate 3, Boss",
    ],
  ],
  answers: [
    [
      "Gate 1",
      "6 + 3 × 2² = 18 (trap 36: added 6 + 3 first). (6 + 3) × 2² = 36 (traps: 18 ignored the parentheses; 324 squared 9 × 2).",
    ],
    [
      "Gate 2",
      "4 crates with 3² bolts each and 5 loose bolts → 4 × 3² + 5 (distractors: (4 × 3)² + 5, 4 × 3 × 2 + 5, 4 + 3² + 5); value 4 × 9 + 5 = 41 (traps: 149 = (4 × 3)² + 5; 29 = 4 × 3 × 2 + 5).",
    ],
    [
      "Gate 3",
      "5 friends share 2 boxes of 3³ gems and 6 loose gems → (2 × 3³ + 6) ÷ 5 (distractors: 2 × 3³ + 6 ÷ 5, ((2 × 3)³ + 6) ÷ 5, (2 × 3 × 3 + 6) ÷ 5); value 60 ÷ 5 = 12 (traps: 60 forgot to share; 55.2 shares only the 6). 3 × 5² − 7 = 68 (traps: 218 = (3 × 5)² − 7; 23 treats 5² as 5 × 2).",
    ],
    [
      "Boss",
      "Lock 1: (5 × 2² + 4) ÷ 8 = 24 ÷ 8 = 3 (traps: 20.5 ignores the parentheses; 13 squares 5 × 2). Lock 2: 3 × 12 + 2 × 25 + 5 × 2³ = 36 + 50 + 40 = 126. Lock 3: (4 + 1)² − 3 = 22 (traps: 2 squares only the 1; 7 treats 5² as 5 × 2).",
    ],
  ],
};

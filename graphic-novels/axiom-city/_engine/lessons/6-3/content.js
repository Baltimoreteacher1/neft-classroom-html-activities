const VOLUME = {
  num: 6031,
  slug: "l63",
  title: "The Power Dial",
  unit: "Lesson 6-3 · Exponents",
  accent: "#F2C15B",
  nextTeaser: "LESSON 6-4: THE ORDER LOCK",
};

const BADGES = [
  { id: "g1", icon: "#sig-pow", label: "Power Reader: Base &amp; Exponent" },
  { id: "g2", icon: "#sig-tile", label: "Power Solver: Squared &amp; Cubed" },
  { id: "g3", icon: "#sig-graph", label: "Power Grower: Doubling &amp; Powers of Ten" },
  { id: "boss", icon: "#sig-boss", label: "Dial Turner: Boss Gate" },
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
  /* p1 — title + the problem */
  {
    ch: "Lesson 6-3 · The Power Dial",
    html: `
  <div style="text-align:center;margin-top:8px"><div class="kicker">EduWonderLab Presents</div>
  <h2 class="splashtitle" style="margin:8px 0">THE POWER <em>DIAL</em></h2>
  <div class="caption" style="display:inline-block">Lesson 6-3: exponents. Solve four gates to open the giant dial and get out!</div></div>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p1-ring")}
      <div class="sfx" style="top:8px;left:14px">SKRRT!</div>
      <div class="gn-sign gn-key gn-scrawl" data-gn-skip style="left:76%;top:44%">3⁴ = 12!!</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p1-dev")}
      <div class="balloon" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">MATEO</span>The door shut behind us! This giant dial is the only way out. And tonight is pizza night!</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p1-theo")}
      <div class="balloon tail-r" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">ANDRE</span>GLITCH wrote 3⁴ = 12 on the dial. That's wrong, and a light went out! We need every light.</div>
    </div>
    <div class="caption">GLITCH is a messy little monster. It loves wrong answers.</div>
    <div class="caption">The dial shows <b>powers</b>, like 3⁴ and 7³. A right answer turns a light on. If all the lights go out, the crew is stuck!</div>
  </div>`,
  },

  /* p2 — lesson: reading a power */
  {
    ch: "Chapter 1 · Reading Powers",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p2-board")}
      <div class="caption loc">Andre writes a power. Mateo holds the light.</div>
      <div class="gn-sign gn-key gn-chalk" data-gn-skip style="left:65%;top:44%">3⁴ = 3 × 3 × 3 × 3<br>= 81</div>
      <div class="balloon" style="bottom:8px;left:28%;max-width:36%;--tx:12px"><span class="who">ANDRE</span>In 3⁴, the big 3 is the base. The small 4 is the exponent. So we multiply four 3s.</div>
    </div>
    <div class="panel gn-panel gn-third">${globalThis.ART("p2-glitch")}
      <div class="balloon" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">GLITCH</span>WRONG! 3 times 4 is TWELVE! Small number, easy job. I am SO smart!</div>
    </div>
    <div class="panel gn-panel gn-two-thirds">${globalThis.ART("p2-vex")}
      <div class="balloon vex gn-side" style="top:6px;left:6px;max-width:72%"><span class="who">VEX</span>No, GLITCH. The <b>base</b> is the number we multiply. The <b>exponent</b> tells how many times we write the base.</div>
    </div>
    <div class="caption">Write all the 3s: 3 × 3 × 3 × 3. This is the <b>expanded form</b>. It shows <b>repeated multiplication</b>.</div>
    <div class="caption">Multiply one step at a time: 3 × 3 = 9. Then 9 × 3 = 27. Then 27 × 3 = 81. So 3⁴ = 81, not 12.</div>
    <div class="caption">We say 3⁴ as "three to the fourth power."</div>
  </div>`,
  },

  /* p3 — GATE g1 */
  {
    ch: "Chapter 1 · Reader Gate",
    gate: "g1",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p4-dev")}
      <div class="balloon" style="top:6px;right:6px;max-width:66%;--tx:10px"><span class="who">MATEO</span>Two lights are out, reader! Find the exponent in one power. Then write the other power. Think of the pizza!</div>
    </div>
  </div>`,
  },

  /* p4 — lesson: evaluating, squared, cubed */
  {
    ch: "Chapter 2 · Squares and Cubes",
    html: `
  <div class="kicker">Chapter Two</div><h2 class="splashtitle">SQUARES &amp; <em>CUBES</em></h2>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p3-tiles")}
      <div class="caption loc">The dial turns a little. Layla sees a square tile and a big box.</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p3-zara")}
      <div class="balloon" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">LAYLA</span>A square has 5 rows of 5 tiles. That's 5 × 5 = 25. So we call 5² "five squared."</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p3-maya")}
      <div class="balloon tail-r" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">KEIKO</span>The box is 3 by 3 by 3 blocks. 3 × 3 × 3 = 27. We call 3³ "three cubed."</div>
    </div>
    <div class="caption"><b>Evaluate</b> means find the value. <b>Squared</b> means the exponent is 2. <b>Cubed</b> means the exponent is 3.</div>
    <div class="caption">Here is 3³ in steps: 3 × 3 = 9. Then 9 × 3 = 27.</div>
  </div>`,
  },

  /* p5 — GATE g2 */
  {
    ch: "Chapter 2 · Reader Gate",
    gate: "g2",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p2-vex")}
      <div class="balloon vex gn-side" style="top:6px;left:6px;max-width:60%"><span class="who">VEX</span>Three lights need three answers. GLITCH is running to the dial with chalk! Quick, reader, multiply!</div>
    </div>
  </div>`,
  },

  /* p6 — lesson: powers that grow, powers of ten */
  {
    ch: "Chapter 3 · Growing Fast",
    html: `
  <div class="kicker">Chapter Three</div><h2 class="splashtitle">GROWING <em>FAST</em></h2>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p6-crystal")}
      <div class="caption loc">GLITCH bumps a crystal. It starts to split! Every hour, each crystal becomes two.</div>
      <div class="gn-sign gn-key gn-chalk" data-gn-skip style="left:62%;top:40%">1 → 2 → 4 → 8 → 16<br>= 2⁴ after 4 hours</div>
    </div>
    <div class="caption">Start with 1 crystal. After 4 hours, it has doubled 4 times: 2 × 2 × 2 × 2 = 2⁴ = 16 crystals.</div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p6-nest")}
      <div class="caption" style="max-width:none">Think of 3 treasure chests. Each chest has 3 boxes. Each box has 3 gems. 3 × 3 × 3 = 3³ = 27 gems.</div>
    </div>
    <div class="panel gn-panel gn-half">${globalThis.ART("p3-zara")}
      <div class="balloon tail-r" style="top:6px;left:6px;right:6px;max-width:none;--tx:46%"><span class="who">LAYLA</span>Tens are easy! 10² = 100 has two zeros. 10³ = 1,000 has three. Look at the exponent!</div>
    </div>
    <div class="caption">A <b>power of 10</b> is a 1 with zeros after it. The exponent tells how many zeros.</div>
    <div class="caption">An exponent of 1 means we write the base one time. So 7¹ = 7.</div>
  </div>`,
  },

  /* p7 — GATE g3 */
  {
    ch: "Chapter 3 · Reader Gate",
    gate: "g3",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p4-dev")}
      <div class="balloon" style="top:6px;right:6px;max-width:66%;--tx:10px"><span class="who">MATEO</span>Count the crystals, reader! Count the gems too. If crystals fill this room, we'll never get pizza!</div>
    </div>
  </div>`,
  },

  /* p8 — glitch counterattack: the swap */
  {
    ch: "Chapter 3 · The Swap",
    html: `
  <div class="kicker">Chapter Three</div><h2 class="splashtitle">THE <em>SWAP</em></h2>
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p4-swap")}
      <div class="caption loc">GLITCH pulls two signs off the dial and trades them. The dial spins too fast!</div>
      <div class="balloon" style="top:8px;left:6px;max-width:42%;--tx:30px"><span class="who">GLITCH</span>2⁵ and 5² have the same two numbers! So they have the SAME answer! I am a genius!</div>
    </div>
    <div class="caption">Can you trade the base and the exponent? The dial will not stop until someone finds out.</div>
  </div>`,
  },

  /* p9 — BOSS */
  {
    ch: "Boss Gate · Turn the Dial",
    gate: "boss",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel">${globalThis.ART("p4-vex")}
      <div class="balloon vex gn-side" style="top:6px;right:6px;max-width:62%"><span class="who">VEX</span>BOSS GATE! Three locks. Right answers stop the dial. Wrong answers mean we live here. And there is no pizza here!</div>
    </div>
  </div>`,
  },

  /* p10 — victory + link onward */
  {
    ch: "Chapter 4 · The Dial Turns",
    html: `
  <div class="gn-comic">
    <div class="panel gn-panel panel3d">${globalThis.ART("p5-turn")}
      <div class="sfx" style="top:8px;left:14px">KRRRUNNK!</div>
    </div>
    <div class="caption" style="text-align:center">The dial opens! Gold light fills the room. But the stairs lead to one more lock. The pizza has to wait.</div>
    <div class="caption" style="text-align:center"><b>NEXT: ${VOLUME.nextTeaser}.</b><br> <a href="/graphic-novels/axiom-city/episodes/axiom-city-l6-4-the-order-lock.html">Read The Order Lock (Lesson 6-4)</a>.<br> <a href="/graphic-novels/axiom-city/episodes/axiom-city-u6-e2-the-power-ring.html">Read the full Power Ring episode (Lessons 6-3, 6-4 and 6-5)</a>.</div>
  </div>`,
  },

  /* p11 — journal */
  {
    ch: "End Matter · Ada Vex's Journal",
    html: `
  <h2 class="splashtitle" style="font-size:1.4rem">ADA VEX'S <em>JOURNAL</em></h2>
  <div class="journal"><h4>Lesson 6-3: what we learned</h4>
    <div class="jrow"><b>Power.</b><span>A power has a base and an exponent. The base is the number we multiply. The exponent tells how many times we write it. 3⁴ = 3 × 3 × 3 × 3 = 81.</span></div>
    <div class="jrow"><b>Expanded form.</b><span>Write the base again and again, with × between: 7³ = 7 × 7 × 7. This is repeated multiplication.</span></div>
    <div class="jrow"><b>Squared &amp; cubed.</b><span>Squared means the exponent is 2. Cubed means the exponent is 3. 5² = 25 and 3³ = 27.</span></div>
    <div class="jrow"><b>Powers that grow.</b><span>Start with 1 and double it 6 times: 2⁶ = 64. 5 chests, 5 boxes in each, 5 gems in each box: 5³ = 125. The exponent of 10 tells how many zeros: 10⁴ = 10,000.</span></div>
    <div class="jrow"><b>Do not trade them.</b><span>2⁵ = 32, but 5² = 25. If you trade the base and the exponent, you get a different power.</span></div>
  </div>
  <div class="caption">"The small number has a big job. It counts how many times to write the base." — A.V.</div>`,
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
    <p style="font:600 .9rem Georgia,serif">completed <b>Lesson 6-3: The Power Dial</b> and can read, write, and evaluate powers.</p>
    <div class="certbadges" id="certBadges"></div>
    <button class="gatecheck" id="printCert" style="align-self:center">PRINT CERTIFICATE</button>
  </div>
  <div class="caption" style="text-align:center">Next is Lesson 6-4: The Order Lock.</div>`,
  },
];

const GATES = {
  g1: {
    title: "Gate 1 · Read the Dial",
    icon: "#sig-pow",
    prompt: "Two lights are out. The first one shows <b>4⁵</b>. The second one shows <b>7 × 7 × 7</b>. Answer both questions.",
    hints: ["Think: A power has a big number and a small number. Which one do we multiply? Which one tells how many times we write it?", "Try: For the 7s, write the number that repeats. Then count how many times you see it. Write that count as the small number."],
    worked: {
      steps: ["Look at 3⁴. The 3 is the base. The small 4 is the exponent.", "The exponent tells us to write four 3s: 3 × 3 × 3 × 3. This is the expanded form.", "You can go back too. Four 3s multiplied together is 3⁴."],
      q: "Write 5 × 5 × 5 × 5 as a power. What is the exponent?",
      a: "4",
    },
    render(body, api) {
      body.innerHTML = `<div style="font:600 .9rem 'Segoe UI'">In <b>4⁵</b>, which number is the <b>exponent</b>?</div>
      <div class="choicebtns">
        <button class="choicebtn" data-q="exp" data-v="4" aria-pressed="false">4</button>
        <button class="choicebtn" data-q="exp" data-v="5" aria-pressed="false">5</button>
        <button class="choicebtn" data-q="exp" data-v="20" aria-pressed="false">20</button>
        <button class="choicebtn" data-q="exp" data-v="9" aria-pressed="false">9</button></div>
      <div style="font:600 .9rem 'Segoe UI';margin-top:8px">Which power says <b>7 × 7 × 7</b>?</div>
      <div class="choicebtns">
        <button class="choicebtn" data-q="pow" data-v="right" aria-pressed="false">7³</button>
        <button class="choicebtn" data-q="pow" data-v="swap" aria-pressed="false">3⁷</button>
        <button class="choicebtn" data-q="pow" data-v="times" aria-pressed="false">7 × 3</button>
        <button class="choicebtn" data-q="pow" data-v="count" aria-pressed="false">7²</button></div>`;
      const picks = wirePicks(body, api);
      api.onCheck(() => {
        if (!picks.exp || !picks.pow)
          return api.fail("Answer both questions. Pick the exponent. Then pick the power.");
        if (picks.exp !== "5") {
          if (picks.exp === "4")
            return api.fail(
              "4 is the base. It is the number we multiply. The exponent is the small number.",
            );
          if (picks.exp === "20")
            return api.fail(
              "20 is 4 × 5. That's GLITCH's mistake! The exponent is a number you can see in 4⁵. It is small and high.",
            );
          return api.fail(
            "9 is 4 + 5. We do not add here. Look for the small number in 4⁵.",
          );
        }
        if (picks.pow !== "right") {
          if (picks.pow === "swap")
            return api.fail(
              "3⁷ means seven 3s. Which number repeats here? That number is the base.",
            );
          if (picks.pow === "times")
            return api.fail(
              "7 × 3 = 21. That's GLITCH's mistake! Here, 7 is multiplied by itself. Use an exponent to count the 7s.",
            );
          return api.fail("7² means only two 7s. Count the 7s again.");
        }
        api.pass(
          "Yes! In 4⁵, the exponent is 5. And 7 × 7 × 7 = 7³. Two lights come back on! The dial turns one click.",
        );
      });
    },
  },
  g2: {
    title: "Gate 2 · Light the Dial",
    icon: "#sig-tile",
    prompt: "Three lights are out. Find the value of <b>2⁵</b>, <b>six squared</b> (6²), and <b>four cubed</b> (4³).",
    hints: ["Think: What number do you multiply? How many times do you write it?", "Try: Write the expanded form first. Multiply the first two numbers. Then multiply that answer by the next number. Keep going to the end."],
    worked: {
      steps: ["Mateo tries 2⁴. The base is 2, and the exponent is 4. Write four 2s: 2 × 2 × 2 × 2.", "Multiply one step at a time: 2 × 2 = 4. Then 4 × 2 = 8. Then 8 × 2 = 16.", "So 2⁴ = 16. GLITCH says 2 × 4 = 8. That is wrong."],
      q: "What is 7²?",
      a: "49",
    },
    render(body, api) {
      body.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      <div style="${ROW}"><span style="${LBL}">2⁵ =</span><input class="numin" id="a" inputmode="numeric" aria-label="value of 2 to the 5th power"></div>
      <div style="${ROW}"><span style="${LBL}">6² =</span><input class="numin" id="b" inputmode="numeric" aria-label="value of 6 squared"></div>
      <div style="${ROW}"><span style="${LBL}">4³ =</span><input class="numin" id="c" inputmode="numeric" aria-label="value of 4 cubed"></div></div>`;
      api.onCheck(() => {
        const A = body.querySelector("#a"),
          B = body.querySelector("#b"),
          C = body.querySelector("#c");
        const a = parseFloat(A.value),
          b = parseFloat(B.value),
          c = parseFloat(C.value);
        A.className = "numin " + (a === 32 ? "ok" : "no");
        B.className = "numin " + (b === 36 ? "ok" : "no");
        C.className = "numin " + (c === 64 ? "ok" : "no");
        if (a !== 32) {
          if (a === 10)
            return api.fail(
              "10 is 2 × 5. That's GLITCH's mistake! 2⁵ means five 2s: 2 × 2 × 2 × 2 × 2.",
            );
          if (a === 25)
            return api.fail(
              "25 is 5². You traded the base and the exponent. In 2⁵, the base is 2.",
            );
          return api.fail(
            "The first light is still off. Write five 2s with × between them. Multiply one step at a time.",
          );
        }
        if (b !== 36) {
          if (b === 12)
            return api.fail("12 is 6 × 2. Squared means we write 6 two times: 6 × 6.");
          return api.fail("The second light is still off. Six squared is 6 × 6.");
        }
        if (c !== 64) {
          if (c === 12)
            return api.fail(
              "12 is 4 × 3. Cubed means we write 4 three times: 4 × 4 × 4.",
            );
          if (c === 81)
            return api.fail(
              "81 is 3⁴. You traded the base and the exponent. Four cubed is 4 × 4 × 4.",
            );
          return api.fail(
            "The third light is still off. Four cubed is 4 × 4 × 4. First do 4 × 4. Then multiply by 4 again.",
          );
        }
        api.pass(
          "Yes! 2⁵ = 32, 6² = 36, and 4³ = 64. Three lights turn gold! GLITCH runs away and bumps into a crystal. Oh no.",
        );
      });
    },
  },
  g3: {
    title: "Gate 3 · Grow the Crystals",
    icon: "#sig-graph",
    prompt: "One crystal doubles every hour for <b>6 hours</b>. How many crystals are there? Next, there are <b>5 chests</b>. Each chest has <b>5 boxes</b>. Each box has <b>5 gems</b>. Last, find <b>10⁴</b>.",
    hints: ["Think: To double means to multiply by 2. How many times do the crystals double? How many times do you see 5 in the gem story?", "Try: Write the expanded form. Multiply one step at a time. For a power of 10, write 1. Then use the exponent to count the zeros."],
    worked: {
      steps: ["A pile starts with 1 stone. It triples every night for 3 nights. To triple means to multiply by 3.", "Multiply by 3 three times: 1 × 3 × 3 × 3. That is 3³.", "3 × 3 = 9. Then 9 × 3 = 27. After 3 nights, there are 27 stones."],
      q: "A pile starts with 1 stone. It triples every night for 4 nights. What is 3⁴?",
      a: "81",
    },
    render(body, api) {
      body.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      <div style="${ROW}"><span style="${LBL}">Crystals after 6 hours: 2⁶ =</span><input class="numin" id="a" inputmode="numeric" aria-label="value of 2 to the 6th power"></div>
      <div><div style="font:600 .9rem 'Segoe UI'">Which one counts all the gems?</div>
        <div class="choicebtns">
          <button class="choicebtn" data-q="gem" data-v="right" aria-pressed="false">5³</button>
          <button class="choicebtn" data-q="gem" data-v="swap" aria-pressed="false">3⁵</button>
          <button class="choicebtn" data-q="gem" data-v="times" aria-pressed="false">5 × 3</button>
          <button class="choicebtn" data-q="gem" data-v="add" aria-pressed="false">5 + 5 + 5</button></div></div>
      <div style="${ROW}"><span style="${LBL}">10⁴ =</span><input class="numin" id="c" inputmode="numeric" aria-label="value of 10 to the 4th power"></div></div>`;
      const picks = wirePicks(body, api);
      const num = (el) => Number(el.value.replace(/[,\s]/g, "")) || NaN;
      api.onCheck(() => {
        const A = body.querySelector("#a"),
          C = body.querySelector("#c");
        const a = num(A),
          c = num(C);
        A.className = "numin " + (a === 64 ? "ok" : "no");
        if (a !== 64) {
          if (a === 12)
            return api.fail(
              "12 is 2 × 6. That's GLITCH's mistake! The crystals double 6 times. Write six 2s: 2 × 2 × 2 × 2 × 2 × 2.",
            );
          if (a === 36)
            return api.fail("36 is 6². You traded the base and the exponent. The crystals double, so the base is 2.");
          if (a === 32)
            return api.fail("32 is 2⁵. That is only 5 hours. Double one more time.");
          return api.fail("Not yet. Start with 1 and double it 6 times: 2, 4, 8, 16, and keep going.");
        }
        if (!picks.gem) return api.fail("Now pick the power that counts the gems.");
        if (picks.gem !== "right") {
          if (picks.gem === "swap")
            return api.fail(
              "3⁵ means five 3s. Which number repeats in the gem story?",
            );
          if (picks.gem === "times")
            return api.fail(
              "5 × 3 is only 15. That's GLITCH's mistake! The story says 5 chests, 5 boxes in each, and 5 gems in each. Multiply all three.",
            );
          return api.fail(
            "Do not add here. One chest has 5 boxes, and every box has 5 gems. That is 5 × 5 gems in one chest.",
          );
        }
        C.className = "numin " + (c === 10000 ? "ok" : "no");
        if (c !== 10000) {
          if (c === 40) return api.fail("40 is 10 × 4. But 10⁴ means four 10s multiplied together.");
          if (c === 1000)
            return api.fail("1,000 is 10³. It has three zeros. Look at the exponent in 10⁴.");
          return api.fail("Not yet. Write 1. Then look at the exponent. How many zeros do you need?");
        }
        api.pass(
          "Yes! 64 crystals, 5³ = 125 gems, and 10⁴ = 10,000. The crystals stop growing! Now GLITCH is really angry.",
        );
      });
    },
  },
  boss: {
    title: "BOSS GATE · Turn the Dial",
    icon: "#sig-boss",
    prompt: "GLITCH traded the signs, and the dial is spinning. Open three locks to stop it.",
    hints: ["Think: 2⁵ means five 2s. What does 5² mean? Will they have the same value?", "Try: Write the expanded form for every power. Find the value of 2⁵ and 5² before you compare them."],
    worked: {
      steps: ["Which is greater, 3⁴ or 4³? Find both values first.", "3⁴ = 3 × 3 × 3 × 3 = 81. 4³ = 4 × 4 × 4 = 64.", "81 is greater than 64, so 3⁴ is greater. The numbers 3 and 4 are in both powers, but the values are different."],
      q: "What is 3⁴ − 4³?",
      a: "17",
    },
    render(body, api) {
      body.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      <div style="${ROW}"><b style="font:900 .75rem 'Arial Black'">LOCK 1</b><span style="font:600 .88rem 'Segoe UI'">6³ =</span><input class="numin" id="L1" inputmode="numeric" aria-label="value of 6 cubed"></div>
      <div><b style="font:900 .75rem 'Arial Black'">LOCK 2</b><div style="font:600 .88rem 'Segoe UI';margin:4px 0">GLITCH says 2⁵ and 5² are equal. Which is greater?</div>
        <div class="choicebtns">
          <button class="choicebtn" data-q="cmp" data-v="a" aria-pressed="false">2⁵ is greater</button>
          <button class="choicebtn" data-q="cmp" data-v="b" aria-pressed="false">5² is greater</button>
          <button class="choicebtn" data-q="cmp" data-v="eq" aria-pressed="false">They are equal</button></div></div>
      <div style="${ROW}"><b style="font:900 .75rem 'Arial Black'">LOCK 3</b><span style="font:600 .88rem 'Segoe UI'">GLITCH writes "8² = 16." That is wrong. 8² =</span><input class="numin" id="L3" inputmode="numeric" aria-label="value of 8 squared"></div></div>`;
      const picks = wirePicks(body, api);
      api.onCheck(() => {
        const e1 = body.querySelector("#L1"),
          v1 = parseFloat(e1.value);
        e1.className = "numin " + (v1 === 216 ? "ok" : "no");
        if (v1 !== 216) {
          if (v1 === 18)
            return api.fail(
              "Lock 1 is still shut. 18 is 6 × 3. That's GLITCH's mistake! Cubed means 6 × 6 × 6.",
            );
          if (v1 === 36)
            return api.fail("Lock 1 is still shut. 36 is 6 × 6. That is only two 6s. Multiply by 6 one more time.");
          return api.fail("Lock 1 is still shut. First do 6 × 6 = 36. Then do 36 × 6.");
        }
        if (!picks.cmp)
          return api.fail("Lock 2 is still shut. Find the value of both powers. Then pick the greater one.");
        if (picks.cmp !== "a") {
          if (picks.cmp === "eq")
            return api.fail(
              "Lock 2 is still shut. 2⁵ means five 2s. 5² means two 5s. Find both values. Are they the same?",
            );
          return api.fail(
            "Lock 2 is still shut. 5² = 5 × 5 = 25. Now find 2⁵. Write five 2s and multiply.",
          );
        }
        const e3 = body.querySelector("#L3"),
          v3 = parseFloat(e3.value);
        e3.className = "numin " + (v3 === 64 ? "ok" : "no");
        if (v3 !== 64) {
          if (v3 === 16)
            return api.fail(
              "Lock 3 is still shut. 16 is 8 × 2. That's GLITCH's mistake! Squared means 8 × 8.",
            );
          return api.fail("Lock 3 is still shut. Eight squared means 8 × 8.");
        }
        api.pass(
          "ALL LOCKS OPEN! 6³ = 216. 2⁵ = 32 is greater than 5² = 25. And 8² = 64. The dial stops spinning and opens!",
        );
      });
    },
  },
};

const TEACHER = {
  suggested:
    "Use during or after lesson 6-3 (Explore Numerical Expressions with Exponents) as a single focused read. Whole-class on a projector, pairs on devices, or independent practice. The book covers only this lesson: base, exponent, power, repeated multiplication, expanded form, squared and cubed, and powers in growth situations (doubling, groups of groups, powers of 10). Order of operations belongs to lesson 6-4 (The Order Lock). Progress saves on the device.",
  standards: [
    [
      "6.AT.5",
      "Write and evaluate numerical expressions involving whole-number exponents",
      "Gate 1, Gate 2, Gate 3, Boss",
    ],
  ],
  answers: [
    [
      "Gate 1",
      "The exponent of 4⁵ is 5 (traps: 4 is the base; 20 is 4 × 5; 9 is 4 + 5). 7 × 7 × 7 = 7³ (traps: 3⁷ swaps base and exponent; 7 × 3 is GLITCH's mistake; 7² is only two 7s).",
    ],
    [
      "Gate 2",
      "2⁵ = 32 (traps: 10 = 2 × 5; 25 = 5²). 6² = 36 (trap: 12 = 6 × 2). 4³ = 64 (traps: 12 = 4 × 3; 81 = 3⁴).",
    ],
    [
      "Gate 3",
      "2⁶ = 64 (traps: 12 = 2 × 6; 36 = 6²; 32 = 2⁵, one doubling short). 5 chests × 5 boxes × 5 gems = 5³ (distractors: 3⁵, 5 × 3, 5 + 5 + 5). 10⁴ = 10,000 (traps: 40 = 10 × 4; 1,000 = 10³).",
    ],
    [
      "Boss",
      "Lock 1: 6³ = 216 (traps: 18 = 6 × 3; 36 = 6²). Lock 2: 2⁵ = 32 is greater than 5² = 25. Lock 3: 8² = 64 (trap: 16 = 8 × 2).",
    ],
  ],
};

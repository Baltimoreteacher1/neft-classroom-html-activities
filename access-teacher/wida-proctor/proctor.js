// Teacher-only printable proctor pack for one WIDA practice cluster.
// Reads the same content files as the student lab (access-practice-lab/content/wida/<cluster>/)
// and prints what a teacher needs: administration script, timing, listening scripts, answer keys
// with rationales, and the Speaking and Writing rubrics. Nothing is stored or sent.
import { BASE, html, toHtml } from "/access-practice-lab/src/util.js";

const CLUSTERS = [
  ["K", "Kindergarten"],
  ["1", "Grade 1"],
  ["2-3", "Grades 2–3"],
  ["4-5", "Grades 4–5"],
  ["6-8", "Grades 6–8"],
];
const DOMAIN_TIME = {
  listening: "about 40 minutes",
  reading: "about 45 minutes",
  speaking: "about 35 minutes",
  writing: "about 60 minutes",
};
const RUBRIC = [
  [
    "Linguistic Complexity",
    ["Labels and single words.", "Short phrases and simple sentences.", "Connected simple sentences.", "Sentences with some detail and linking.", "Organized sentences and short paragraphs.", "Clear, organized text with varied structures."],
  ],
  [
    "Language Forms & Conventions",
    ["Little control; words stand alone.", "Uses common words with many errors.", "Uses simple patterns with errors that do not block meaning.", "Uses simple and some complex patterns; errors sometimes block meaning.", "Good control of grade-level patterns; minor errors.", "Consistent control; errors are rare and do not block meaning."],
  ],
  [
    "Vocabulary Usage",
    ["A few general words.", "Everyday words for familiar topics.", "Everyday and some content words.", "Content words for the topic, with some repetition.", "Precise content words and some academic language.", "Precise, varied academic and content vocabulary."],
  ],
];

const pack = document.getElementById("pack");
const picker = document.getElementById("cluster");
const q = new URLSearchParams(location.search);
let cluster = CLUSTERS.some(([id]) => id === q.get("cluster")) ? q.get("cluster") : "4-5";
picker.value = cluster;

const json = async (path) => {
  const r = await fetch(path, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
};

const optionText = (item) => (item.options || []).map((o) => o.text || o.label || o.emoji || o.id);

function answerText(item) {
  const ids = Array.isArray(item.answer) ? item.answer : [item.answer];
  const byId = new Map((item.options || []).map((o) => [o.id, o.text || o.label || o.id]));
  return ids.map((id) => byId.get(id) || id).join(" → ");
}

function scriptHTML(lines) {
  if (!lines?.length) return "";
  return html`<div class="pp-script">
    ${lines.map((line) => html`<p>${line}</p>`)}
  </div>`;
}

function itemHTML(item, index) {
  return html`<div class="pp-item">
    <p><strong>${index + 1}. ${item.stem}</strong>${item.targetLevel ? html` <span class="pp-meta">PL ${item.targetLevel}${item.keyUse ? ` · ${item.keyUse}` : ""}</span>` : ""}</p>
    ${
      (item.options || []).length
        ? html`<ol class="pp-options" type="A">
            ${optionText(item).map((t) => html`<li>${t}</li>`)}
          </ol>`
        : ""
    }
    <p class="pp-answer">Answer: ${answerText(item)}</p>
    ${item.rationale ? html`<p class="pp-why">Why: ${item.rationale}</p>` : ""}
  </div>`;
}

function routedDomain(label, data) {
  return html`<section>
    <h2>${label} — scripts and answer key</h2>
    <p class="pp-meta">${data.folders?.length || 0} folders. Print this section for the teacher only.</p>
    ${(data.folders || []).map(
      (f) => html`<article class="pp-folder">
        <h3>${f.theme}</h3>
        <p class="pp-meta">Stage ${f.stage} · ${f.level === "entry" ? "entry folder" : `folder ${f.level}`} · ${f.standard}${f.practice ? ` · ${f.practice}` : ""}</p>
        ${f.intro ? html`<p><strong>Say:</strong> ${f.intro}</p>` : ""}
        ${scriptHTML(f.script)}
        ${
          f.passage
            ? html`<div class="pp-passage">
                ${f.passage.title ? html`<h4>${f.passage.title}</h4>` : ""}
                ${(f.passage.paragraphs || []).map((p) => html`<p>${p}</p>`)}
              </div>`
            : ""
        }
        ${(f.items || []).map(itemHTML)}
      </article>`,
    )}
  </section>`;
}

function speakingSection(data) {
  const tasks = (data.folders || []).flatMap((f) => (f.tasks || []).map((t) => ({ ...t, theme: f.theme })));
  return html`<section>
    <h2>Speaking — prompts, look-fors and samples</h2>
    <p class="pp-meta">6 tasks. The student records on the device; nothing is uploaded. Rate with the rubric at the end.</p>
    ${tasks.map(
      (t) => html`<article class="pp-folder">
        <h3>${t.theme} · ${String(t.level || "").toUpperCase()}</h3>
        <p><strong>Model question:</strong> ${t.modelQuestion || "—"}</p>
        <p><strong>Student prompt:</strong> ${t.prompt}</p>
        <p class="pp-meta">Response time: ${t.responseSeconds || "—"} seconds · Key Language Use: ${t.keyUse || "—"}</p>
        <h4>Look for</h4>
        <ul>${(t.lookFor || []).map((x) => html`<li>${x}</li>`)}</ul>
        <h4>Sample answers</h4>
        <dl>${Object.entries(t.exemplars || {}).map(([lv, text]) => html`<dt>Level ${lv}</dt><dd>${text}</dd>`)}</dl>
      </article>`,
    )}
  </section>`;
}

function writingSection(data) {
  const list = [
    ...(data.tierA || []).map((t) => ({ ...t, band: "Tier A" })),
    ...(data.tierBC || []).map((t) => ({ ...t, band: "Tier B/C" })),
  ];
  return html`<section>
    <h2>Writing — prompts, planning and samples</h2>
    <p class="pp-meta">${list.length} tasks. Grades 1–3 write on the paper booklet; Grades 4–8 type.</p>
    ${list.map(
      (t) => html`<article class="pp-folder">
        <h3>${t.title} <span class="pp-meta">${t.band} · ${t.keyUse || ""}</span></h3>
        <p><strong>Directions:</strong> ${t.directions}</p>
        ${(t.stimulus || []).map((p) => html`<p>${p}</p>`)}
        ${t.picture?.alt ? html`<p class="pp-meta">Picture: ${t.picture.alt}</p>` : ""}
        <p><strong>Prompt:</strong> ${t.prompt}</p>
        ${(t.planning || []).length ? html`<h4>Planning</h4><ul>${t.planning.map((p) => html`<li>${p}</li>`)}</ul>` : ""}
        <h4>Sample answers</h4>
        <dl>${Object.entries(t.anchors || {}).map(([lv, text]) => html`<dt>Level ${lv}</dt><dd>${text}</dd>`)}</dl>
        ${(t.checklist || []).length ? html`<h4>Checklist</h4><ul>${t.checklist.map((c) => html`<li>${c}</li>`)}</ul>` : ""}
      </article>`,
    )}
  </section>`;
}

function rubricSection() {
  return html`<section>
    <h2>Speaking and Writing rubric · 3 criteria, 0–6</h2>
    <p class="pp-meta">
      Our own descriptors for the three WIDA scoring dimensions, written for classroom feedback. They are
      not the published WIDA rubric and do not give an ACCESS score.
    </p>
    <div class="pp-scroll" role="region" aria-label="Rubric table (scrolls sideways on small screens)" tabindex="0">
    <table class="pp-table pp-rubric">
      <thead><tr><th scope="col">Criterion</th><th scope="col">1 · Entering</th><th scope="col">3 · Developing</th><th scope="col">5 · Bridging</th><th scope="col">6 · Reaching</th></tr></thead>
      <tbody>
        ${RUBRIC.map(
          ([name, d]) => html`<tr><th scope="row">${name}</th><td>${d[0]}</td><td>${d[2]}</td><td>${d[4]}</td><td>${d[5]}</td></tr>`,
        )}
      </tbody>
    </table>
    </div>
    <p>Record one number per criterion, then the mean. Write one next step for the student.</p>
  </section>`;
}

function adminSection(form) {
  return html`<section>
    <h2>Administration</h2>
    <p><strong>${form.title}</strong> · ${(form.grades || []).join(", ")} · writing: ${form.writingMode || "—"}</p>
    <p class="pp-key">Teacher only. Do not copy or share this pack. Every item is original practice content, not the secure ACCESS test.</p>
    <table class="pp-table">
      <thead><tr><th scope="col">Domain</th><th scope="col">Time</th><th scope="col">What the teacher does</th></tr></thead>
      <tbody>
        <tr><td>Listening</td><td>${DOMAIN_TIME.listening}</td><td>Play each audio once. Read the script only if the student's plan allows it.</td></tr>
        <tr><td>Reading</td><td>${DOMAIN_TIME.reading}</td><td>No help with words or answers. The tools (highlighter, magnifier) stay on.</td></tr>
        <tr><td>Speaking</td><td>${DOMAIN_TIME.speaking}</td><td>Check the microphone, start the task, and do not prompt during the recording.</td></tr>
        <tr><td>Writing</td><td>${DOMAIN_TIME.writing}</td><td>Give the booklet or the keyboard. Read the directions one time.</td></tr>
      </tbody>
    </table>
    <p><strong>Say:</strong> “Today you will do a practice test. It looks like ACCESS. You can use the tools. If you are not sure, do your best. This is practice, not a real score.”</p>
    <p>Listen for a stopping point: the practice stops on its own when the student reaches the end of the route.</p>
  </section>`;
}

async function render() {
  const c = encodeURIComponent(cluster);
  const base = `${BASE}/content/wida/${c}`;
  document.title = `WIDA practice — Proctor pack — ${CLUSTERS.find(([id]) => id === cluster)?.[1] || cluster}`;
  if (cluster === "K") {
    pack.innerHTML = toHtml(html`${adminSection({ title: "Kindergarten ACCESS practice", grades: ["K"], writingMode: "paper" })}
      <section>
        <h2>Kindergarten kit</h2>
        <p>Kindergarten practice is one-on-one. Open the practice on the device, read each screen aloud, and tap what the child shows you.</p>
        <p><a href="${BASE}/wida-test/K/kinder">Open the Kindergarten practice</a> · <a href="${BASE}/wida-test/K/report">Open the report</a></p>
      </section>
      ${rubricSection()}`);
    return;
  }
  try {
    const [form, listening, reading, speaking, writing] = await Promise.all(
      ["form", "listening", "reading", "speaking", "writing"].map((f) => json(`${base}/${f}.json`)),
    );
    pack.innerHTML = toHtml(html`${adminSection(form)}
      ${routedDomain("Listening", listening)}
      ${routedDomain("Reading", reading)}
      ${speakingSection(speaking)}
      ${writingSection(writing)}
      ${rubricSection()}`);
  } catch {
    pack.innerHTML = toHtml(html`<p role="alert">The proctor pack could not load. Check the connection and try again.</p>`);
  }
}

picker.addEventListener("change", () => {
  cluster = picker.value;
  const url = new URL(location.href);
  url.searchParams.set("cluster", cluster);
  history.replaceState(null, "", url);
  render();
});
document.getElementById("print").addEventListener("click", () => window.print());
render();

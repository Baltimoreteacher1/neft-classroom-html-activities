/**
 * App Lab model for the App Pricing Engine mission (unit-6-b). Pure; no DOM, no eval.
 * Students invent a fictional app (name, colors, mascot, pixel icon) and price its features.
 * Prices are whole numbers, so every product, sum and greatest common factor is exact integer math.
 *
 * A feature is priced per user (a term with x, where x = number of users) or as a flat fee
 * (a constant). That one choice carries the unit's three ideas:
 *   combining like terms   3x + 4x + 6 + 2 = 7x + 8
 *   distributive property  n(3x + 4) = 3n·x + 4n
 *   greatest common factor 24 + 36 = 12(2 + 3)   and   6x + 18 = 6(x + 3)
 * Stored under `workbench.rules.app`; the rule editor ignores it and keeps it.
 */
export const MAX_FEATURES = 8;
export const MAX_IDEAS = 6;
export const ICON_SIZE = 8;
export const THEMES = [
  ["Teal", "#14907f"],
  ["Sunset", "#e8743b"],
  ["Berry", "#c2417c"],
  ["Grape", "#6b4bc4"],
  ["Ocean", "#1f6fb5"],
  ["Lime", "#6c9a1f"],
  ["Gold", "#d49a00"],
  ["Night", "#23324a"],
];
export const PIXELS = [
  ["Blank", "#ffffff"],
  ["Teal", "#14907f"],
  ["Orange", "#f08a3c"],
  ["Lime", "#9ccc3c"],
  ["Pink", "#ee5fa0"],
  ["Purple", "#7a4fd1"],
  ["Navy", "#1f3a5f"],
  ["Gold", "#f6c20a"],
];
export const MASCOTS = ["🦊", "🐙", "🦄", "🐲", "🐼", "🤖", "👾", "🚀", "🐸", "🦖", "🌵", "🍕", "🐝", "🐧", "🦋", "🔥"];
export const FEATURE_EMOJI = ["🎨", "🎵", "🎮", "⭐", "🧩", "🏆", "🎁", "🌈", "🔔", "💬", "📸", "🎧", "🛡️", "⚡", "🍿", "🪄", "🧠", "📅", "🌱", "💎"];
/**
 * App ideas the student can build. Each kit stocks the Price shop with matching features
 * ([emoji index, name, kind, price]) and offers names and pitches; theme and mascot are starting looks.
 * The stored concept is always the English key, so saves stay language-neutral.
 */
export const KITS = {
  "Study planner": { icon: "📚", es: "Planificador de estudio", blurb: "Plan homework, quizzes and goals.", blurbEs: "Planea tareas, exámenes y metas.", theme: 4, mascot: 4, names: ["Study Squad", "Brain Boost", "Goal Getter", "Quiz Quest"], pitches: ["Plan it. Learn it. Own it.", "Homework, handled.", "Study smarter with your crew."], features: [[8, "Smart reminders", "member", 2], [16, "Flashcard packs", "member", 4], [5, "Goal badges", "member", 1], [1, "Focus music", "member", 3], [17, "Calendar sync", "flat", 3], [12, "Homework vault", "flat", 5]] },
  "Garden tracker": { icon: "🌱", es: "Diario de jardín", blurb: "Track plants, water and sunshine.", blurbEs: "Sigue plantas, agua y sol.", theme: 5, mascot: 10, names: ["Sprout Spot", "Green Thumbs", "Bloom Buddy", "Seed Squad"], pitches: ["Watch your garden grow.", "Every plant gets a plan.", "Grow together."], features: [[8, "Plant alerts", "member", 2], [10, "Photo diary", "member", 3], [15, "Plant doctor", "member", 4], [3, "Garden badges", "member", 1], [18, "Seed swap", "flat", 4], [7, "Weather pack", "flat", 3]] },
  "Team organizer": { icon: "📅", es: "Organizador de equipo", blurb: "Run practices, chores and events.", blurbEs: "Organiza prácticas, tareas y eventos.", theme: 7, mascot: 5, names: ["Team Hub", "Crew Control", "Squad Planner", "Game Plan"], pitches: ["One plan for the whole team.", "No more missed practice.", "Everyone knows the plan."], features: [[9, "Group chat", "member", 2], [4, "Task board", "member", 3], [5, "Team badges", "member", 1], [1, "Cheer sounds", "member", 1], [17, "Shared calendar", "flat", 5], [12, "Safe mode", "flat", 6]] },
  "Pet care": { icon: "🐾", es: "Cuidado de mascotas", blurb: "Care for pets and share the fun.", blurbEs: "Cuida mascotas y comparte la diversión.", theme: 1, mascot: 13, names: ["Paw Pals", "Pet Posse", "Fur Friends", "Treat Tracker"], pitches: ["Happy pets, happy owners.", "Care for every critter.", "Paws up for fun."], features: [[8, "Feeding alerts", "member", 2], [10, "Pet photo album", "member", 3], [14, "Treat tracker", "member", 1], [15, "Trick lessons", "member", 4], [12, "Vet notes", "flat", 6], [3, "Pet badge", "flat", 2]] },
  "Music mixer": { icon: "🎧", es: "Mezclador de música", blurb: "Remix beats and share playlists.", blurbEs: "Remezcla ritmos y comparte listas.", theme: 3, mascot: 1, names: ["Beat Box", "Remix Rush", "Sound Squad", "Mix Master"], pitches: ["Make it. Mix it. Share it.", "Your beat, your crew.", "Turn it up together."], features: [[1, "Beat library", "member", 4], [11, "Remix pack", "member", 3], [15, "Sound effects", "member", 2], [13, "Studio mode", "flat", 8], [9, "Playlist share", "flat", 2], [5, "Gold record", "flat", 5]] },
  "Sneaker swap": { icon: "👟", es: "Intercambio de tenis", blurb: "Trade and show off kicks.", blurbEs: "Intercambia y presume tus tenis.", theme: 1, mascot: 15, names: ["Kick Swap", "Sole Mates", "Lace Up", "Shoe Crew"], pitches: ["Swap kicks, make friends.", "Fresh pairs for everyone.", "Step up your swap."], features: [[4, "Size matcher", "member", 2], [9, "Swap chat", "member", 1], [3, "Shine badges", "member", 2], [19, "Rare drops", "member", 5], [10, "Photo vault", "flat", 2], [12, "Trade protection", "flat", 6]] },
  "Game night": { icon: "🎮", es: "Noche de juegos", blurb: "Host games with friends.", blurbEs: "Organiza juegos con amigos.", theme: 2, mascot: 6, names: ["Game Night Go", "Party Pixel", "Level Up Lounge", "Controller Crew"], pitches: ["Game night, every night.", "Pick a game. Play together.", "Winning is better with friends."], features: [[2, "Party games", "member", 4], [0, "Avatar skins", "member", 3], [9, "Voice chat", "member", 2], [13, "Power-ups", "member", 5], [5, "Scoreboard", "flat", 3], [14, "Snack mode", "flat", 4]] },
  "Art studio": { icon: "🎨", es: "Estudio de arte", blurb: "Draw, color and show your art.", blurbEs: "Dibuja, colorea y muestra tu arte.", theme: 2, mascot: 2, names: ["Color Cove", "Doodle Den", "Brush Bash", "Sketch Squad"], pitches: ["Make something amazing.", "Your art, your gallery.", "Color outside the lines."], features: [[0, "Brush pack", "member", 3], [7, "Color magic", "member", 2], [3, "Sticker sheet", "member", 1], [19, "Gem frames", "member", 4], [10, "Gallery wall", "flat", 5], [16, "Studio guide", "flat", 6]] },
  "Space explorers": { icon: "🚀", es: "Exploradores del espacio", blurb: "Chart stars and plan missions.", blurbEs: "Traza estrellas y planea misiones.", theme: 7, mascot: 7, names: ["Star Scouts", "Orbit Pass", "Moon Mission", "Cosmic Crew"], pitches: ["Explore beyond the sky.", "Mission control for kids.", "To the stars, together."], features: [[7, "Star maps", "member", 3], [13, "Rocket skins", "member", 4], [9, "Alien chat", "member", 2], [19, "Moon rocks", "member", 5], [17, "Mission log", "flat", 4], [12, "Shield mode", "flat", 6]] },
};
export const CONCEPTS = Object.keys(KITS);
/** One-tap feature ideas: [emoji index, name, kind, price]. */
export const IDEAS = [
  [0, "Theme pack", "member", 3],
  [1, "Beat library", "member", 4],
  [3, "Star badges", "member", 2],
  [8, "Smart alerts", "member", 1],
  [12, "Safe mode", "flat", 6],
  [10, "Photo vault", "flat", 2],
  [14, "Snack mode", "flat", 4],
  [19, "Gem boost", "member", 5],
];
/** The kit for a concept, or a generic one when the student invents their own idea. */
export const kitFor = (concept) =>
  KITS[concept] || { icon: "💡", names: null, pitches: ["Prices that always add up.", "Built by me, for you.", "The app everyone wants."], features: IDEAS };
const SYMBOL = { member: "x", flat: "" };

const int = (v, lo, hi, d) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const text = (s, n) =>
  String(s ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .trim()
    .slice(0, n);

/** Validate stored data. Never throws; garbage becomes the starting state. */
export function cleanApp(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const seen = new Set();
  const features = [];
  for (const f of Array.isArray(r.features) ? r.features : []) {
    const id = int(f?.id, 1, 9999, 0);
    if (!id || seen.has(id) || features.length >= MAX_FEATURES) continue;
    seen.add(id);
    features.push({
      id,
      e: int(f.e, 0, FEATURE_EMOJI.length - 1, 0),
      name: text(f.name, 18),
      kind: f.kind === "flat" ? "flat" : "member",
      price: int(f.price, 0, 99, 1),
    });
  }
  const ref = (v) => (seen.has(Number(v)) ? Number(v) : null);
  const icon = typeof r.icon === "string" && /^[0-7]{64}$/.test(r.icon) ? r.icon : "0".repeat(64);
  return {
    name: text(r.name, 24),
    pitch: text(r.pitch, 70),
    concept: text(r.concept, 60),
    ideas: (Array.isArray(r.ideas) ? r.ideas : []).slice(0, MAX_IDEAS).map((i) => text(i, 60)),
    color: int(r.color, 0, THEMES.length - 1, 0),
    mascot: int(r.mascot, 0, MASCOTS.length - 1, 0),
    icon,
    mirror: r.mirror !== false,
    features,
    nextId: Math.max(int(r.nextId, 1, 9999, 1), ...features.map((f) => f.id + 1)),
    bundle: { a: ref(r.bundle?.a), b: ref(r.bundle?.b), n: int(r.bundle?.n, 2, 12, 3) },
    pack: {
      p: int(r.pack?.p, 1, 60, 24),
      q: int(r.pack?.q, 1, 60, 36),
      ea: int(r.pack?.ea, 0, FEATURE_EMOJI.length - 1, 0),
      eb: int(r.pack?.eb, 0, FEATURE_EMOJI.length - 1, 3),
      tries: int(r.pack?.tries, 1, 60, 2),
    },
    members: int(r.members, 1, 40, 10),
  };
}

/* ------------------------------------------------------------------ icon */
export const mirrorOf = (i) => Math.floor(i / ICON_SIZE) * ICON_SIZE + (ICON_SIZE - 1 - (i % ICON_SIZE));
export const paintedCount = (icon) => [...icon].filter((c) => c !== "0").length;
export function paint(icon, i, color, mirror) {
  const cells = [...icon];
  cells[i] = String(color);
  if (mirror) cells[mirrorOf(i)] = String(color);
  return cells.join("");
}
export const flipIcon = (icon) =>
  [...icon].map((_, i) => icon[mirrorOf(i)]).join("");
/** A symmetric surprise icon from a seed (no Math.random here, so tests are repeatable). */
export function surpriseIcon(seed) {
  let s = (Math.abs(Math.trunc(seed)) % 2147483646) + 1;
  const next = () => (s = (s * 48271) % 2147483647);
  const colors = [1 + (next() % 7), 1 + (next() % 7), 1 + (next() % 7)];
  const cells = Array(64).fill("0");
  for (let r = 0; r < ICON_SIZE; r++)
    for (let c = 0; c < ICON_SIZE / 2; c++) {
      const roll = next() % 10;
      if (roll < 5) continue;
      const v = String(colors[roll % 3]);
      cells[r * ICON_SIZE + c] = v;
      cells[r * ICON_SIZE + (ICON_SIZE - 1 - c)] = v;
    }
  return cells.join("");
}

/* ----------------------------------------------------------------- terms */
export const termOf = (f) => ({ c: f.price, x: f.kind === "member" });
export const termText = (t) => (t.x ? `${t.c === 1 ? "" : t.c}x` : String(t.c));
export const featureText = (f) => `${f.price}${SYMBOL[f.kind]}`;
export function combine(terms) {
  return terms.reduce((acc, t) => (t.x ? { ...acc, a: acc.a + t.c } : { ...acc, b: acc.b + t.c }), { a: 0, b: 0 });
}
export function ruleText({ a, b }) {
  const parts = [];
  if (a) parts.push(a === 1 ? "x" : `${a}x`);
  if (b || !parts.length) parts.push(String(b));
  return parts.join(" + ");
}
export const sumText = (terms) => terms.map(termText).join(" + ");
export const billAt = (rule, m) => rule.a * m + rule.b;
export const rulesOf = (app) => combine(app.features.map(termOf));
export const featureById = (app, id) => app.features.find((f) => f.id === id) || null;

/* ---------------------------------------------------------------- bundle */
/** n(A + B) distributed. Null until two different features are chosen. */
export function bundleModel(app) {
  const A = featureById(app, app.bundle.a);
  const B = featureById(app, app.bundle.b);
  if (!A || !B || A.id === B.id) return null;
  const n = app.bundle.n;
  const terms = [termOf(A), termOf(B)];
  const scaled = terms.map((t) => ({ c: n * t.c, x: t.x }));
  const rule = combine(scaled);
  const at = (list, m) => list.reduce((s, t) => s + (t.x ? t.c * m : t.c), 0);
  const m = app.members;
  const sameKind = terms[0].x === terms[1].x;
  return {
    n,
    A,
    B,
    terms,
    scaled,
    rule,
    sameKind,
    grouped: `${n}(${sumText(terms)})`,
    distributed: `${n} × ${termText(terms[0])} + ${n} × ${termText(terms[1])}`,
    expanded: sumText(scaled),
    combined: ruleText(rule),
    groupedAt: n * at(terms, m),
    expandedAt: at(scaled, m),
    members: m,
  };
}

/* ------------------------------------------------------------------- GCF */
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const factorsOf = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((k) => n % k === 0);
export function packModel(p, q) {
  const g = gcd(p, q);
  const fp = factorsOf(p);
  const fq = factorsOf(q);
  return { p, q, g, fp, fq, common: fp.filter((k) => q % k === 0), each: [p / g, q / g], factored: `${p} + ${q} = ${g}(${p / g} + ${q / g})` };
}
/** Leftovers when sharing p and q equally into `packs` identical packs. */
export const leftovers = (p, q, packs) => ({ a: p % packs, b: q % packs, ok: p % packs === 0 && q % packs === 0 });
/** Factor ax + b by its greatest common factor. Null when a term is missing. */
export function factorCard(rule) {
  if (!rule.a || !rule.b) return null;
  const g = gcd(rule.a, rule.b);
  const inner = { a: rule.a / g, b: rule.b / g };
  return { g, inner, text: g === 1 ? null : `${ruleText(rule)} = ${g}(${ruleText(inner)})` };
}

/* ------------------------------------------------------------- bug hunt */
/** Three claims about the price rule; exactly one is right. Order depends on the numbers, not on chance. */
export function claims(app) {
  const members = app.features.filter((f) => f.kind === "member");
  const flats = app.features.filter((f) => f.kind === "flat");
  if (!members.length || !flats.length) return [];
  const rule = rulesOf(app);
  const list = app.features.map((f) => featureText(f)).join(" + ");
  const wrongs = [];
  wrongs.push({
    claim: `${list} = ${rule.a + rule.b}x`,
    why: `That folds the flat fees into the x-term. Flat fees (${flats.map(featureText).join(", ")}) have no x, so they are not like terms with the per-user prices.`,
  });
  const prod = members.reduce((p, f) => p * f.price, 1);
  const sum = members.reduce((s, f) => s + f.price, 0);
  wrongs.push(
    members.length > 1 && prod !== sum
      ? { claim: `${list} = ${ruleText({ a: prod, b: rule.b })}`, why: `That multiplies the x-coefficients (${members.map((f) => f.price).join(" × ")}). Combining like terms ADDS the coefficients: ${members.map((f) => f.price).join(" + ")} = ${sum}.` }
      : { claim: `${list} = ${ruleText({ a: rule.a, b: 0 })}`, why: `That drops the flat fees. Constants combine too: ${flats.map((f) => f.price).join(" + ")} = ${rule.b}.` },
  );
  const right = { claim: `${list} = ${ruleText(rule)}`, why: `Right: like terms combine (x-terms with x-terms, numbers with numbers), so the rule is ${ruleText(rule)}.` };
  const all = [{ ...right, ok: true }, ...wrongs.map((w) => ({ ...w, ok: false }))];
  const turn = (rule.a + rule.b) % 3;
  return [...all.slice(turn), ...all.slice(0, turn)];
}

/* ------------------------------------------------------------ order up */
/** A customer order built from the student's own prices. `seed` is any whole number. */
export function orderFor(app, seed) {
  const rule = rulesOf(app);
  const s = Math.abs(Math.trunc(seed));
  const m = 2 + ((s * 7 + 3) % 19);
  const bundle = bundleModel(app);
  if (bundle && s % 2 === 1) {
    const n = 2 + ((s * 5 + 1) % 6);
    const b = { ...bundle, n };
    const at = (list) => list.reduce((sum, t) => sum + (t.x ? t.c * m : t.c), 0);
    const total = n * at(bundle.terms);
    return {
      kind: "bundle",
      prompt: `${m} users buy ${n} ${bundle.A.name || "item"} + ${bundle.B.name || "item"} bundles. Each bundle costs ${sumText(bundle.terms)} at x = ${m}.`,
      expression: `${n}(${sumText(bundle.terms)})`,
      steps: [`Per bundle at x = ${m}: ${at(bundle.terms)}`, `${n} bundles: ${n} × ${at(bundle.terms)} = ${total}`],
      answer: total,
      m,
      b,
    };
  }
  return {
    kind: "join",
    prompt: `${m} friends download your app. Every feature is on. What is the bill?`,
    expression: ruleText(rule),
    steps: [`${ruleText(rule)} at x = ${m}`, `${rule.a} × ${m} + ${rule.b} = ${billAt(rule, m)}`],
    answer: billAt(rule, m),
    m,
  };
}

/* ---------------------------------------------------------------- quests */
export function quests(app) {
  const rule = rulesOf(app);
  const pack = packModel(app.pack.p, app.pack.q);
  return [
    { id: "make", icon: "🎨", done: !!app.concept && app.name.length >= 2 && paintedCount(app.icon) >= 8 },
    { id: "price", icon: "🧮", done: app.features.some((f) => f.kind === "member") && app.features.some((f) => f.kind === "flat") && app.features.length >= 3 },
    { id: "bundle", icon: "🎁", done: !!bundleModel(app) },
    { id: "pack", icon: "📦", done: pack.g >= 2 && app.pack.tries === pack.g },
    { id: "launch", icon: "🚀", done: rule.a > 0 && app.name.length >= 2 && !!app.pitch },
  ];
}
export const RANKS = ["Sketching", "Prototype", "Beta tester", "Almost live", "Featured app", "App legend"];
export const rankOf = (done) => RANKS[Math.min(done, RANKS.length - 1)];

/* ---------------------------------------------------------------- output */
const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export const slug = (s) => (String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-app").slice(0, 30);

/** Pixel icon as SVG rects. Blank cells stay white so the icon reads on any background. */
export function iconRects(icon, x, y, size) {
  const px = size / ICON_SIZE;
  return [...icon]
    .map((c, i) => `<rect x="${(x + (i % ICON_SIZE) * px).toFixed(1)}" y="${(y + Math.floor(i / ICON_SIZE) * px).toFixed(1)}" width="${px.toFixed(1)}" height="${px.toFixed(1)}" fill="${PIXELS[Number(c)][1]}"/>`)
    .join("");
}

/** A shareable app poster: icon, name, price card and the three math moves. */
export function posterSVG(app) {
  const theme = THEMES[app.color][1];
  const rule = rulesOf(app);
  const bundle = bundleModel(app);
  const pack = packModel(app.pack.p, app.pack.q);
  const card = factorCard(rule);
  const rows = [
    ["Price rule", `${ruleText(rule)}  (x = users)`],
    bundle ? ["Bundle deal", `${bundle.grouped} = ${bundle.expanded}`] : null,
    pack.g > 1 ? ["Gift packs", pack.factored] : null,
    card?.text ? ["Factored card", card.text] : null,
  ].filter(Boolean);
  const feats = app.features
    .map((f, i) => `<text x="60" y="${470 + i * 30}" font-size="20" fill="#fff">${FEATURE_EMOJI[f.e]} ${esc(f.name || "Feature")} · $${featureText(f)}${f.kind === "member" ? " each user" : " one time"}</text>`)
    .join("");
  const cardRows = rows
    .map(([k, v], i) => `<text x="60" y="${740 + i * 44}" font-size="15" fill="#fff" opacity=".8">${esc(k)}</text><text x="60" y="${762 + i * 44}" font-size="22" font-weight="700" fill="#fff">${esc(v)}</text>`)
    .join("");
  const H = 780 + rows.length * 44;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 ${H}" width="600" height="${H}" font-family="system-ui,sans-serif"><title>${esc(app.name || "My app")} poster</title><rect width="600" height="${H}" fill="${theme}"/><rect x="190" y="50" width="220" height="220" rx="44" fill="#fff"/><g>${iconRects(app.icon, 206, 66, 188)}</g><text x="300" y="330" font-size="46" font-weight="800" text-anchor="middle" fill="#fff">${esc(app.name || "My club app")}</text><text x="300" y="372" font-size="22" text-anchor="middle" fill="#fff" opacity=".9">${esc(app.pitch)}</text><text x="540" y="320" font-size="52" text-anchor="end">${MASCOTS[app.mascot]}</text><text x="60" y="430" font-size="26" font-weight="700" fill="#fff">What you get</text>${feats}<rect x="40" y="${700 - 8}" width="520" height="${rows.length * 44 + 56}" rx="22" fill="#000" opacity=".25"/>${cardRows}<text x="300" y="${H - 14}" font-size="14" text-anchor="middle" fill="#fff" opacity=".8">A fictional app designed in Project Studio</text></svg>`;
}

/** Defense-report lines: what the student built and the math moves they chose. */
export function appReport(app) {
  const hasWork = app.name || app.features.length || paintedCount(app.icon);
  if (!hasWork) return [];
  const rule = rulesOf(app);
  const lines = ["APP LAB", `App: ${app.name || "[no name yet]"} ${MASCOTS[app.mascot]}  (${THEMES[app.color][0]} theme)`];
  const brain = app.ideas.filter(Boolean);
  if (brain.length) lines.push(`Ideas I brainstormed: ${brain.join(" | ")}`);
  if (app.concept) lines.push(`The idea I chose to build: ${app.concept}`);
  if (app.pitch) lines.push(`Pitch: ${app.pitch}`);
  if (paintedCount(app.icon)) {
    lines.push("Icon (. = blank, 1-7 = my palette colors):");
    for (let r = 0; r < ICON_SIZE; r++) lines.push(`  ${[...app.icon.slice(r * ICON_SIZE, r * ICON_SIZE + ICON_SIZE)].map((c) => (c === "0" ? "." : c)).join(" ")}`);
  }
  if (app.features.length) {
    lines.push("Features and prices (x = number of users):");
    for (const f of app.features) lines.push(`  ${FEATURE_EMOJI[f.e]} ${f.name || "feature"}: ${featureText(f)} (${f.kind === "member" ? "per user" : "one-time fee"})`);
    lines.push(`Combined price rule: ${ruleText(rule)}`);
    const card = factorCard(rule);
    if (card?.text) lines.push(`Factored by the GCF: ${card.text}`);
  }
  const b = bundleModel(app);
  if (b) lines.push(`Bundle deal: ${b.grouped} = ${b.distributed} = ${b.expanded}${b.sameKind ? ` = ${b.combined}` : ""}`);
  const pk = packModel(app.pack.p, app.pack.q);
  lines.push(`Gift packs: ${pk.p} + ${pk.q} = ${pk.g}(${pk.each[0]} + ${pk.each[1]})  (${pk.g} identical packs, GCF ${pk.g})`);
  lines.push("");
  return lines;
}

/** What a Version 1 / Version 2 comparison looks at: users, prices and kinds. */
export function appSig(app) {
  if (!app) return "";
  return JSON.stringify([app.members, (app.features || []).map((f) => [f.kind, f.price])]);
}

export const TWISTS = [
  { icon: "🚀", en: "Your app goes viral: 3 times as many users", es: "Tu app se vuelve viral: el triple de usuarios" },
  { icon: "💸", en: "Price war: every per-user price drops by $1", es: "Guerra de precios: cada precio por usuario baja $1" },
  { icon: "🎉", en: "Launch sale: every one-time fee is cut in half", es: "Rebaja de lanzamiento: cada tarifa única a la mitad" },
];

/** Apply plot twist n to an app; returns the changed copy. */
export function applyTwist(app, n) {
  const a = cleanApp(app);
  if (n === 0) a.members = Math.min(40, a.members * 3);
  if (n === 1) for (const f of a.features) if (f.kind === "member") f.price = Math.max(0, f.price - 1);
  if (n === 2) for (const f of a.features) if (f.kind === "flat") f.price = Math.floor(f.price / 2);
  return a;
}

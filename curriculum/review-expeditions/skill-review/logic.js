/* Skill Review logic: which items exist for a lesson, what a quick check covers, why
   something is recommended, and what is saved. No DOM. Tested by
   tools/unit-review-logic.test.mjs. */
(function (root) {
  "use strict";
  const RX = root.RX;
  const CHECK_MAX = 8;
  const PRACTICE_ITEMS = 3;
  const REHEARSAL_ITEMS = 10;

  const PATHWAYS = [
    {
      id: "support",
      level: 0,
      hard: false,
      label: "Targeted Support",
      desc: "A worked example and hints, then one question on your own. Spanish help.",
    },
    {
      id: "core",
      level: 1,
      hard: false,
      label: "Core Review",
      desc: "Try first. A hint appears after a miss.",
    },
    {
      id: "challenge",
      level: 2,
      hard: true,
      label: "Advanced Challenge",
      desc: "Harder numbers. Hints only when you ask.",
    },
  ];
  const pathway = (id) => PATHWAYS.find((p) => p.id === id) || PATHWAYS[1];

  const seedFrom = (r) => r.int(1, 2147483646);

  /** Question markup a speech voice can read: fractions, powers and table cells stay apart. */
  const speechHtml = (html) =>
    String(html)
      .replace(/<\/(td|th)>/g, ", </$1>")
      .replace(/<\/(tr|p|li|div|caption|text)>|<br\s*\/?>/g, " $&")
      .replace(
        /<span class="num-top">([^<]*)<\/span>\s*<span class="num-bot">([^<]*)<\/span>/g,
        " $1/$2 ",
      )
      .replace(/<sup>\s*2\s*<\/sup>/g, " squared ")
      .replace(/<sup>\s*3\s*<\/sup>/g, " cubed ")
      .replace(/<sup>([^<]*)<\/sup>/g, " to the power of $1 ");

  // These change lesson with the seed, so a miss would send a student to the wrong one.
  const VARIES = new Set(["gc_slantFromSA", "r6_sortDir"]);

  /**
   * Auto-checked generator keys for each lesson of one unit. Written-response items
   * need a person to read them, and `u3b_` items are versions of test questions, so
   * neither is used here.
   */
  function catalog(unit) {
    const out = {};
    RX.G.keys()
      .filter((key) => !key.startsWith("u3b_") && !VARIES.has(key))
      .sort()
      .forEach((key) => {
        const q = RX.G.make(key, RX.R.make(1), {});
        if (q.type === "cr" || !String(q.lesson).startsWith(`${unit}-`)) return;
        (out[q.lesson] || (out[q.lesson] = [])).push(key);
      });
    return out;
  }

  /** `n` keys, using every key once before any key repeats. */
  function pickKeys(keys, n, r) {
    const order = r.shuffle(keys.slice());
    return Array.from({ length: n }, (_, i) => order[i % order.length]);
  }

  const face = (q) =>
    `${q.prompt} ${q.work || ""} ${q.template || ""}`.replace(/<[^>]+>/g, " ");

  /** Guided practice items. A generator used twice gets a different question. */
  function practiceItems(keys, seed, hard) {
    const r = RX.R.make(seed);
    const seen = new Set();
    return pickKeys(keys, PRACTICE_ITEMS, r).map((key) => {
      let next;
      let text;
      for (let i = 0; i < 12; i++) {
        next = seedFrom(r);
        const q = RX.G.make(key, RX.R.make(next), hard ? { hard: true } : {});
        text = `${key} ${face(q)}`;
        if (!seen.has(text)) break;
      }
      seen.add(text);
      return { key, seed: next };
    });
  }

  /** Targeted Support shows a hint up front except on the last question. */
  const hintFirst = (pathId, i, stuck) =>
    (pathId === "support" && i < PRACTICE_ITEMS - 1) || stuck >= 2;

  /** Split lesson ids into at most `max` groups of neighbouring lessons. */
  function groups(ids, max) {
    const k = Math.min(max, ids.length);
    return Array.from({ length: k }, (_, i) =>
      ids.slice(
        Math.floor((i * ids.length) / k),
        Math.floor(((i + 1) * ids.length) / k),
      ),
    );
  }

  // Types a student can answer in a few seconds. The quick check prefers them.
  const QUICK = [
    "num",
    "mc",
    "blanks",
    "ms",
    "error",
    "tf",
    "cloze",
    "who",
    "rep",
  ];
  const isQuick = (key) =>
    QUICK.includes(RX.G.make(key, RX.R.make(1), {}).type);

  /** One question per group of lessons, with a second ready in case the first is missed. */
  function checkPlan(ids, cat, seed) {
    const r = RX.R.make(seed);
    return groups(
      ids.filter((id) => cat[id]),
      CHECK_MAX,
    ).map((group) => {
      const lesson = r.pick(group);
      const quick = cat[lesson].filter(isQuick);
      const pool = quick.length > 1 ? quick : cat[lesson];
      const [key, followKey] = pickKeys(pool, 2, r);
      return {
        lesson,
        key,
        seed: seedFrom(r),
        followKey,
        followSeed: seedFrom(r),
      };
    });
  }

  const numbers = (text) => (text.match(/\d+(\.\d+)?/g) || []).join(" ");

  /**
   * The same kind of problem with different numbers, or null. Matching and sorting
   * sets that only reshuffle give null, so an example never shows the answer.
   */
  function example(key, seed, hard) {
    const make = (s) =>
      RX.G.make(key, RX.R.make(s), hard ? { hard: true } : {});
    const mine = face(make(seed));
    for (let i = 1; i <= 8; i++) {
      const other = make(((seed + i * 104729) % 2147483000) + 1);
      const text = face(other);
      const fresh = numbers(text) !== numbers(mine) || !numbers(mine);
      if (text !== mine && fresh) return other;
    }
    return null;
  }

  const REASONS = {
    practice: "You missed both quick check questions for this lesson.",
    again:
      "You missed one question and then got the next one. It may have been a slip, so practice it once.",
    ok: "You got the quick check question. One question does not show the whole skill.",
    unchecked: "The quick check did not ask about this lesson.",
  };
  const PATH_FOR = {
    practice: "support",
    again: "core",
    ok: "challenge",
    unchecked: "core",
  };

  /** Status, reason and suggested pathway for every lesson, from quick check results. */
  function recommend(ids, results) {
    const byLesson = new Map((results || []).map((x) => [x.lesson, x]));
    const rows = ids.map((lesson) => {
      const x = byLesson.get(lesson);
      const status = !x
        ? "unchecked"
        : x.first
          ? "ok"
          : x.follow
            ? "again"
            : "practice";
      return {
        lesson,
        status,
        reason: REASONS[status],
        pathway: PATH_FOR[status],
      };
    });
    const next = [
      ...rows.filter((x) => x.status === "practice"),
      ...rows.filter((x) => x.status === "again"),
    ];
    return { rows, next };
  }

  /** A mixed set across the unit: lessons to practice first, then the rest in random order. */
  function rehearsalPlan(ids, cat, seed, weak = []) {
    const r = RX.R.make(seed);
    const have = ids.filter((id) => cat[id]);
    const first = weak.filter((id) => have.includes(id));
    const order = [
      ...first,
      ...r.shuffle(have.filter((id) => !first.includes(id))),
    ];
    const n = Math.min(
      REHEARSAL_ITEMS,
      order.reduce((sum, id) => sum + cat[id].length, 0),
    );
    const queues = new Map(order.map((id) => [id, r.shuffle(cat[id].slice())]));
    const items = [];
    for (let i = 0; items.length < n; i++) {
      const lesson = order[i % order.length];
      const key = queues.get(lesson).shift();
      if (key) items.push({ lesson, key, seed: seedFrom(r) });
    }
    return r.shuffle(items);
  }

  /**
   * Typed mixed numbers as improper fractions: "2 1/2" becomes "5/2". The page's
   * number reader joins the digits into 21/2, which would mark a right answer wrong.
   */
  function readMixed(value) {
    if (Array.isArray(value)) return value.map(readMixed);
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [k, readMixed(v)]),
      );
    if (typeof value !== "string") return value;
    const m = value
      .replace(/[$,]/g, "")
      .match(/^\s*([-\u2212])?\s*(\d+)\s+(\d+)\s*\/\s*(\d+)\s*$/);
    if (!m || !Number(m[4])) return value;
    const [, minus, whole, n, d] = m;
    return `${minus ? "-" : ""}${Number(whole) * Number(d) + Number(n)}/${d}`;
  }

  /** A correct answer counts as "on your own" only with no help of any kind. */
  const onOwn = ({ correct, tries, hinted, sawExample }) =>
    Boolean(correct && tries === 1 && !hinted && !sawExample);

  // @data field=ewl.skillReview.u* store=device purpose="Keep a student's unit review choices, quick check results, practice counts and reflection" retention="Until the student clears it or the browser data is removed" delete="Clear my review button on the unit review page" source=curriculum/review-expeditions/skill-review/logic.js
  const storageKey = (unit) => `ewl.skillReview.u${unit}`;
  const blank = () => ({
    v: 1,
    pathway: null,
    check: null,
    practice: {},
    rehearsal: null,
    reflection: null,
  });

  function load(storage, unit) {
    try {
      const data = JSON.parse(storage.getItem(storageKey(unit)));
      return data && data.v === 1 ? { ...blank(), ...data } : blank();
    } catch (e) {
      return blank();
    }
  }
  function save(storage, unit, data) {
    try {
      storage.setItem(storageKey(unit), JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }
  function clear(storage, unit) {
    try {
      storage.removeItem(storageKey(unit));
    } catch (e) {
      /* private mode: nothing was stored */
    }
  }

  /** Start from the level the student already chose in the adventure, without writing a game save. */
  function defaultPathway(storage, gameKey) {
    try {
      const level = JSON.parse(storage.getItem(gameKey)).settings.level;
      return (PATHWAYS.find((p) => p.level === level) || PATHWAYS[1]).id;
    } catch (e) {
      return "core";
    }
  }

  /** The student's own calendar day, as YYYY-MM-DD. */
  function today(now = new Date()) {
    const two = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  }

  RX.Review = {
    speechHtml,
    PATHWAYS,
    pathway,
    catalog,
    pickKeys,
    practiceItems,
    hintFirst,
    today,
    groups,
    checkPlan,
    example,
    readMixed,
    recommend,
    rehearsalPlan,
    onOwn,
    storageKey,
    load,
    save,
    clear,
    defaultPathway,
  };
})(typeof window !== "undefined" ? window : globalThis);

// Read-only reader for the work the lesson surfaces already save on this device: the interactive lesson, Math
// Studio, practice studios, Learning Labs, math games, graphic novels and Lumen Harbor. It only reads
// (getItem, key, length): nothing is written, renamed or migrated. First-try, needed-help, hint and completion
// counts stay separate, and a count a surface does not save stays null. Finished never means mastered.
// Opening a page is not work: every reader needs something the student actually did.
// `map` comes from scripts/lib/lesson-path-map.mjs (assets/my-progress/lesson-map.js, or the one-lesson slice a
// lesson path page embeds). Shared by the lesson path pages and My Progress.
(function (root) {
  "use strict";

  const parse = (storage, key) => {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  };
  const keyNames = (storage) => {
    const out = [];
    try {
      for (let i = 0; i < storage.length; i++) out.push(storage.key(i));
    } catch {
      /* storage blocked: nothing saved to show */
    }
    return out;
  };
  const obj = (v) => (v && typeof v === "object" ? v : {});
  const list = (v) => (Array.isArray(v) ? v : []);
  const num = (v) => (Number(v) > 0 ? Number(v) : 0);
  const sum = (rows, field) => rows.reduce((total, r) => total + num(r[field]), 0);

  const surface = (o) => ({
    finished: false,
    at: 0,
    done: null,
    total: null,
    tried: null,
    first: null,
    helped: null,
    hints: null,
    shared: [],
    ...o,
  });

  function readLesson(storage, id, names) {
    const own = new RegExp(`^rma_${id}($|_)`);
    let best = null;
    for (const key of names.filter((k) => own.test(k))) {
      const s = obj(parse(storage, key));
      const all = list(s.phases);
      // MSTAR Review is the engine's one optional phase: skipping it still finishes the lesson.
      const phases = all.filter((p) => !/mstar/i.test(String(p?.name || "")));
      const completed = phases.filter((p) => p?.status === "completed").length;
      const touched = all.some((p) => p?.status === "completed");
      if (!num(s.totalAttempts) && !Object.keys(obj(s.responses)).length && !touched) continue;
      const found = surface({
        kind: "lesson",
        at: num(s.lastSavedAt),
        done: phases.length ? completed : null,
        total: phases.length || null,
        finished: phases.length > 0 && completed === phases.length,
      });
      if (!best || found.at > best.at) best = found;
    }
    return best;
  }

  const filled = (values) => values.some((t) => String(t ?? "").trim() !== "");
  const answered = (group) =>
    Object.entries(obj(group)).filter(([, r]) => r?.attempts > 0 || r?.result);

  /**
   * Math Studio's own questions and written answers. Visiting a stage is not work: the page saves that by
   * itself. Work done in the practice studio it embeds is saved, and read, there.
   */
  function readStudio(storage, id, exitCount) {
    const s = parse(storage, `ewl:math-studio:v1:${id}`);
    if (!s || s.version !== 1) return null;
    // One record per question: a check answered while learning is copied into practice under the same id.
    const items = [
      ...new Map([
        ...answered(s.understand?.checks),
        ...answered(s.explore?.checks),
        ...answered(s.practice?.items),
        ...answered(s.reflect?.items),
      ]).values(),
    ];
    const written = filled([
      s.understand?.answer,
      s.explore?.notes,
      s.explore?.prediction,
      s.reflect?.writing,
      ...Object.values(obj(s.apply?.responses)),
      ...list(s.apply?.blanks),
    ]);
    const applied =
      Object.keys(obj(s.apply?.checks)).length > 0 || list(s.apply?.rubric).some(Boolean);
    if (!items.length && !written && !applied) return null;
    const exit = Object.values(obj(s.reflect?.items)).filter((r) => r?.result).length;
    const saved = items.length > 0;
    return surface({
      kind: "studio",
      at: num(s.updatedAt),
      finished: exit >= Math.max(1, num(exitCount)),
      tried: items.length,
      first: saved ? items.filter((r) => r.result === "independent").length : null,
      helped: saved
        ? items.filter((r) => r.result === "supported" || r.result === "revealed").length
        : null,
      hints: saved ? sum(items, "hints") : null,
    });
  }

  /** What one saved version of a studio holds. */
  function practiceVersion(s) {
    const wrong = obj(s.att);
    const used = obj(s.hints);
    const owed = obj(s.owed);
    let solved = 0;
    let clean = 0;
    for (let tab = 1; tab <= 5; tab++)
      for (const q of Object.keys(obj(s[`solved${tab}`]))) {
        if (q.startsWith("entry_") || owed[q]) continue;
        solved++;
        if (!wrong[q] && !used[q]) clean++;
      }
    const stats = s.stats;
    return {
      solved,
      tries: num(stats?.tries),
      // `stats.first` ignores hints and the per-question maps forget a redone guess, so take the lower.
      first: stats ? Math.min(clean, num(stats.first)) : null,
      hints: stats ? num(stats.hints) : null,
    };
  }

  /**
   * A generated or Unit 4 studio. The plain, support (`_p1`) and seeded (`_s<seed>`) versions are separate
   * saves; the one that got furthest is reported whole, so opening another version never undoes it.
   */
  function readPractice(storage, id, base, mode, names) {
    let best = null;
    for (const key of names) {
      if (key !== base && !key.startsWith(`${base}_p1`) && !key.startsWith(`${base}_s`)) continue;
      const v = practiceVersion(obj(parse(storage, key)));
      if (!best || v.solved - best.solved > 0 || (v.solved === best.solved && v.tries > best.tries))
        best = v;
    }
    const passport = obj(parse(storage, "neft_studio_passport_v1")).lessons?.[id];
    const pair = passport?.[mode === "challenge" ? "c" : "p"];
    const total = list(pair).length ? num(pair[1]) : 0;
    const solved = best?.solved || 0;
    // The passport holds the last version used, which may be behind the furthest one.
    const done = Math.max(solved, list(pair).length ? num(pair[0]) : 0);
    if (!done && !best?.tries) return null;
    const counted = best && best.first !== null;
    return surface({
      kind: mode,
      done,
      total: total || null,
      finished: total > 0 && done >= total,
      tried: counted ? best.tries : null,
      first: counted ? best.first : null,
      helped: counted ? solved - best.first : null,
      hints: counted ? best.hints : null,
    });
  }

  function readLab(storage, labId, explain) {
    const s = parse(storage, `eduwonderlab:learning-lab:v1:${labId}`);
    if (!s) return null;
    const written = new Set(explain);
    const all = Object.entries(obj(s.practice)).filter(([, r]) => r?.attempts > 0);
    const scored = all.filter(([q]) => !written.has(q)).map(([, r]) => r);
    const saved = obj(s.summary);
    if (!all.length && !saved.started) return null;
    const right = scored.filter((r) => r.correct);
    const first = right.filter((r) => r.attempts === 1 && !r.hints && !r.modelUsed).length;
    return surface({
      kind: "lab",
      at: num(saved.savedAt),
      done: num(saved.done),
      total: num(saved.total) || null,
      finished: num(saved.total) > 0 && num(saved.done) >= num(saved.total),
      tried: scored.length,
      first,
      helped: right.length - first,
      hints: sum(scored, "hints"),
    });
  }

  /** Game evidence has no dates and no per-question first try, so neither is reported. */
  function readGame(storage, gameId, lessonId) {
    const s = parse(storage, `ewl-universe:v1:game:${gameId}`);
    const events = list(s?.evidence?.events).filter((e) => e?.lesson === lessonId);
    const tries = events.filter((e) => e.strand === "accuracy");
    const levels = events.filter((e) => e.strand === "completion" && e.ok);
    if (!tries.length && !levels.length) return null;
    return surface({
      kind: "game",
      finished: levels.length > 0,
      tried: tries.length,
      // No per-question record, so a retry cannot be told apart from a first try: help is not reported.
      hints: events.filter((e) => e.strand === "supports").length,
    });
  }

  function readStory(storage, key) {
    return num(parse(storage, `ewl_axiom_${key}_page`)) > 0 ? surface({ kind: "story" }) : null;
  }

  function readChapter(storage, chapterId) {
    const c = obj(parse(storage, "lumen-harbor-progress-v2")).chapters?.[chapterId];
    if (!c) return null;
    const worked =
      c.completed ||
      list(c.history).length ||
      Object.keys(obj(c.choices)).length ||
      Object.keys(obj(c.challenges)).length;
    return worked ? surface({ kind: "chapter", finished: Boolean(c.completed) }) : null;
  }

  /** Every surface of one lesson that has saved work, with its link and name. */
  function forLesson(storage, map, id, names = keyNames(storage)) {
    const lesson = map.lessons[id];
    if (!lesson) return [];
    const found = [];
    const add = (record, more) => {
      if (record) found.push({ ...record, lesson: id, ...more });
    };
    add(readLesson(storage, id, names), { href: `/lessons/${id}/?student=1` });
    if (lesson.ms) add(readStudio(storage, id, lesson.rf), { href: `/math/studio/${id}/` });
    (lesson.st || []).forEach((href, i) => {
      const base = lesson.sk?.[i];
      const mode = i ? "challenge" : "practice";
      if (base) add(readPractice(storage, id, base, mode, names), { href });
    });
    const lab = map.labs[lesson.lab];
    if (lab)
      add(readLab(storage, lesson.lab, lab.explain), {
        href: lab.href,
        ref: lesson.lab,
        title: lab.title,
        shared: lab.lessons.length > 1 ? lab.lessons : [],
      });
    const game = map.games[lesson.game];
    if (game)
      add(readGame(storage, lesson.game, id), {
        href: `${game.href}?lesson=${id}`,
        ref: lesson.game,
        title: game.title,
      });
    for (const key of lesson.books || []) {
      const book = map.books[key];
      add(readStory(storage, key), {
        href: book.href,
        ref: key,
        title: book.title,
        shared: book.lessons.length > 1 ? book.lessons : [],
      });
    }
    const chapter = map.lumen[lesson.ch];
    if (chapter)
      add(readChapter(storage, lesson.ch), {
        href: chapter.href,
        ref: lesson.ch,
        title: chapter.title,
        shared: chapter.lessons.length > 1 ? chapter.lessons : [],
      });
    return found;
  }

  /** All lessons in course order. A lab or story that several lessons share is listed once. */
  function all(storage, map) {
    const names = keyNames(storage);
    const once = new Set();
    return map.order.flatMap((id) =>
      forLesson(storage, map, id, names).filter((s) => {
        if (!["lab", "story", "chapter"].includes(s.kind)) return true;
        const key = `${s.kind}:${s.ref}`;
        if (once.has(key)) return false;
        once.add(key);
        return true;
      }),
    );
  }

  /** The "I finished this step" marks the student made on the lesson path page (their own report). */
  function marks(storage, id) {
    const stages = obj(parse(storage, "ewl_state_v1")).mission?.[id]?.stages || {};
    return Object.fromEntries(["curious", "notes", "lab", "check"].map((k) => [k, !!stages[k]]));
  }

  const RANK = { lesson: 1, studio: 2, practice: 3, challenge: 4, lab: 5, game: 6 };
  const CORE = ["lesson", "studio", "practice", "challenge"];

  /**
   * Which saved surface of ONE lesson to continue: unfinished core work first, furthest along; a lab or game
   * only while no core step is done. The lesson path and My Progress both use this, so they cannot disagree.
   */
  function openWork(surfaces, marks) {
    const by = Object.fromEntries(surfaces.map((s) => [s.kind, s]));
    const done = {
      lesson: Boolean(by.lesson?.finished || marks.notes),
      studio: Boolean(by.studio?.finished),
      practice: Boolean(by.practice?.finished || by.challenge?.finished || marks.lab),
    };
    const practised = by.studio || by.practice || by.challenge;
    // A lesson rarely records its own end, so later practice stands in for "you moved on".
    const open = surfaces.filter(
      (s) =>
        !s.finished &&
        RANK[s.kind] &&
        !(s.kind === "lesson" && (done.lesson || practised)) &&
        !((s.kind === "practice" || s.kind === "challenge") && done.practice),
    );
    const anyDone = done.lesson || done.studio || done.practice;
    const core = open
      .filter((s) => CORE.includes(s.kind))
      .sort((a, b) => RANK[b.kind] - RANK[a.kind])[0];
    const resume = core || (anyDone ? null : open.sort((a, b) => b.at - a.at)[0]) || null;
    return { resume, core: Boolean(core), done, anyDone, by };
  }

  // Spanish names are unreviewed drafts.
  const NAMES = {
    lesson: ["interactive lesson", "lección interactiva"],
    studio: ["Math Studio", "Math Studio"],
    practice: ["practice studio", "estudio de práctica"],
    challenge: ["challenge studio", "estudio de reto"],
    lab: ["learning lab", "laboratorio de aprendizaje"],
    game: ["math game", "juego de matemáticas"],
    story: ["story", "historia"],
    chapter: ["story chapter", "capítulo de la historia"],
  };

  /** What the surface itself saved about how far the student got: [English, Spanish draft]. */
  function progress(s) {
    if (s.done !== null && s.total !== null)
      return [`${s.done} of ${s.total} done.`, `${s.done} de ${s.total} hechos.`];
    // A practice studio counts a question once it is solved, so a missed one is not reported as solved.
    const n = s.kind === "practice" || s.kind === "challenge" ? s.done : s.tried;
    if (!n) return ["", ""];
    const one = n === 1;
    if (s.kind === "game")
      return [`${n} ${one ? "try" : "tries"} so far.`, `${n} ${one ? "intento" : "intentos"}.`];
    if (s.kind === "practice" || s.kind === "challenge")
      return [
        `${n} ${one ? "question" : "questions"} solved.`,
        `${n} ${one ? "pregunta resuelta" : "preguntas resueltas"}.`,
      ];
    return [
      `${n} ${one ? "question" : "questions"} tried.`,
      `${n} ${one ? "pregunta intentada" : "preguntas intentadas"}.`,
    ];
  }

  /**
   * Math Studio is marked by its exit check alone, so it never claims the whole studio was finished. A game
   * saves each level it clears, not the end of the game.
   */
  const finishedLabel = (s) =>
    s.kind === "studio"
      ? ["Exit check answered", "Revisión de salida contestada"]
      : s.kind === "game"
        ? ["Level finished", "Nivel terminado"]
        : ["Finished", "Terminado"];

  root.NTSavedWork = { forLesson, all, marks, progress, finishedLabel, openWork, NAMES };
})(typeof window !== "undefined" ? window : globalThis);

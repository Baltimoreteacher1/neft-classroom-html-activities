// The one lesson map that lesson path pages and My Progress read saved work with: which Math Studio, practice
// studio, lab, game, story and review each lesson really has, the storage keys the studios use, and the earlier
// lesson whose standard is a core prerequisite. Everything comes from the file that owns it, and a link is only
// listed when its page exists.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GAMES } from "../../math/games/universe/registry.js";

export function lessonMap(root, manifest, { studioIds, studioUrls }) {
  const text = (p) => readFileSync(join(root, p), "utf8");
  const json = (p) => JSON.parse(text(p));
  const page = (url) => {
    const path = url.split(/[?#]/)[0].replace(/^\//, "");
    return existsSync(join(root, path.endsWith("/") ? `${path}index.html` : path));
  };
  const hasStudio = new Set(studioIds);
  const mathStudio = new Set(json("data/math-studio/registry.json").lessons.map((l) => l.id));
  const library = json("graphic-novels/_shared/library.json");
  const bookList = library.units.flatMap((u) => u.books);
  const chapters = json("data/lumen-harbor-manifest.json").units.flatMap((u) => u.chapters);
  const edges = json("data/standards-prerequisites.json").edges.filter(
    (e) => e.strength === "core",
  );
  const map = { order: manifest.lessons.map((l) => l.id), lessons: {} };
  Object.assign(map, { labs: {}, games: {}, books: {}, lumen: {} });

  /** The key the studio page itself declares, so a renamed key can never be read from a stale copy. */
  const storageKey = (url) => {
    const html = text(`${url.replace(/^\//, "")}index.html`);
    const found =
      html.match(/"storageKey":"([^"]+)"/) || html.match(/STORAGE_KEY = ['"]([^'"]+)['"]/);
    if (!found) throw new Error(`lesson map: no storage key in ${url}`);
    return found[1];
  };
  const names = (book, id) =>
    book.slug.includes(`-l${id}-`) ||
    (String(book.lessons || "").match(/\d+-\d+/g) || []).includes(id);
  /** The lesson's own story first, else the first episode that names it. Whole volumes are not a lesson link. */
  const storyFor = (id) => {
    const named = (library.byLesson[id] || [])
      .map((slug) => bookList.find((b) => b.slug === slug))
      .filter((b) => b && b.kind !== "volume" && names(b, id) && page(b.path));
    return named.find((b) => b.kind === "lesson") || named[0];
  };
  const explainIds = (labId) =>
    Object.values(json(`curriculum/learning-labs/${labId}/content.json`).practice)
      .flat()
      .filter((q) => q.type === "explain")
      .map((q) => q.id);
  const share = (group, key, id, make) => {
    group[key] ||= { ...make(), lessons: [] };
    group[key].lessons.push(id);
    return key;
  };

  manifest.lessons.forEach((l, i) => {
    const id = l.id;
    const unit = Number(l.unit);
    const studio = hasStudio.has(id) ? studioUrls(id).filter(page) : [];
    const entry = { unit, title: l.title, ms: mathStudio.has(id) && page(`/math/studio/${id}/`) };
    if (studio.length) Object.assign(entry, { st: studio, sk: studio.map(storageKey) });
    const labUrl = l.resources?.learningLab;
    if (labUrl && page(labUrl)) {
      const labId = labUrl.split(/[?#]/)[0].split("/").filter(Boolean).pop();
      entry.lab = share(map.labs, labId, id, () => ({
        href: labUrl,
        title: json(`curriculum/learning-labs/${labId}/content.json`).title,
        explain: explainIds(labId),
      }));
    }
    const game = GAMES.find((g) => g.lessons.includes(id) && page(g.href));
    if (game)
      entry.game = share(map.games, game.id, id, () => ({ href: game.href, title: game.title.en }));
    const book = storyFor(id);
    if (book)
      entry.books = [
        share(map.books, book.key, id, () => ({
          href: book.path,
          title: book.title,
          world: book.world,
        })),
      ];
    const chapter = chapters.find((c) => c.lessons.includes(id.replace("-", ".")));
    if (chapter && page(`/lumen-harbor/read/${chapter.id}/`))
      entry.ch = share(map.lumen, chapter.id, id, () => ({
        href: `/lumen-harbor/read/${chapter.id}/`,
        title: chapter.title,
      }));
    const review = `/curriculum/unit-${unit}-adventure-review/`;
    if (page(review)) entry.rv = review;
    const needs = new Set(edges.filter((e) => e.to === l.standard).map((e) => e.from));
    const before = manifest.lessons.slice(0, i).filter((x) => needs.has(x.standard));
    if (before.length) entry.pre = before.at(-1).id;
    const next = manifest.lessons[i + 1];
    if (next) entry.nx = next.id;
    if (!next || Number(next.unit) !== unit) entry.last = true;
    map.lessons[id] = entry;
  });
  return map;
}

/** The part of the map one lesson path page needs. */
export function sliceFor(map, id) {
  const l = map.lessons[id];
  const pick = (group, keys) => Object.fromEntries(keys.filter(Boolean).map((k) => [k, group[k]]));
  return {
    order: [id],
    lessons: { [id]: l },
    labs: pick(map.labs, [l.lab]),
    games: pick(map.games, [l.game]),
    books: pick(map.books, l.books || []),
    lumen: pick(map.lumen, [l.ch]),
  };
}

/** assets/my-progress/lesson-map.js, written the way the formatter keeps it. */
export function mapScript(map) {
  const quoted = JSON.stringify(map).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  return `// Generated by scripts/generate-lesson-paths.mjs. Do not edit.\nwindow.NTLessonMap = JSON.parse(\n  '${quoted}',\n);\n`;
}

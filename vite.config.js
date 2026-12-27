import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { basename, dirname, resolve } from "path";
import { defineConfig } from "vite";
import { makeCopyFilter } from "./scripts/lib/copy-filter.mjs";
import { pageEntryGuard } from "./scripts/lib/page-entry-guard.mjs";

function getLessonEntries() {
  const lessonsDir = resolve(__dirname, "lessons");
  const entries = {};
  if (!existsSync(lessonsDir)) return entries;
  for (const dir of readdirSync(lessonsDir, { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith("_")) continue;
    const html = resolve(lessonsDir, dir.name, "index.html");
    if (existsSync(html)) {
      entries[`lesson-${dir.name}`] = html;
    }
  }
  return entries;
}

function fluencyStudentRoutes() {
  const route =
    /^\/math\/fluency-lab\/(?:today|skills|progress|grade-(?:k|[1-8])(?:\/[^/.]+)?)\/?$/;
  const rewrite = (server) => {
    server.middlewares.use((req, _res, next) => {
      if (route.test(new URL(req.url || "/", "http://localhost").pathname))
        req.url = "/math/fluency-lab/index.html";
      next();
    });
  };
  return {
    name: "fluency-student-routes",
    configureServer: rewrite,
    configurePreviewServer: rewrite,
  };
}

function copyStandaloneHtml() {
  const SKIP_DIRS = new Set([
    "node_modules",
    "dist",
    ".git",
    ".github",
    ".claude",
    ".wrangler",
    "engine",
    "lessons",
    "scripts",
    "tools",
    "docs",
    // Rive authoring sources (rive/<id>/*.rml, rive.yaml, contract.json). The site serves only the compiled
    // assets/rive/*.riv and manifest.json; the sources would add files to the 20,000-file budget for nothing.
    "rive",
    // Generated QA output (screenshots, audit sheets). Nothing links into it, and
    // every file here counts toward Cloudflare Pages' 20,000-file deployment limit.
    "reports",
    // Manual Canvas upload packages (gitignored build output, written by
    // tools/scorm/build-all-scorm.mjs). Nothing on the site serves them; Canvas is not
    // in use for these, per Joel (2026-11-04). Together they were 503 published files.
    "scorm-packages",
    "night-shift",
    // Backend Worker sources are deployed with `wrangler deploy`, never served by
    // Pages. They were shipping to the public site: /workers/noam-school-cron.js
    // and /workers/wrangler.toml.example both returned 200 on eduwonderlab.com,
    // publishing infrastructure config on a student-facing domain. Nothing on the
    // site references /workers/, so skipping the whole directory is safe.
    "workers",
    // Vite's publicDir already copies public/ to the dist root, so copying the
    // directory again put 283 byte-identical files under /public/ and pushed the
    // deployment past Cloudflare Pages' 20,000-file limit ("Pages only supports
    // up to 20,000 files"), freezing production. Nothing references /public/.
    "public",
    // Pages Functions are deployed from the repo-root functions/ directory, never served
    // from dist/. Copying them put 105 files (server source and its tests, including
    // _lib/teacher-session.js) on the public site and counted them against the 20,000-file
    // limit. Nothing references /functions/.
    "functions",
    // 2026-12-15 (LP design track, file budget): audit/ is the BCPSS content-audit dump
    // (scripts/audit-bcpss-content.mjs: audit.csv + 163 raw/*.json) and config/ holds the
    // validator-only IP denylist (tools/validate-bcpss-lessons.mjs). No page, script or
    // Function fetches either; together they were 165 public files.
    "audit",
    "config",
    // D1 migration schemas (/migrations/0001_student_progress.sql served 200), Neon DB
    // schemas/seed scripts (/db/*), and TypeScript declarations are developer files; no page references them.
    "migrations",
    "db",
    "types",
    // Cloudflare Worker projects deployed with `wrangler deploy`, like workers/ above. Their source
    // (/lti-worker/src/worker.js, the Canvas LTI launch) was publicly served; no page references them.
    "lti-worker",
    "results-worker",
    "workbench-live",
    // Test scripts and visual-regression snapshots (/tests/*.cjs, 10 Playwright PNGs) and
    // generated browser-verification output (/output/fluency/*: result JSON, screenshots, runners).
    // Developer artefacts: nothing links to either, and their 37 files counted against the
    // 20,000-file Pages limit (2026-11-10 file-budget audit).
    "tests",
    "output",
  ]);
  const ROOT_FILES = ["_headers", "_redirects", "404.html", "robots.txt", "sitemap.xml"];
  // Keep dev artifacts out of the published site: nested .claude/.git/node_modules
  // folders and loose markdown docs (QA reports, READMEs) should never ship.
  // Rooted at __dirname on purpose — cpSync passes ABSOLUTE paths, and
  // scripts/ship.sh builds inside `.claude/worktrees/`, so matching the absolute
  // path made the whole static copy a silent no-op there. See
  // scripts/lib/copy-filter.mjs and tools/copy-filter.test.mjs.
  const copyFilter = makeCopyFilter(__dirname);

  // Rollup emits these at fixed (unhashed) names, so a same-named file left in a
  // copied source dir would silently overwrite the real bundle. Snapshot them
  // before the copy and restore afterwards. (`assets/homework-lesson-models.js`
  // shipped clobbered this way: a legacy hand-written stub of the same name sat
  // in `assets/`, so every homework page loaded 19 lines of dead code instead of
  // the interactive-visual mounter, and the model never appeared.)
  const UNHASHED_BUNDLES = [
    "assets/homework-lesson-models.js",
    "assets/nt-web-vitals.js",
    "assets/class-investigation/engine-tools.js",
    "assets/learning-supports/engine-speech.js",
    "assets/game-studio-intelligence.js",
  ];

  // Rollup-built HTML entries that live INSIDE a directory the static copy walks.
  // curriculum/ is copied wholesale, so the copy would overwrite Rollup's built
  // curriculum/forge/index.html (which points at the hashed engine bundle) with
  // the raw source (which points at an unbundled ./forge.js that imports
  // @engine/ — a bare specifier the browser cannot resolve). The Forge would
  // then be a blank page in production and fine in dev. Same snapshot-and-restore
  // treatment as UNHASHED_BUNDLES, verified by content.
  // The Nexus Mission Builder and player import engine/ modules by relative path, so they are
  // Rollup entries for the same reason as the Forge.
  const MUSEUM_HTML = "curriculum/unit-7-museum/index.html";
  const BUILT_HTML_ENTRIES = [
    "curriculum/forge/index.html",
    "curriculum/nexus/index.html",
    "curriculum/nexus/play/index.html",
    MUSEUM_HTML,
  ];

  const plugin = {
    name: "copy-standalone-html",
    // closeBundle also fires when a Vite DEV server closes (tools/verify-*-browser.mjs create
    // one). Without this guard that copied raw source over a finished dist/, including the
    // un-bundled assets/nt-web-vitals.js, and every dist-serving browser check after it failed
    // with `Failed to resolve module specifier "web-vitals"`.
    apply: "build",
    closeBundle() {
      const bundleSnapshots = new Map();
      for (const rel of [...UNHASHED_BUNDLES, ...BUILT_HTML_ENTRIES]) {
        const built = resolve(__dirname, "dist", rel);
        if (existsSync(built)) bundleSnapshots.set(rel, readFileSync(built));
        // The museum brings its own stylesheet and uses none of the merged engine bundle (285 KB).
        if (rel === MUSEUM_HTML && bundleSnapshots.has(rel)) {
          const html = bundleSnapshots.get(rel).toString("utf8");
          const own = html.replace(
            /\s*<link rel="stylesheet" crossorigin href="\/assets\/style-[\w-]+\.css">/,
            "",
          );
          bundleSnapshots.set(rel, Buffer.from(own));
        }
      }

      for (const entry of readdirSync(__dirname, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith(".") || SKIP_DIRS.has(entry.name))
          continue;
        const src = resolve(__dirname, entry.name);
        const dest = resolve(__dirname, "dist", entry.name);
        cpSync(src, dest, { recursive: true, force: true, filter: copyFilter });
      }
      for (const file of ROOT_FILES) {
        const src = resolve(__dirname, file);
        const dest = resolve(__dirname, "dist", file);
        if (existsSync(src)) cpSync(src, dest);
      }
      // The standalone Fluency Lab app keeps a direct relative import to this
      // shared helper. The rest of engine/ stays excluded from the public copy.
      const fluencySharedModule = "engine/core/instructional-intelligence.js";
      const fluencySharedSource = resolve(__dirname, fluencySharedModule);
      const fluencySharedDest = resolve(__dirname, "dist", fluencySharedModule);
      if (!existsSync(fluencySharedSource)) {
        throw new Error(
          `copy-standalone-html: required Fluency Lab module is missing: ${fluencySharedModule}`,
        );
      }
      mkdirSync(dirname(fluencySharedDest), { recursive: true });
      cpSync(fluencySharedSource, fluencySharedDest);
      // lessons/ is skipped above (its index.html files are Rollup entries), but
      // the generated guided-notes are plain static HTML that must be copied.
      const lessonsDir = resolve(__dirname, "lessons");
      if (existsSync(lessonsDir)) {
        const idx = resolve(lessonsDir, "notes-index.html");
        if (existsSync(idx)) {
          mkdirSync(resolve(__dirname, "dist", "lessons"), { recursive: true });
          cpSync(idx, resolve(__dirname, "dist", "lessons", "notes-index.html"));
        }
        // Offline service worker for the lesson launchers (scope /lessons/) —
        // plain static file, must ship at /lessons/sw.js (tools/inject-offline-sw.mjs
        // injects its registration snippet on the launchers).
        const lessonsSw = resolve(lessonsDir, "sw.js");
        if (existsSync(lessonsSw)) {
          mkdirSync(resolve(__dirname, "dist", "lessons"), { recursive: true });
          cpSync(lessonsSw, resolve(__dirname, "dist", "lessons", "sw.js"));
        }
        for (const dir of readdirSync(lessonsDir, { withFileTypes: true })) {
          if (!dir.isDirectory()) continue;
          const notes = resolve(lessonsDir, dir.name, "notes.html");
          if (existsSync(notes)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(notes, resolve(destDir, "notes.html"));
          }
          // Generated "Learn It" teaching page (concept explanation + worked
          // example), surfaced as the 📖 Learn It tab in the lesson shell.
          const learn = resolve(lessonsDir, dir.name, "learn.html");
          if (existsSync(learn)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(learn, resolve(destDir, "learn.html"));
          }
          // Generated "Vocab" page (word + meaning + picture), surfaced as the
          // 🔑 Vocab sidebar tab.
          const vocab = resolve(lessonsDir, dir.name, "vocab.html");
          if (existsSync(vocab)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(vocab, resolve(destDir, "vocab.html"));
          }
          // Teacher copy of the guided notes (includes the Answer Key &
          // Teacher Guide). Linked from the teacher notes index, not the
          // student-facing curriculum hub.
          const notesTeacher = resolve(lessonsDir, dir.name, "notes-teacher.html");
          if (existsSync(notesTeacher)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(notesTeacher, resolve(destDir, "notes-teacher.html"));
          }
          const slides = resolve(lessonsDir, dir.name, "slides.html");
          if (existsSync(slides)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(slides, resolve(destDir, "slides.html"));
          }
          const slidesPptx = resolve(lessonsDir, dir.name, "slides.pptx");
          if (existsSync(slidesPptx)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(slidesPptx, resolve(destDir, "slides.pptx"));
          }
          // Generated "Editable Slides" launcher page (PPTX download +
          // Google Slides upload path + browser present) — npm run
          // generate-editable-slides. Linked from the curriculum hub.
          const editableSlides = resolve(lessonsDir, dir.name, "editable-slides.html");
          if (existsSync(editableSlides)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(editableSlides, resolve(destDir, "editable-slides.html"));
          }
          const homework = resolve(lessonsDir, dir.name, "homework.docx");
          if (existsSync(homework)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(homework, resolve(destDir, "homework.docx"));
          }
          // Full homework sheet with the teacher key page; the path contains
          // "answer-key", so the teacher-surface gate keeps it behind login.
          const homeworkKey = resolve(lessonsDir, dir.name, "homework-answer-key.docx");
          if (existsSync(homeworkKey)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(homeworkKey, resolve(destDir, "homework-answer-key.docx"));
          }
          // Spanish homework sheet — only lessons with fully authored Spanish have one.
          const homeworkEs = resolve(lessonsDir, dir.name, "homework-es.docx");
          if (existsSync(homeworkEs)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(homeworkEs, resolve(destDir, "homework-es.docx"));
          }
          const familyHomework = resolve(lessonsDir, dir.name, "homework.html");
          if (existsSync(familyHomework)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(familyHomework, resolve(destDir, "homework.html"));
          }
          const handout = resolve(lessonsDir, dir.name, "handout.html");
          if (existsSync(handout)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(handout, resolve(destDir, "handout.html"));
          }
          // Per-lesson practice worksheets and their answer keys, linked from
          // the curriculum hub. Set A is the lesson's tiered practice; Set B
          // ("-2") is the second form built from the authored problems Set A
          // does not print — see scripts/lib/worksheet-set-b.mjs.
          for (const page of [
            "worksheet.html",
            "worksheet-answer-key.html",
            "worksheet-2.html",
            "worksheet-2-answer-key.html",
            "worksheet-level-0.html",
            "worksheet-level-0-answer-key.html",
            // MSTAR practice worksheet + teacher key — the printable per-lesson
            // rehearsal of the state test's formats, linked from the curriculum
            // hub (scripts/generate-mstar-worksheets.mjs).
            "mstar-worksheet.html",
            "mstar-worksheet-answer-key.html",
          ]) {
            const src = resolve(lessonsDir, dir.name, page);
            if (!existsSync(src)) continue;
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(src, resolve(destDir, page));
          }
          // Small-group Practice Set — the continuation packet generated by
          // scripts/generate-sg-practice.mjs, linked from the curriculum hub
          // beside each small-group lesson's worksheet.
          for (const page of ["practice.html", "practice-answer-key.html"]) {
            const src = resolve(lessonsDir, dir.name, page);
            if (!existsSync(src)) continue;
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(src, resolve(destDir, page));
          }
          // Per-lesson full-lesson printable packet (paper fallback for
          // students without a device) — npm run generate-printable-lessons.
          // Linked from the lesson cover resource row.
          const printable = resolve(lessonsDir, dir.name, "printable.html");
          if (existsSync(printable)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(printable, resolve(destDir, "printable.html"));
          }
          const configJson = resolve(lessonsDir, dir.name, "config.json");
          if (existsSync(configJson)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name);
            mkdirSync(destDir, { recursive: true });
            cpSync(configJson, resolve(destDir, "config.json"));
          }
          // Downloadable notes packets (self-contained HTML, PDF, DOCX) live in
          // lessons/<id>/downloads/ and are linked from each notes.html.
          const downloads = resolve(lessonsDir, dir.name, "downloads");
          if (existsSync(downloads)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name, "downloads");
            mkdirSync(destDir, { recursive: true });
            // .pdf-manifest.json is generate-pdf.mjs's render-hash cache (84 files); nothing serves it.
            cpSync(downloads, destDir, {
              recursive: true,
              filter: (src) => basename(src) !== ".pdf-manifest.json",
            });
          }
          // Readiness pre-lesson (static index.html + printable practice.docx)
          // lives in lessons/<id>/readiness/ and is linked from the lesson.
          const readiness = resolve(lessonsDir, dir.name, "readiness");
          if (existsSync(readiness)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name, "readiness");
            mkdirSync(destDir, { recursive: true });
            cpSync(readiness, destDir, { recursive: true });
          }
          // Reveal-deck assets (e.g. Notice & Wonder data graphic) referenced by
          // config.noticeAndWonder / config.revealWordProblem image fields.
          const revealAssets = resolve(lessonsDir, dir.name, "reveal-assets");
          if (existsSync(revealAssets)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name, "reveal-assets");
            mkdirSync(destDir, { recursive: true });
            cpSync(revealAssets, destDir, { recursive: true });
          }
          // Reveal slide images referenced by config.revealSlides (the
          // integrate-reveal-slides pipeline) and the interleaved slides.html.
          const revealSlides = resolve(lessonsDir, dir.name, "reveal-slides");
          if (existsSync(revealSlides)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name, "reveal-slides");
            mkdirSync(destDir, { recursive: true });
            cpSync(revealSlides, destDir, { recursive: true });
          }
          // Generated lesson support pages (static index.html folders) linked
          // from the curriculum hub: family / teacher-notes / student-help.
          for (const sub of ["family", "teacher-notes", "student-help", "word-problems"]) {
            const supportDir = resolve(lessonsDir, dir.name, sub);
            if (existsSync(supportDir)) {
              const destDir = resolve(__dirname, "dist", "lessons", dir.name, sub);
              mkdirSync(destDir, { recursive: true });
              cpSync(supportDir, destDir, { recursive: true });
            }
          }
          // CardForge lesson bundles (interactive.html, activity-pack.html, sub-packet.html).
          // Teacher/internal markdown (answer-key.md, teacher-guide.md,
          // exit-ticket.md, reports) must NOT ship — any student with the URL
          // could read the answer key. student-practice.md is the one .md
          // students are actually linked to (bundle card-buttons.json), so it
          // stays.
          const bundleDir = resolve(lessonsDir, dir.name, "bundle");
          if (existsSync(bundleDir)) {
            const destDir = resolve(__dirname, "dist", "lessons", dir.name, "bundle");
            mkdirSync(destDir, { recursive: true });
            cpSync(bundleDir, destDir, {
              recursive: true,
              filter: (src) => !/\.md$/i.test(src) || /student-practice\.md$/i.test(src),
            });
          }
        }
      }

      // --- Fail-safe: verify the critical shared runtime assets landed. -------
      // Every hub (curriculum, monster-math, …) loads these committed static
      // scripts. If the copy above silently omits their top-level dir — e.g. a
      // freshly-created deploy worktree whose git checkout hasn't fully settled
      // when readdirSync(__dirname) runs — the published dist/ is incomplete and
      // the hubs render blank. Re-copy their dirs on miss, then FAIL LOUDLY
      // rather than shipping a broken bundle (a silent incomplete dist is far
      // worse than a build error the deploy can retry).
      const CRITICAL_ASSETS = [
        "assets/neft-theme.js",
        "assets/nt-page-enhance.js",
        "assets/nt-usage.js",
        "shared/save-resume/save-resume-engine.js",
      ];
      const missingCritical = () =>
        CRITICAL_ASSETS.filter(
          (rel) =>
            existsSync(resolve(__dirname, rel)) && // present in source…
            !existsSync(resolve(__dirname, "dist", rel)), // …but not copied to dist
        );
      for (let attempt = 1; attempt <= 3; attempt++) {
        const missing = missingCritical();
        if (!missing.length) break;
        if (attempt === 3) {
          throw new Error(
            "copy-standalone-html: incomplete build — shared runtime assets are " +
              "present in source but missing from dist/ after 3 copy attempts: " +
              missing.join(", ") +
              ". Aborting so an incomplete bundle is not published.",
          );
        }
        for (const top of new Set(missing.map((rel) => rel.split("/")[0]))) {
          const src = resolve(__dirname, top);
          const dest = resolve(__dirname, "dist", top);
          if (existsSync(src)) {
            mkdirSync(dest, { recursive: true });
            cpSync(src, dest, { recursive: true, filter: copyFilter });
          }
        }
      }

      // Restore any unhashed bundle the static copy just overwrote, then assert
      // by CONTENT — an existence check passes just as happily on a clobbered
      // stub, which is exactly how the dead homework model reached production.
      for (const rel of [...UNHASHED_BUNDLES, ...BUILT_HTML_ENTRIES]) {
        const dest = resolve(__dirname, "dist", rel);
        const snapshot = bundleSnapshots.get(rel);
        if (!snapshot) {
          throw new Error(
            `copy-standalone-html: required bundle ${rel} was never emitted by Rollup. ` +
              "Check build.rollupOptions.input / output.entryFileNames.",
          );
        }
        mkdirSync(dirname(dest), { recursive: true });
        if (!existsSync(dest) || !readFileSync(dest).equals(snapshot)) {
          writeFileSync(dest, snapshot);
        }
      }
      // Assert by CONTENT that the restored Forge really is the built entry: the
      // source HTML references "./forge.js", the built one references a hashed
      // /assets/ bundle. If this ever reads as the source, the Forge shipped dead.
      for (const rel of BUILT_HTML_ENTRIES) {
        const html = readFileSync(resolve(__dirname, "dist", rel), "utf8");
        if (/src="\.{1,2}\/[a-z/-]+\.js"/.test(html)) {
          throw new Error(
            `copy-standalone-html: dist/${rel} still references an unbundled relative script, ` +
              "so the static copy clobbered the Rollup output. Aborting rather than publishing " +
              "a page that is blank in production.",
          );
        }
      }
      const homeworkBundle = readFileSync(
        resolve(__dirname, "dist", "assets/homework-lesson-models.js"),
        "utf8",
      );
      if (!homeworkBundle.includes("data-lesson-model-host")) {
        throw new Error(
          "copy-standalone-html: dist/assets/homework-lesson-models.js does not mount " +
            "[data-lesson-model-host] — the homework interactive model would be dead on " +
            "every lesson. Aborting so an incomplete bundle is not published.",
        );
      }
      const vitalsBundle = readFileSync(
        resolve(__dirname, "dist", "assets/nt-web-vitals.js"),
        "utf8",
      );
      if (!vitalsBundle.includes("nt-web-vitals:v1")) {
        throw new Error(
          "copy-standalone-html: dist/assets/nt-web-vitals.js is not the bundled " +
            "Core Web Vitals adapter. Aborting so field monitoring is not silently disabled.",
        );
      }

      // Post-build: auto-bust every service worker without erasing its product namespace. Replacing all names
      // with one `nt-cache-*` value made Fluency Lab's `fluency-off-*` cleanup miss its own production caches and
      // also let unrelated workers collide on the same origin.
      const buildTimestamp = Date.now();
      function bustSwCaches(dir) {
        if (!existsSync(dir)) return;
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = resolve(dir, entry.name);
          if (entry.isDirectory()) {
            bustSwCaches(full);
          } else if (entry.isFile() && entry.name === "sw.js") {
            let content = readFileSync(full, "utf8");
            content = content.replace(
              /const CACHE = "([^"]*)";/g,
              (_match, namespace) => `const CACHE = "${namespace}-${buildTimestamp}";`,
            );
            writeFileSync(full, content);
          }
        }
      }
      bustSwCaches(resolve(__dirname, "dist"));
    },
  };
  const copyStandaloneOutput = plugin.closeBundle;
  let copyComplete = false;
  const copyOnce = function (...args) {
    if (copyComplete) return;
    copyComplete = true;
    try {
      return copyStandaloneOutput.apply(this, args);
    } catch (error) {
      copyComplete = false;
      throw error;
    }
  };
  plugin.writeBundle = copyOnce;
  plugin.closeBundle = copyOnce;
  return plugin;
}

// Generated family homework is a standalone HTML page and points at the fixed
// production bundle URL. During `vite dev`, serve that URL through Vite's module
// transform so the source entry and its imports work in the live preview too.
function homeworkInteractiveDevEntry() {
  return {
    name: "homework-interactive-dev-entry",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === "/assets/homework-lesson-models.js") {
          req.url = "/engine/homework-lesson-models.js";
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root: ".",
  // The 3D models import three lazily. Unlisted, the dev server discovers it on first use,
  // re-bundles and reloads the page, which drops the model the reader had just opened.
  optimizeDeps: { include: ["three", "three/addons/controls/OrbitControls.js"] },
  build: {
    outDir: "dist",
    rollupOptions: {
      // Bridge entries (class-investigation, learning-supports) exist only to
      // re-export engine modules; Vite strips entry exports unless told not to.
      preserveEntrySignatures: "exports-only",
      input: {
        main: resolve(__dirname, "index.html"),
        "homework-lesson-models": resolve(__dirname, "engine/homework-lesson-models.js"),
        "nt-web-vitals": resolve(__dirname, "assets/nt-web-vitals.js"),
        "learning-supports-speech": resolve(__dirname, "assets/learning-supports/engine-speech.js"),
        "game-studio-intelligence": resolve(__dirname, "assets/game-studio-intelligence.js"),
        // The Fluency Lab is a plain copied static page that imports this module by its
        // source path (../../engine/core/...). engine/ is never copied, so publish the
        // one module at that same path or the whole app fails to load.
        "published-instructional-intelligence": resolve(
          __dirname,
          "engine/core/instructional-intelligence.js",
        ),
        "published-qr-mini": resolve(__dirname, "engine/core/qr-mini.js"),
        // The algebra checker, imported by Family Math Studio (and other pages) at its source path.
        "published-algebra": resolve(__dirname, "engine/core/algebra/index.js"),
        // Math Studio's repair step imports these at their source path.
        "published-interventions": resolve(__dirname, "engine/core/misconception-interventions.js"),
        // Small Group Level 3 (assets/level3/checker.js) and the Almost-Right Lab import these at their source paths.
        "published-answer-match": resolve(__dirname, "engine/core/answer-match.js"),
        "published-publisher-models": resolve(__dirname, "engine/core/publisher-models.js"),
        // The Fluency Lab's "Check my work" reads and diagnoses lines with the Step Lab's modules.
        "published-step-diagnosis-engine": resolve(
          __dirname,
          "engine/core/step-diagnosis-engine.js",
        ),
        "published-step-diagnosis": resolve(__dirname, "engine/core/step-diagnosis.js"),
        "published-step-diagnosis-nudges": resolve(
          __dirname,
          "engine/core/step-diagnosis-nudges.js",
        ),
        // Curriculum's foldable net is shared by the copied Fluency Lab app.
        // Publish this component at its source path while keeping engine/ out
        // of the static copy; Rollup bundles its localization dependency too.
        "published-net-folder": resolve(__dirname, "engine/components/net-folder.js"),
        "class-investigation-engine": resolve(
          __dirname,
          "assets/class-investigation/engine-tools.js",
        ),
        // The Forge renders AI-generated lesson configs through the REAL lesson
        // engine (bootLesson), so it must be a Rollup entry like the lessons are
        // — a plain copied static page could not import @engine/. This is what
        // makes a forged lesson a real lesson rather than a preview of one.
        "curriculum-forge": resolve(__dirname, "curriculum/forge/index.html"),
        // Project Nexus: the Mission Builder and the student mission player mount the living-scene
        // engine, which is never static-copied, so both pages are bundled like the Forge.
        "curriculum-nexus": resolve(__dirname, "curriculum/nexus/index.html"),
        "curriculum-nexus-play": resolve(__dirname, "curriculum/nexus/play/index.html"),
        // Zero Point, the Unit 7 museum: imports npm three, loaded only when the 3D view starts.
        "curriculum-unit-7-museum": resolve(__dirname, "curriculum/unit-7-museum/index.html"),
        ...getLessonEntries(),
      },
      output: {
        // The museum page and its lazy 3D scene both import the motion preference. Without its
        // own chunk it lands in the page entry and the scene imports the entry (page-entry-guard).
        manualChunks: (id) =>
          id.endsWith("/shared/arena3d/motion.mjs") ? "arena3d-motion" : undefined,
        entryFileNames: (chunk) => {
          if (chunk.name === "class-investigation-engine") {
            return "assets/class-investigation/engine-tools.js";
          }
          if (chunk.name === "learning-supports-speech") {
            return "assets/learning-supports/engine-speech.js";
          }
          if (chunk.name === "game-studio-intelligence") {
            return "assets/game-studio-intelligence.js";
          }
          if (chunk.name === "published-instructional-intelligence") {
            return "engine/core/instructional-intelligence.js";
          }
          if (chunk.name === "published-qr-mini") {
            return "engine/core/qr-mini.js";
          }
          if (chunk.name === "published-algebra") {
            return "engine/core/algebra/index.js";
          }
          if (chunk.name === "published-interventions") {
            return "engine/core/misconception-interventions.js";
          }
          if (chunk.name === "published-answer-match") {
            return "engine/core/answer-match.js";
          }
          if (chunk.name === "published-publisher-models") {
            return "engine/core/publisher-models.js";
          }
          if (chunk.name === "published-step-diagnosis-engine") {
            return "engine/core/step-diagnosis-engine.js";
          }
          if (chunk.name === "published-step-diagnosis") {
            return "engine/core/step-diagnosis.js";
          }
          if (chunk.name === "published-step-diagnosis-nudges") {
            return "engine/core/step-diagnosis-nudges.js";
          }
          if (chunk.name === "published-net-folder") {
            return "engine/components/net-folder.js";
          }
          return chunk.name === "homework-lesson-models" || chunk.name === "nt-web-vitals"
            ? `assets/${chunk.name}.js`
            : "assets/[name]-[hash].js";
        },
      },
    },
    assetsInlineLimit: 100000,
    // MERGED ON PURPOSE — do not "optimise" this to true without reading this.
    //
    // The cost is real and measured: the single stylesheet is 285 KB (133 KB
    // over the wire) and every page loads it render-blocking. A core lesson
    // page uses 7 KB of it — 3%, still 3% after walking all eight phases plus
    // vocab and Learn It. First paint on a 4x-CPU / 4 Mbps profile is ~1.5s
    // local, ~1.7s in production, and that stylesheet is the long pole.
    //
    // Splitting it does NOT fix that, and it breaks something. Measured with
    // cssCodeSplit: true:
    //   core lesson      285 KB -> 285 KB   (it genuinely imports both
    //                                        lesson-renderer and design-system)
    //   hubs / projects   unchanged         (static-copied, not Vite entries)
    //   small group      342 KB ->  64 KB   but 1,401 of 2,000 sampled elements
    //                                        changed position, size, font-size,
    //                                        colour or background, and page
    //                                        height moved ~18px on 8 of 8 pages
    // Small-group pages inherit styles that only reach them through the merged
    // bundle. Fixing this properly means splitting the ENGINE's CSS by feature
    // so a page loads the manipulatives it actually mounts — not flipping this
    // flag.
    cssCodeSplit: false,
  },
  resolve: {
    alias: {
      "@engine": resolve(__dirname, "engine"),
      "@lessons": resolve(__dirname, "lessons"),
    },
  },
  plugins: [
    fluencyStudentRoutes(),
    homeworkInteractiveDevEntry(),
    copyStandaloneHtml(),
    pageEntryGuard(),
  ],
});

import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { cleanBlock, normalizeActivity } from "../access-practice-lab/src/studio/core/schema.js";
import { validateActivity } from "../access-practice-lab/src/studio/core/validate.js";
import { exportActivityHtml } from "../access-practice-lab/src/studio/export/html.js";
import { mountPlayer } from "../access-practice-lab/src/studio/player/index.js";

const block = (overrides = {}) => ({
  id: "vid1",
  type: "video",
  src: "/media/topic.mp4",
  title: "Topic",
  transcript: "First line.\n\nSecond line.",
  captions: "/media/topic.en.vtt",
  ...overrides,
});
const cue = (id, at, prompt) => ({
  id,
  at,
  question: {
    format: "choice",
    prompt,
    options: [
      { id: "a", text: "First" },
      { id: "b", text: "Second" },
    ],
    answer: "b",
    explanation: "That is correct.",
  },
});

test("video block schema keeps same-site media and plain transcript only", () => {
  const normalized = cleanBlock(
    block({
      src: "https://tracker.example/v.mp4",
      captions: "//evil.test/captions.vtt",
      poster: "data:image/png;base64,AAAA",
      transcript: "<script>hi</script>",
    }),
  );
  assert.equal(normalized.src, "");
  assert.equal(normalized.captions, "");
  assert.equal(normalized.poster, "");
  assert.equal(cleanBlock(block({ poster: "/media/%2e%2e/private.jpg" })).poster, "");
  assert.equal(cleanBlock(block({ poster: "/media/../private.jpg" })).poster, "");
  assert.equal(cleanBlock(block({ captionsLang: "es" })).captionsLang, "es");
  assert.equal(normalized.transcript, "<script>hi</script>"); // retained as text; renderers never interpret markup
  assert.equal(cleanBlock(block({ src: "/media/../private.mp4" })).src, "");
  assert.equal(cleanBlock(block({ src: "/media/%2e%2e/private.mp4" })).src, "");
  assert.equal(cleanBlock(block({ src: "/media/topic.mp4" })).src, "/media/topic.mp4");
});

test("video requires source and transcript and warns when captions are absent", () => {
  const activity = normalizeActivity({
    title: "Video lesson",
    kind: "interactive",
    blocks: [block({ src: "", transcript: "", captions: "" })],
  });
  const report = validateActivity(activity);
  assert.ok(report.errors.some((issue) => issue.code === "video-source"));
  assert.ok(report.errors.some((issue) => issue.code === "video-transcript"));
  assert.ok(report.warnings.some((issue) => issue.code === "video-captions"));
});

test("standalone student copy retains transcript but drops site-relative media dependencies", () => {
  const activity = normalizeActivity({
    title: "Video lesson",
    kind: "interactive",
    blocks: [block({ checkpoints: [cue("one", 5, "Checkpoint question?")] })],
  });
  const html = exportActivityHtml(activity, { js: "void 0;", css: "/* test */" });
  assert.equal(html.includes("/media/topic.mp4"), false);
  assert.equal(html.includes("/media/topic.en.vtt"), false);
  assert.ok(html.includes("First line."));
  assert.ok(html.includes("Second line."));
  assert.ok(html.includes("Checkpoint question?"));
});

test("timeupdate and seeking pause at unanswered cues; answer, resume and reload preserve completion", () => {
  const dom = new JSDOM("<!doctype html><main id='root'></main>", {
    url: "https://studio.test/activity",
  });
  const old = {};
  for (const key of ["document", "DOMParser", "localStorage", "matchMedia"]) {
    old[key] = globalThis[key];
    globalThis[key] = key === "matchMedia" ? () => ({ matches: false }) : dom.window[key];
  }
  const activity = normalizeActivity({
    id: "vid-resume",
    title: "Video lesson",
    kind: "interactive",
    blocks: [
      block({
        checkpoints: [cue("one", 5, "At five seconds?"), cue("two", 12, "At twelve seconds?")],
      }),
    ],
  });
  const root = document.querySelector("#root");
  const attachMediaMocks = () => {
    const video = root.querySelector("video");
    Object.defineProperty(video, "currentTime", { configurable: true, writable: true, value: 0 });
    let paused = false;
    Object.defineProperty(video, "paused", { configurable: true, get: () => paused });
    video.pause = () => {
      paused = true;
    };
    video.play = () => {
      paused = false;
      return Promise.resolve();
    };
    return video;
  };
  try {
    let player = mountPlayer(root, activity);
    let video = attachMediaMocks();
    video.currentTime = 8;
    video.dispatchEvent(new dom.window.Event("seeking"));
    assert.equal(video.paused, true);
    assert.equal(video.currentTime, 5);
    assert.equal(root.querySelector(".sp-prompt").textContent, "At five seconds?");
    assert.ok(root.querySelector("track[kind=captions]"));
    assert.equal(root.querySelector("track[kind=captions]").srclang, "en");
    video.currentTime = 15;
    video.dispatchEvent(new dom.window.Event("seeking"));
    assert.equal(video.currentTime, 5, "cannot scrub past a checkpoint before answering");
    const choice = root.querySelector('input[type="radio"][value="b"]');
    choice.checked = true;
    choice.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    player.destroy();
    player = mountPlayer(root, activity);
    video = attachMediaMocks();
    video.currentTime = 8;
    video.dispatchEvent(new dom.window.Event("seeking"));
    assert.equal(
      root.querySelector('input[type="radio"][value="b"]').checked,
      true,
      "saved answer is restored after reload",
    );
    root.querySelector(".sp-check-btn").click();
    root.querySelector(".sp-next").click();
    assert.equal(video.paused, false);
    video.currentTime = 12;
    video.dispatchEvent(new dom.window.Event("timeupdate"));
    assert.equal(root.querySelector(".sp-prompt").textContent, "At twelve seconds?");
    root.querySelector("input[type=radio][value=b]").checked = true;
    root
      .querySelector("input[type=radio][value=b]")
      .dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    root.querySelector(".sp-check-btn").click();
    root.querySelector(".sp-next").click();
    const checkpointStore = JSON.parse(
      localStorage.getItem("lp-activity-player:responses:vid-resume:complete"),
    );
    assert.equal(checkpointStore["vvid1c1"], true);
    assert.equal(
      root.querySelector(".sp-video-transcript summary").textContent,
      "Read the transcript",
    );
    player = mountPlayer(root, activity);
    video = attachMediaMocks();
    video.currentTime = 13;
    video.dispatchEvent(new dom.window.Event("seeking"));
    assert.equal(root.querySelector(".sp-video-checkpoint .sp-prompt"), null);
    assert.ok(root.querySelector("video[controls]"));
  } finally {
    for (const key of Object.keys(old)) {
      if (old[key] === undefined) delete globalThis[key];
      else globalThis[key] = old[key];
    }
    dom.window.close();
  }
});

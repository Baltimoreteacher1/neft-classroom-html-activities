import assert from "node:assert/strict";
import { test } from "node:test";
import { createLocalTranscriber, WHISPER_MODEL } from "./local-transcription.js";

test("model metadata is pinned, multilingual, and stays unloaded until learner action", async () => {
  let loads = 0;
  const tx = createLocalTranscriber({
    loadModel: async ({ model }) => {
      loads += 1;
      assert.equal(model.revision, "ff4177021cc41f7db950912b73ea4fdf7d01d8e7");
      return { transcribe: async () => "hello from local inference" };
    },
  });
  assert.deepEqual(WHISPER_MODEL.languages, ["en", "es"]);
  assert.equal(tx.state, "idle");
  assert.equal(loads, 0);

  const result = await tx.transcribe(new Blob([new Uint8Array([1, 2, 3])], { type: "audio/wav" }), "en");
  assert.deepEqual(result, { text: "hello from local inference", language: "en", scored: false, reviewed: false });
  assert.equal(loads, 1);
  assert.equal(tx.state, "done");
});

test("English and Spanish selections pass through and unsupported languages fail before loading", async () => {
  const languages = [];
  const tx = createLocalTranscriber({
    loadModel: async () => ({ transcribe: async (_blob, opts) => (languages.push(opts.language), "buenos días") }),
  });
  await assert.rejects(tx.transcribe(new Blob(["x"]), "fr"), /English or Spanish/);
  assert.deepEqual(languages, []);
  await tx.transcribe(new Blob(["x"]), "es");
  assert.deepEqual(languages, ["es"]);
});

test("progress is forwarded and a learner cancellation prevents a late transcript", async () => {
  let resume;
  const seen = [];
  const tx = createLocalTranscriber({
    loadModel: async ({ onProgress }) => {
      onProgress({ status: "progress", progress: 50 });
      return { transcribe: () => new Promise((resolve) => (resume = resolve)) };
    },
    onState: ({ state }) => seen.push(state),
  });
  const pending = tx.transcribe(new Blob(["synthetic audio"]), "en", { onProgress: (p) => seen.push(p.progress) });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(tx.state, "processing");
  assert.equal(tx.cancel(), true);
  await assert.rejects(pending, { name: "AbortError" });
  resume("must not escape");
  assert.deepEqual(seen, ["loading", 50, "processing", "cancelled"]);
  assert.equal(tx.state, "cancelled");
});

test("model errors are reported without returning or persisting transcript data", async () => {
  const states = [];
  const tx = createLocalTranscriber({
    loadModel: async () => { throw new Error("offline"); },
    onState: ({ state }) => states.push(state),
  });
  await assert.rejects(tx.transcribe(new Blob(["audio"]), "en"), /offline/);
  assert.deepEqual(states, ["loading", "error"]);
  assert.equal(tx.state, "error");
});

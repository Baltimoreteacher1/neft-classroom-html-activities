// Recorded voice build pieces: what is asked of Polly, how its answers are read, and what the extractor
// finds. No network and no AWS: the signing and request shapes are pinned, the rest is pure.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  byteToCharIndexer,
  dialogueKey,
  dialogueTurns,
  parseDialogueLine,
  TTS_SPEAKER_VOICES,
  ttsKey,
  voiceNamed,
  wantsMarks,
} from "../../assets/tts/tts-key.js";
import { extractDialogues, extractHtmlBlocks } from "./extract-tts-manifest.mjs";
import { sign, speechRequest } from "./polly-client.mjs";
import { marksToCharOffsets, mp3Seconds } from "./render-tts.mjs";

test("the request names the standard engine and the voice that belongs to the clip's language", () => {
  const en = speechRequest({ engine: "standard", voice: "Joanna", lang: "en-US", text: "Hi." });
  assert.equal(en.Engine, "standard");
  assert.equal(en.VoiceId, "Joanna");
  assert.equal(en.OutputFormat, "mp3");
  const es = speechRequest({ ...voiceNamed("es-MX"), text: "Hola." }, true);
  assert.equal(es.VoiceId, "Lupe");
  assert.equal(es.LanguageCode, "es-US");
  assert.deepEqual(es.SpeechMarkTypes, ["word"]);
  assert.equal(es.OutputFormat, "json");
  // Every dialogue voice is a real standard voice for its language, and an English name never voices Spanish.
  for (const name of TTS_SPEAKER_VOICES.en) assert.equal(voiceNamed("en-US", name).voice, name);
  for (const name of TTS_SPEAKER_VOICES.es) assert.equal(voiceNamed("es-US", name).lang, "es-US");
  assert.equal(voiceNamed("es-US", "Matthew").voice, "Lupe");
});

test("a request is signed with SigV4 over the exact body, deterministic for a given instant", () => {
  const creds = { AccessKeyId: "AKIDEXAMPLE", SecretAccessKey: "secret", SessionToken: "tok" };
  const now = new Date("2026-12-02T12:00:00Z");
  const a = sign({ body: '{"Text":"a"}', creds, now });
  assert.equal(a["x-amz-date"], "20261202T120000Z");
  assert.match(
    a.authorization,
    /^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/20261202\/us-east-2\/polly\/aws4_request, SignedHeaders=content-type;host;x-amz-date;x-amz-security-token, Signature=[0-9a-f]{64}$/,
  );
  assert.equal(sign({ body: '{"Text":"a"}', creds, now }).authorization, a.authorization);
  assert.notEqual(sign({ body: '{"Text":"b"}', creds, now }).authorization, a.authorization);
});

test("speech marks: UTF-8 byte offsets become string indices (accents, curly quotes, emoji)", () => {
  const text = "¿Dónde está “la” biblioteca 🎯 hoy?";
  const at = byteToCharIndexer(text);
  const bytes = (s) => Buffer.byteLength(s);
  const marks = ["Dónde", "está", "la", "biblioteca", "hoy"].map((w) => {
    const i = text.indexOf(w);
    const start = bytes(text.slice(0, i));
    return { time: 1, type: "word", start, end: start + bytes(w), value: w };
  });
  const out = marksToCharOffsets(marks, text);
  assert.deepEqual(
    out.map((m) => text.slice(m.start, m.end)),
    ["Dónde", "está", "la", "biblioteca", "hoy"],
  );
  assert.equal(at(bytes("¿")), 1);
  assert.throws(
    () => marksToCharOffsets([{ time: 0, type: "word", start: 1, end: 2, value: "x" }], "é"),
    /not on a character/,
  );
});

test("mp3Seconds reads a constant-bitrate Polly MP3 from its header, and refuses what it cannot", () => {
  // ID3v2 header (size 0) + MPEG-2 Layer III 24 kHz, 48 kbps frame header, then 6,000 bytes = 1 second.
  const buf = Buffer.concat([
    Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]),
    Buffer.from([0xff, 0xf3, 0x68, 0xc4]),
    Buffer.alloc(5996),
  ]);
  assert.equal(mp3Seconds(buf), 1);
  assert.equal(mp3Seconds(Buffer.from("not an mp3 at all")), null);
});

test("long text gets word marks; words and short sentences do not", () => {
  assert.equal(wantsMarks("gauge"), false);
  assert.equal(wantsMarks("The boat should wait because the gauge is below the line."), false);
  assert.equal(wantsMarks(`${"The river rose slowly through the night and ".repeat(5)}.`), true);
});

test("dialogue voices: one voice per speaker in order of appearance, never shared", () => {
  assert.deepEqual(parseDialogueLine("Dr. Chen: Look: the chart."), {
    speaker: "Dr. Chen",
    text: "Look: the chart.",
  });
  assert.equal(parseDialogueLine("No speaker here").speaker, "Narrator");
  const lines = ["Sofia: Hello.", "Ravi: Hi.", "Sofia: Ready?", "Mr. Tanaka: Yes.", "Tomás: Good."];
  const turns = dialogueTurns(lines, "en-US");
  assert.deepEqual(
    turns.map((t) => t.voice),
    ["Joanna", "Matthew", "Joanna", "Kendra", "Justin"],
  );
  assert.equal(turns[4].speaker, "Tomás", "accented names parse");
  assert.equal(
    dialogueTurns(["A: Hola.", "B: Qué tal."], "es")
      .map((t) => t.voice)
      .join(),
    "Lupe,Miguel",
  );
  // The dialogue key covers lines AND voices, so a reassigned voice can never reuse an immutable map.
  assert.equal(dialogueKey(lines, "en-US"), dialogueKey(lines, "en-US"));
  assert.notEqual(dialogueKey(lines, "en-US"), dialogueKey(lines.slice(1), "en-US"));
  assert.notEqual(
    ttsKey("Hello.", "en-US", "Joanna") === ttsKey("Hello.", "en-US", "Matthew"),
    true,
  );
});

test("dialogues come from turn arrays with two or more speakers; a monologue is not a dialogue", () => {
  const files = ["c/bank/a.json", "c/bank/b.json"];
  const docs = {
    "c/bank/a.json": {
      stimuli: [
        {
          turns: [
            { speaker: "Sofia", text: "Hi." },
            { speaker: "Ravi", text: "Hello." },
          ],
        },
      ],
    },
    "c/bank/b.json": { stimuli: [{ turns: [{ speaker: "Teacher", text: "Listen." }] }] },
  };
  const { records, dialogues } = extractDialogues(
    files,
    [{ kind: "dialogue", glob: "c/bank/*.json", turns: "stimuli[].turns", lang: "en-US" }],
    (f) => JSON.stringify(docs[f]),
  );
  assert.equal(dialogues.length, 1);
  assert.deepEqual(
    records.map((r) => [r.text, r.voice]),
    [
      ["Hi.", "Joanna"],
      ["Hello.", "Matthew"],
    ],
  );
});

test("page blocks follow the page's own read-aloud: main only, skip hidden and no-read, keep the lang", () => {
  const html = `<html lang="en"><body><header><p>Skip nav text</p></header><main>
    <h1>Title here</h1><p>One real <b>paragraph</b>.</p><p class="no-read">Hidden from reading</p>
    <p hidden>Not shown</p><p lang="es">Un párrafo.</p><div aria-hidden="true"><p>Decor</p></div></main></body></html>`;
  const blocks = extractHtmlBlocks(html, {
    select: "h1, p",
    skip: "[aria-hidden='true'], .no-read",
    lang: "en-US",
  });
  assert.deepEqual(blocks, [
    { text: "Title here", lang: "en" },
    { text: "One real paragraph.", lang: "en" },
    { text: "Un párrafo.", lang: "es" },
  ]);
});

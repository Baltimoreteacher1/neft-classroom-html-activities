import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { chromium, expect } from "@playwright/test";
import { startServer } from "../server.mjs";

const { base, server } = await startServer({ port: 0 });
let browser;
const CLASS = "synthetic-classroom-demo";
const LEARNER = "synthetic-learner-demo";
const ACTIVITY = "grades-6-8-mission-community-garden";
const width = Number(process.env.CONNECT_VOICE_TEST_WIDTH || "390");
const audioBytes = Buffer.alloc(4844);
audioBytes.write("RIFF");
audioBytes.writeUInt32LE(audioBytes.length - 8, 4);
audioBytes.write("WAVEfmt ", 8);
audioBytes.writeUInt32LE(16, 16);
audioBytes.writeUInt16LE(1, 20);
audioBytes.writeUInt16LE(1, 22);
audioBytes.writeUInt32LE(8000, 24);
audioBytes.writeUInt32LE(16000, 28);
audioBytes.writeUInt16LE(2, 32);
audioBytes.writeUInt16LE(16, 34);
audioBytes.write("data", 36);
audioBytes.writeUInt32LE(audioBytes.length - 44, 40);

async function keyboardClick(locator) {
  await locator.focus();
  await locator.press("Enter");
}

try {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width, height: 844 } });
  const page = await context.newPage();
  let profile = null;
  let playbackCount = 0;
  let teacherVoiceAvailable = true;
  await page.addInitScript(() => {
    window.syntheticSpeech = [];
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(text) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ name: "Synthetic test voice", lang: "en-US", localService: true }],
        speak: ({ text, rate }) => window.syntheticSpeech.push({ text, rate }),
        cancel() {},
      },
    });
  });
  await page.route(`${base}/api/connect/**`, async (route) => {
    const name = new URL(route.request().url()).pathname.slice("/api/connect/".length);
    let json = { ok: true };
    if (name === "config") json = { features: { teacher: true, voice: true }, google: true };
    if (name === "me")
      json = {
        role: "teacher",
        subjectId: "synthetic-teacher",
        classrooms: [{ id: CLASS, name: "Demo class", gradeBand: "6-8" }],
      };
    if (name === "classroom") json = { classroom: { id: CLASS }, learners: [], assignments: [] };
    if (name === "progress")
      json = {
        activityId: ACTIVITY,
        classroomId: CLASS,
        learnerId: LEARNER,
        teacherVoiceAvailable,
        queueId: "browser-voice-test",
        queueKey: Buffer.alloc(32).toString("base64"),
        snapshot: {
          revision: 1,
          schemaVersion: 1,
          state: { v: 1, reached: 1, step: 1, teammate: "jordan" },
        },
      };
    if (name === "voice/play") {
      assert.deepEqual(route.request().postDataJSON(), {
        activityId: ACTIVITY,
        classroomId: CLASS,
        learnerId: LEARNER,
        locale: "en",
        segmentId: "listening-directions",
        contentVersion: "1",
      });
      playbackCount++;
      if (playbackCount === 1)
        return route.fulfill({
          contentType: "audio/wav",
          body: audioBytes,
          headers: { "X-Instructional-Narrator": "synthetic-teacher" },
        });
      return route.fulfill({ status: 404, json: { error: "standard-narrator" } });
    }
    if (name === "voice/status") json = { available: true, profile };
    if (name === "voice/consent") {
      assert.deepEqual(route.request().postDataJSON(), { consent: true });
      profile = { state: "pending", languages: [], classroomIds: [], previewReady: [] };
    }
    if (name === "voice/preview") {
      const { locale } = route.request().postDataJSON();
      profile.previewReady.push(locale);
      return route.fulfill({ contentType: "audio/wav", body: audioBytes });
    }
    if (name === "voice/settings") {
      const selection = route.request().postDataJSON();
      assert.equal(selection.approved, true);
      assert.deepEqual(selection.languages, ["en"]);
      assert.deepEqual(selection.classroomIds, [CLASS]);
      profile = { ...profile, ...selection, state: "active" };
    }
    if (name === "voice/withdraw") profile = { ...profile, state: "revoked" };
    if (name === "voice/delete") {
      profile = { ...profile, state: "deleted" };
      json = { ok: true, cacheDeleted: true, providerImportDeleted: true };
    }
    await route.fulfill({ json });
  });

  await page.goto(`${base}/connect/`);
  const voice = page.locator("#connect-voice");
  await expect(voice.getByRole("heading", { name: "My Teacher Voice" })).toBeVisible();
  await expect(voice.getByRole("button", { name: "Record my permission" })).toBeDisabled();
  await voice.getByRole("checkbox").focus();
  await voice.getByRole("checkbox").press("Space");
  await keyboardClick(voice.getByRole("button", { name: "Record my permission" }));
  await keyboardClick(voice.getByRole("button", { name: "Play sample", exact: true }));
  await expect(voice.locator("audio")).toBeVisible();
  await expect
    .poll(() => voice.locator("audio").evaluate((node) => node.readyState))
    .toBeGreaterThan(0);
  await voice.getByRole("checkbox", { name: "English", exact: true }).check();
  await voice.getByRole("checkbox", { name: "Demo class", exact: true }).check();
  await voice.getByRole("checkbox", { name: /^I listened/ }).check();
  await keyboardClick(voice.getByRole("button", { name: "Save and use voice" }));
  await expect(voice.getByText("Your voice is active in the selected classes.")).toBeVisible();
  const results = await new AxeBuilder({ page })
    .include("#connect-voice")
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    results.violations.map(({ id }) => id),
    [],
  );
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await keyboardClick(voice.getByRole("button", { name: "Withdraw permission" }));
  await expect(
    voice.getByText("Your permission was withdrawn.", { exact: false }).first(),
  ).toBeVisible();
  await keyboardClick(voice.locator("summary"));
  await keyboardClick(voice.getByRole("button", { name: "Confirm deletion" }));
  await expect(voice.getByText("The site’s audio and provider import were deleted.")).toBeVisible();

  await page.goto(`${base}/connect/?lang=es`);
  await expect(voice.getByRole("heading", { name: "Mi voz docente" })).toBeVisible();
  await expect(voice.getByRole("button", { name: "Guardar mi permiso" })).toBeDisabled();
  const mission = `${base}/practice/grades-6-8/missions/community-garden/?classroom=${CLASS}&lang=en`;
  await page.goto(mission);
  const controls = page.locator("[data-ms-instructional-audio]");
  const play = controls.getByRole("button", { name: "Play directions" });
  const selector = controls.getByRole("combobox", { name: "Directions voice" });
  const status = controls.getByRole("status");
  await expect(selector).toHaveValue("teacher");
  await keyboardClick(play);
  await expect(status).toContainText("AI-generated teacher voice");
  await expect
    .poll(() => controls.locator("audio").evaluate((node) => node.readyState))
    .toBeGreaterThan(0);
  await expect(play).toBeVisible();
  await expect(page.locator(".ms-transcript")).toBeVisible();
  await controls.getByRole("combobox", { name: "Playback speed" }).selectOption("0.75");
  await keyboardClick(play);
  await expect(status).toContainText("Playing the standard voice");
  assert.deepEqual(await page.evaluate(() => window.syntheticSpeech), [
    {
      text: "Listen to or read Ms. Rivera's message. Then answer two questions about what is clear and what is not.",
      rate: 0.75,
    },
  ]);
  await selector.selectOption("off");
  await expect(play).toBeDisabled();
  assert.equal(playbackCount, 2);

  teacherVoiceAvailable = false;
  await page.reload();
  await expect(selector).toHaveValue("off");
  await expect(selector.locator("option[value=teacher]")).toHaveCount(0);
  await selector.selectOption("standard");
  await keyboardClick(play);
  assert.equal(playbackCount, 2);
  console.log(
    `PASS ${width}px Chromium: keyboard consent, playable synthetic fixture, activation, withdrawal, deletion, Spanish controls and scoped axe. Community Garden directs the correct narrator, preserves the transcript, falls back at the selected speed and honors narration and feature opt-out.`,
  );
} finally {
  await browser?.close();
  server.close();
}

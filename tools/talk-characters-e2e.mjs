#!/usr/bin/env node
/**
 * Talk with a character, driven in a real browser on synthetic data: a whole scene walked by keyboard only, the hint and
 * "say it another way" controls, a typed answer with hostile markup, a recorded answer from Chromium's fake microphone,
 * read-aloud with a stubbed and with a missing speechSynthesis, reduced motion, target sizes, 375px width, axe in
 * English and Spanish at the start, middle and end, and the rule that no request leaves the origin or is anything but GET.
 * A missing browser is a SKIP locally and a FAIL in CI.
 */
import { serveAccess } from "./lib/access-serve.mjs";

let chromium;
let AxeBuilder;
try {
  ({ chromium } = await import("playwright"));
  AxeBuilder = (await import("@axe-core/playwright")).default;
} catch {
  console.warn("talk-characters-e2e: SKIP: playwright or axe is not installed.");
  process.exit(process.env.CI ? 1 : 0);
}
const failures = [];
const ok = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
};

const { server, base } = await serveAccess();
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
} catch (error) {
  console.warn(`talk-characters-e2e: SKIP: no browser (${error.message.split("\n")[0]})`);
  server.close();
  process.exit(process.env.CI ? 1 : 0);
}

const errors = [];
const foreign = [];
const HARNESS = /web-vitals|Failed to load resource/; // the source tree has no build step and no /api
const lab = (path) => `${base}/access-practice-lab/${path}`;

async function newPage(options = {}, init) {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
    permissions: ["microphone"],
    ...options,
  });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on(
    "console",
    (m) => m.type() === "error" && !HARNESS.test(m.text()) && errors.push(m.text()),
  );
  page.on("pageerror", (e) => !HARNESS.test(e.message) && errors.push(e.message));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.origin !== base && !u.protocol.startsWith("data") && !u.protocol.startsWith("blob"))
      foreign.push(r.url());
    if (r.method() !== "GET") foreign.push(`${r.method()} ${r.url()}`);
  });
  return page;
}
const axe = async (page, label) => {
  const r = await new AxeBuilder({ page })
    .include(".tc")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  ok(
    r.violations.length === 0,
    `axe ${label}: ${r.violations.map((v) => `${v.id} ${v.nodes[0]?.target}`).join(", ") || "clean"}`,
  );
};
const active = (page) =>
  page.evaluate(
    () =>
      document.activeElement?.getAttribute("data-talk-pick") ??
      document.activeElement?.id ??
      document.activeElement?.tagName,
  );
async function tabTo(page, selector, max = 120) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return true;
    await page.keyboard.press("Tab");
  }
  return false;
}

const SPEECH_STUB = () => {
  window.__spoken = [];
  window.__cancels = 0;
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
      this.lang = "";
    }
    addEventListener() {}
  };
  const synth = {
    get speaking() {
      return Date.now() < (window.__until ?? 0);
    },
    pending: false,
    getVoices: () => [
      {
        name: "Test English",
        lang: "en-US",
        voiceURI: "test-en",
        default: true,
        localService: true,
      },
    ],
    addEventListener() {},
    removeEventListener() {},
    speak(u) {
      window.__spoken.push({ text: u.text, lang: u.lang });
      window.__until = Date.now() + 2500;
      setTimeout(() => u.onend?.({}), 50);
    },
    cancel() {
      window.__cancels++;
      window.__until = 0;
    },
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
};

try {
  // ---- 1. keyboard-only walk of a whole scene, speech stubbed ----------------------------------------------------
  let page = await newPage({}, SPEECH_STUB);
  await page.goto(lab("talk-characters?grades=3-5"), { waitUntil: "networkidle" });
  ok((await page.locator(".tc-card").count()) === 4, "the index lists all four scenes");
  ok(
    (await page.locator(".lp-level-chip").first().innerText()).includes("speaking support"),
    "the level chip reads as a support target",
  );
  ok(
    /not an official WIDA test, score or placement/.test(
      await page.locator(".tc-notice").innerText(),
    ),
    "the not-a-test notice is shown",
  );
  await axe(page, "index");
  ok(await tabTo(page, ".tc-card a"), "keyboard reaches a scene link");
  await page.keyboard.press("Enter");
  await page.locator("#tcTurn").waitFor();
  ok(
    page.url().includes("/talk-characters/pip-lunch"),
    "Enter on the first card opens the lunch scene",
  );
  await axe(page, "scene start");

  ok(await tabTo(page, "[data-talk-hint]"), "keyboard reaches Hint");
  await page.keyboard.press("Enter");
  ok(
    /Look at the menu/.test(await page.locator("#tcLog").innerText()),
    "Hint adds the authored hint to the conversation",
  );
  ok(await tabTo(page, "[data-talk-again]"), "keyboard reaches Say it another way");
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");
  const tries = await page.locator("#tcLog .tc-char").count();
  ok(tries >= 5, `say it another way adds character lines (${tries} lines)`);
  ok(
    (await page.locator("[data-talk-pick]").count()) === 3 &&
      (await page.locator("#tcLog").innerText()).includes("What do you want to eat?"),
    "the scene stayed on the same question",
  );

  // The picks sit above the tool buttons: walk back to them with Shift+Tab, as a keyboard user would.
  for (
    let i = 0;
    i < 12 && !(await page.evaluate(() => document.activeElement?.dataset?.talkPick === "pizza"));
    i++
  )
    await page.keyboard.press("Shift+Tab");
  ok((await active(page)) === "pizza", "Shift+Tab reaches the first sentence frame");
  await page.keyboard.press("Enter"); // I want pizza.
  ok(
    ["milk", "water"].includes(await active(page)),
    "focus moves to the first new option after a pick",
  );
  ok(
    /Pizza! It is hot/.test(await page.locator("#tcLog").innerText()),
    "the pizza branch is taken",
  );
  await axe(page, "scene middle");
  await page.keyboard.press("Enter"); // Milk, please.
  await page.keyboard.press("Enter"); // yes, sit together
  await page.locator(".tc-end").waitFor();
  ok((await active(page)) === "tcTurn", "focus lands on the scene-finished heading");
  ok(/We can sit here/.test(await page.locator("#tcLog").innerText()), "the closing line shows");
  ok(
    /Saved on this device: you finished this scene/.test(await page.locator(".tc-end").innerText()),
    "the end panel says what was saved",
  );
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("accessPracticeLab:v1:prefs")).talkScenes,
  );
  ok(
    Object.keys(saved).join() === "pip-lunch" && /^\d{4}-\d{2}-\d{2}$/.test(saved["pip-lunch"]),
    `only the scene id and day were saved (${JSON.stringify(saved)})`,
  );
  await axe(page, "scene end");

  // read-aloud: stubbed speechSynthesis, spoken after a press only
  await page.getByRole("button", { name: /Play this scene again/ }).click();
  await page.locator("[data-talk-pick]").first().waitFor();
  ok(
    (await page.evaluate(() => window.__spoken.filter((s) => /\w/.test(s.text)).length)) === 0,
    "nothing is read aloud on load",
  );
  await page.locator("[data-talk-hear]").click();
  await page.waitForFunction(() => window.__spoken.some((s) => /want to eat/.test(s.text)));
  const said = (await page.evaluate(() => window.__spoken)).filter((s) => /\w/.test(s.text)); // the lab's one-time unlock utterance is a silent "."
  ok(
    said.every((s) => s.lang === "en-US") &&
      /What do you want to eat/.test(said.map((s) => s.text).join(" ")),
    `Hear speaks the visible line with an English voice (${said.length} utterance)`,
  );
  const before = await page.evaluate(() => window.__cancels);
  await page.locator(".crumbs a").first().click();
  await page.waitForFunction(() => !document.querySelector(".tc-turn"));
  ok((await page.evaluate(() => window.__cancels)) > before, "leaving the scene cancels speech");

  // reduced motion: the speaking animation is off
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lab("talk-characters/pip-lunch?grades=3-5"), { waitUntil: "networkidle" });
  const anim = await page.evaluate(() => {
    const f = document.querySelector(".tc-head .tc-figure");
    f.classList.add("is-speaking");
    return getComputedStyle(f).animationName;
  });
  ok(anim === "none", `reduced motion turns the speaking animation off (${anim})`);

  // sizes and 375px
  const small = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll(".tc button, .tc input, .tc summary, .tc a")) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && r.height < 43.5)
        out.push(`${el.tagName} ${el.textContent.trim().slice(0, 20)} ${Math.round(r.height)}`);
    }
    const tiny = [];
    for (const el of document.querySelectorAll(".tc *")) {
      if (
        [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) &&
        parseFloat(getComputedStyle(el).fontSize) < 15.99
      )
        tiny.push(`${el.className} ${getComputedStyle(el).fontSize}`);
    }
    return { out, tiny };
  });
  ok(
    small.out.length === 0,
    `targets are at least 44px tall (${small.out.slice(0, 3).join("; ") || "all"})`,
  );
  ok(
    small.tiny.length === 0,
    `text is at least 16px (${small.tiny.slice(0, 3).join("; ") || "all"})`,
  );
  await page.setViewportSize({ width: 375, height: 800 });
  ok(
    !(await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )),
    "no horizontal overflow at 375px",
  );
  await page.context().close();

  // ---- 2. typed answer with hostile text, Spanish mode -----------------------------------------------------------
  page = await newPage();
  await page.goto(lab("talk-characters/mari-pencil?grades=3-5&lang=es"), {
    waitUntil: "networkidle",
  });
  ok(
    /borrador/.test(await page.locator(".tc-draft").innerText()),
    "Spanish mode shows the draft note",
  );
  ok(
    /Perdí mi lápiz/.test(await page.locator("#tcLog").innerText()),
    "Spanish shows beside the English",
  );
  await axe(page, "Spanish scene");
  ok(await tabTo(page, ".tc-own summary"), "keyboard reaches the own-words section");
  await page.keyboard.press("Enter");
  const hostile = '<img src=x onerror="window.__pwned=1">  hello '.padEnd(400, "x");
  ok(await tabTo(page, "[data-talk-input]"), "keyboard reaches the typing field");
  await page.keyboard.insertText(hostile);
  ok(
    (await page.locator("[data-talk-input]").inputValue()).length <= 200,
    "the field caps typed text at 200 characters",
  );
  await page.keyboard.press("Enter");
  await page.locator(".tc-you").waitFor();
  const typed = await page.locator(".tc-typed").innerText();
  ok(
    !(await page.evaluate(() => window.__pwned)) &&
      (await page.locator("#tcLog img").count()) === 0,
    "typed markup stays text and does nothing",
  );
  ok(
    typed.length <= 200 && !typed.includes("<"),
    `the typed reply is cleaned and shown back (${typed.length} chars)`,
  );
  ok(
    /I still need a pencil/.test(await page.locator("#tcLog").innerText()),
    "any typed reply goes to the neutral next line",
  );
  ok(
    !(await page.locator("#tcLog .tc-char").allInnerTexts()).join(" ").includes("hello"),
    "no character line repeats what was typed",
  );
  await axe(page, "typed path");
  await page.locator("[data-talk-pick]").click();
  await page.locator(".tc-end").waitFor();
  await page.context().close();

  // ---- 2b. Spanish read-aloud with no Spanish voice, and the display settings --------------------------------
  page = await newPage({}, SPEECH_STUB);
  await page.goto(lab("talk-characters/pip-lunch?grades=3-5&lang=es"), {
    waitUntil: "networkidle",
  });
  await page.locator("[data-talk-hear]").click();
  await page.waitForFunction(() =>
    /no Spanish voice|no tiene voz en español/.test(
      document.getElementById("labLive")?.textContent ?? "",
    ),
  );
  ok(true, "Hear in Spanish mode with no Spanish voice says so instead of staying silent");
  const bigText = await page.evaluate(() => {
    window.lpA11y?.set({ size: 150 });
    return window.lpA11y ? window.lpA11y.get().size : null;
  });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  ok(bigText === 150, `the text-size setting is applied (${bigText}%)`);
  ok(
    !(await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )),
    "no horizontal overflow at 375px with 150% text",
  );
  const clipped = await page.evaluate(
    () =>
      [...document.querySelectorAll(".tc button, .tc-line")].filter(
        (el) => el.scrollWidth > el.clientWidth + 1,
      ).length,
  );
  ok(clipped === 0, `no clipped text at 150% (${clipped})`);
  await axe(page, "150% text, Spanish, 375px");
  await page.context().close();

  // ---- 3. recorded answer with Chromium's fake microphone -------------------------------------------------------
  page = await newPage();
  await page.goto(lab("talk-characters/pip-library?grades=6-8"), { waitUntil: "networkidle" });
  await tabTo(page, ".tc-own summary");
  await page.keyboard.press("Enter");
  ok(await tabTo(page, '[data-act="record"]'), "keyboard reaches Record");
  await page.keyboard.press("Enter");
  await page.locator('[data-act="stop"]').waitFor();
  await page.waitForTimeout(600);
  ok(await tabTo(page, '[data-act="stop"]'), "keyboard reaches Stop");
  await page.keyboard.press("Enter");
  await page.locator('[data-act="listen"]').waitFor();
  ok(
    /Audio stays on this device/.test(await page.locator(".lp-record").innerText()),
    "the record control says audio stays on the device",
  );
  await axe(page, "recording ready");
  ok(await tabTo(page, "[data-talk-voice-go]"), "keyboard reaches Use my recording");
  await page.keyboard.press("Enter");
  await page.locator(".tc-you").waitFor();
  ok(
    /recording stays on this device/.test(await page.locator(".tc-you").innerText()),
    "a recorded answer moves the scene on without saving audio",
  );
  const store = await page.evaluate(async () => ({
    ls: Object.keys(localStorage).filter((k) => /audio|record|blob/i.test(k)),
    dbs: (await indexedDB.databases?.())?.map((d) => d.name) ?? [],
  }));
  ok(
    store.ls.length === 0 && !store.dbs.some((n) => /talk|record/i.test(n)),
    "no recording was written to storage",
  );
  await page.context().close();

  // ---- 4. no speechSynthesis: text only, nothing breaks ---------------------------------------------------------
  page = await newPage({}, () => {
    delete Window.prototype.speechSynthesis;
    try {
      delete window.speechSynthesis;
    } catch {}
  });
  await page.goto(lab("talk-characters/mari-directions?grades=6-8"), { waitUntil: "networkidle" });
  ok(
    !(await page.evaluate(() => "speechSynthesis" in window)),
    "the browser has no speechSynthesis in this run",
  );
  ok(
    (await page.locator("[data-talk-hear]").count()) === 0 &&
      /missed part of the directions/.test(await page.locator("#tcLog").innerText()),
    "no Hear button, and the text line is shown",
  );
  await page.locator("[data-talk-pick]").first().click();
  await page.locator("[data-talk-pick]").first().click();
  await page.locator(".tc-end").waitFor();
  ok(true, "a whole scene works without speech");
  await page.context().close();

  ok(
    foreign.length === 0,
    `nothing leaves the origin and every request is GET (${foreign.slice(0, 3).join(" | ") || "none"})`,
  );
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(" | ") || "none"})`);
} catch (error) {
  failures.push(String(error.message || error).split("\n")[0]);
  console.log(`FAIL ${failures.at(-1)}`);
} finally {
  await browser.close();
  server.close();
}
console.log(failures.length ? `\n${failures.length} FAILED` : "\nall passed");
process.exit(failures.length ? 1 : 0);

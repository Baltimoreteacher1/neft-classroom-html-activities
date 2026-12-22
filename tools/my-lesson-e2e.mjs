#!/usr/bin/env node
// A teacher's own lesson, end to end in a real browser: the classroom teacher page makes it (words suggested, meanings
// edited, saved and reopened), its QR code scans to the same lesson, a student opens it and does all five steps, the
// work is there after a reload, and the board shows it. axe WCAG 2.2 AA, no sideways scroll, no sound, microphone or
// drag needed, and the lesson text is never in a request. SHOTS=<folder> saves screenshots.
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { openLab } from "./lib/access-lab-browser.mjs";

const lab = await openLab("my-lesson-e2e");
const { check, base } = lab;
const KIT = "/access-teacher/classroom/?use=explain";

/** Every request this page makes; a lesson word in one of them would mean the lesson left the device. */
const watch = (page) => {
  const seen = [];
  page.on("request", (r) => seen.push(`${r.url()} ${r.postData() || ""}`));
  return seen;
};
/** True once it is on screen; the page redraws after a click, so ask with a short wait. */
const shows = (locator) =>
  locator
    .first()
    .waitFor({ state: "visible", timeout: 4000 })
    .then(
      () => true,
      () => false,
    );
const scan = async (locator) => {
  const png = PNG.sync.read(await locator.screenshot());
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data || "";
};

// ── the teacher ───────────────────────────────────────────────────────────────
const teacher = await lab.page({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
const sent = watch(teacher);
await teacher.goto(base + KIT, { waitUntil: "load" });
await teacher.waitForSelector("#lcReady ul");
check(
  await teacher.locator("#lcBoard").isHidden(),
  "kit: no board button until the lesson is ready",
);
check(/Add a topic/.test(await teacher.textContent("#lcReady")), "kit: says what is missing");
await teacher.selectOption("#lcGrade", "5");
await teacher.fill("#lcTopic", "photosynthesis");
await teacher.waitForSelector("[data-lc-add]");
await teacher.fill("#lcWords", "chlorophyll, glucose");
await teacher.click('[data-lc-add="sunlight"]');
check(
  /chlorophyll, glucose, sunlight/.test(await teacher.inputValue("#lcWords")),
  "kit: one click on a suggested word adds it",
);
await teacher.fill("#lcQuestion", "How do plants make their own food?");
const meaning = teacher.locator('[data-lc-edit="m"]').first();
check((await meaning.inputValue()).length > 5, "kit: a meaning is suggested");
await meaning.fill("the green part that catches light");
await teacher.waitForSelector("#lcShareQr svg");
const link = await teacher.textContent("#lcLink");
check(/\/access-practice-lab\/my-lesson#l=/.test(link), "kit: the student link is the lesson");
const scanned = await scan(teacher.locator("#lcShareQr svg"));
check(/\/my-lesson#n=\d+$/.test(scanned), `kit: the QR code scans (${scanned.slice(0, 70)})`);
await teacher.click("[data-lc-save]");
await teacher.click("[data-lc-new]");
check((await teacher.inputValue("#lcTopic")) === "", "kit: a new lesson starts empty");
await teacher.click("[data-lc-open-saved]");
await teacher.waitForFunction((l) => document.querySelector("#lcLink").textContent === l, link);
check(
  (await meaning.inputValue()) === "the green part that catches light",
  "kit: a saved lesson comes back with the teacher's meaning",
);
await lab.audit(teacher, "kit 1280", "#customKitSection");
await lab.shot(teacher, "kit");
await teacher.click('a[href="#kitStart"]');
await teacher.emulateMedia({ media: "print" });
await teacher.setViewportSize({ width: 720, height: 960 });
await teacher.evaluate(() => (document.body.dataset.print = "start"));
check(
  (await scan(teacher.locator(".lc-start-qr svg").first())) === scanned,
  "kit: the printed card's code opens the same lesson",
);
const spill = await teacher.evaluate(
  () =>
    [...document.querySelectorAll(".lc-start-card")].filter(
      (c) => c.scrollHeight > c.clientHeight + 1,
    ).length,
);
check(spill === 0, "kit: nothing spills out of a printed card");
check(
  !sent.some((r) => /photosynthesis|chlorophyll|catches/i.test(decodeURIComponent(r))),
  "kit: the lesson is never in a request",
);
check(!teacher.errors.length, `kit: no page errors ${teacher.errors.join("; ")}`);

// ── the student ───────────────────────────────────────────────────────────────
const path = (url) =>
  url.slice(url.indexOf("/access-practice-lab") + "/access-practice-lab".length);
const student = async (width, lang) => {
  const tag = `student ${width} ${lang}`;
  const page = await lab.page({ viewport: { width, height: 844 } }, { langChosen: true, lang });
  const asked = watch(page);
  await lab.open(page, path(scanned));
  await page.waitForSelector("#mlSort-0-know");
  check(/#l=z/.test(page.url()), `${tag}: a scanned link settles on the short spelling`);
  check(
    await shows(page.getByText("the green part that catches light")),
    `${tag}: the teacher's own meaning is there`,
  );
  await lab.audit(page, `${tag} words`);
  await page.focus("#mlSort-1-new");
  await page.keyboard.press("Space");
  check(await page.isChecked("#mlSort-1-new"), `${tag}: words sort by keyboard`);
  await page.click('.ml-next [data-ml="step"]');

  await page.selectOption("#mlSel-a", "chlorophyll");
  await page.selectOption("#mlSel-link", "2");
  await page.selectOption("#mlSel-b", "sunlight");
  await page.click('[data-ml="add"]');
  check(
    await shows(page.locator(".ml-links").getByText("Chlorophyll needs sunlight.")),
    `${tag}: a connection becomes a sentence`,
  );
  await lab.audit(page, `${tag} map`);
  await page.click('[data-step="say"]');
  await lab.audit(page, `${tag} say`);
  await page.click('[data-step="tell"]');

  const tell = async (text) => {
    await page.fill("#mlDraft", text);
    await page.click('[data-ml="tell"]');
    await page.waitForTimeout(250);
    return page.textContent(".ml-card .lc-line");
  };
  check(
    /little more/i.test(await tell("Sunlight helps.")),
    `${tag}: Sol asks a short answer for more`,
  );
  check(
    /because/i.test(
      await tell("Chlorophyll is in the leaf and sunlight is on the leaf every day."),
    ),
    `${tag}: Sol asks for the missing reason`,
  );
  check(
    /glucose/i.test(
      await tell("Chlorophyll takes in sunlight because the plant needs energy to grow."),
    ),
    `${tag}: Sol asks about the word that was new`,
  );
  check(
    /Thank you/i.test(
      await tell(
        "Chlorophyll takes in sunlight because the plant needs energy. Then the plant makes glucose.",
      ),
    ),
    `${tag}: a revised answer gets through`,
  );
  check(
    await shows(page.locator(".ml-notes").getByText("Then the plant makes glucose.")),
    `${tag}: Sol's notes hold the student's sentence`,
  );
  await lab.audit(page, `${tag} tell`);
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#mlDraft");
  check(
    /makes glucose/.test(await page.inputValue("#mlDraft")),
    `${tag}: the work is there after a reload`,
  );
  await page.click('.ml-steps [data-step="done"]');
  check(
    await shows(page.locator("#mlH ~ .ml-final").getByText("Chlorophyll needs sunlight.")),
    `${tag}: the finished page has the connection`,
  );
  await lab.audit(page, `${tag} my page`);
  await lab.shot(page, `student-${width}-${lang}`);
  await lab.open(page, "/my-lesson");
  check(
    await shows(page.getByText(/photosynthesis/i)),
    `${tag}: My lessons lists it without the link`,
  );
  check(
    !asked.some((r) => /photosynthesis|chlorophyll|glucose/i.test(decodeURIComponent(r))),
    `${tag}: the lesson and the work are never in a request`,
  );
  check(!page.errors.length, `${tag}: no page errors ${page.errors.join("; ")}`);
};

// ── the board, and a link that is not a lesson ────────────────────────────────
const board = async () => {
  const page = await lab.page({ viewport: { width: 1280, height: 720 } });
  await page.goto(link.replace("my-lesson#", "my-lesson/board#"));
  await page.waitForSelector(".mlb-join:not([hidden]) svg");
  check(
    (await scan(page.locator(".mlb-join svg"))) === scanned,
    "board: the code on the wall opens the lesson",
  );
  await lab.audit(page, "board", ".mlb");
  for (let i = 0; i < 7; i++) {
    const over = await page.evaluate(() => {
      const s = document.querySelector("[data-mlb-slide]:not([hidden])");
      return s.scrollHeight - s.clientHeight;
    });
    check(over <= 1, `board: slide ${i + 1} fits the screen (${over}px)`);
    await page.keyboard.press("ArrowRight");
  }
  check(
    (await page.textContent("[data-mlb-count]")).trim() === "7 / 7",
    "board: the arrow keys move it and it stops at the end",
  );
  await page.keyboard.press("Escape");
  await page.waitForSelector("#mlSort-0-know");
  check(!page.errors.length, `board: no page errors ${page.errors.join("; ")}`);
};
const broken = async () => {
  const page = await lab.page();
  await lab.open(page, "/my-lesson#l=zbroken");
  await lab.audit(page, "a broken link");
  check(
    (await page.locator(".ml a, .ml button, .ml input").count()) > 0,
    "a broken link: the page offers a way on",
  );
  check(!page.errors.length, `a broken link: no page errors ${page.errors.join("; ")}`);
};
await Promise.all([student(1280, "en"), student(390, "bi"), board(), broken()]).catch((e) =>
  check(false, e.message.split("\n")[0]),
);
await lab.close();

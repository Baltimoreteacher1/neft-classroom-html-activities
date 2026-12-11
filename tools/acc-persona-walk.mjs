#!/usr/bin/env node
// Persona walkthroughs for the picture layer (docs/activity-enhancements/personas): a level-1 grade-3 newcomer on a
// phone (touch), a grade-5 student on a 1366x768 Chromebook, a grade-8 student with the contrast theme and keyboard only.
// Prints where each one's first action lands and saves screenshots. node tools/acc-persona-walk.mjs
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const OUT = "docs/activity-enhancements/personas";
const { server, base } = await serveAccess();
const b = await chromium.launch();
const SPEECH = `Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{speaking:false,paused:false,getVoices:()=>[],addEventListener(){},removeEventListener(){},cancel(){},pause(){},resume(){},speak(u){setTimeout(()=>u.onend&&u.onend({}),400)}}});`;
const start = async (p, set, mode = "formative") => {
  await p.goto(`${base}/access-practice-lab/assess/${set}?mode=${mode}`, {
    waitUntil: "networkidle",
  });
  if (await p.locator("#accTimer").count()) await p.locator("#accTimer").uncheck();
  await p.locator("[data-act=begin]").click();
  await p.locator(".acc-stem").waitFor();
};
// 1. Level-1 grade-3 newcomer, phone, touch
{
  const ctx = await b.newContext({
    viewport: { width: 375, height: 740 },
    hasTouch: true,
    isMobile: true,
  });
  await ctx.addInitScript(SPEECH);
  const p = await ctx.newPage();
  await start(p, "b35-listen-01");
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: `${OUT}/p1-newcomer-first-screen.jpg`, type: "jpeg", quality: 60 });
  await p.locator("[data-act=listen-play]").tap();
  await p.waitForTimeout(100);
  await p.locator("[data-act=listen-play]").scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${OUT}/p1-newcomer-playing.jpg`, type: "jpeg", quality: 60 });
  await p.locator(".acc-choice input").nth(1).tap();
  await p.locator("[data-act=check]").tap();
  await p.locator(".acc-feedback").waitFor();
  await p.locator(".acc-feedback").scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${OUT}/p1-newcomer-feedback.jpg`, type: "jpeg", quality: 60 });
  console.log(
    "P1",
    await p.evaluate(() => ({
      playTop: Math.round(
        document.querySelector("[data-act=listen-play]").getBoundingClientRect().top + scrollY,
      ),
      checkTop: Math.round(
        document.querySelector(".acc-feedback").getBoundingClientRect().top + scrollY,
      ),
      pageH: document.documentElement.scrollHeight,
    })),
  );
  await ctx.close();
}
// 2. Level-3 grade-5, Chromebook 1366x768
{
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript(SPEECH);
  const p = await ctx.newPage();
  await start(p, "b35-read-01");
  await p.locator(".acc-qdot").nth(3).click();
  await p.locator(".acc-stem").waitFor();
  await p.evaluate(() =>
    scrollTo(0, document.querySelector("#accCanvas").getBoundingClientRect().top + scrollY - 8),
  );
  await p.screenshot({ path: `${OUT}/p2-chromebook-sort.jpg`, type: "jpeg", quality: 60 });
  console.log(
    "P2 sort visible in one screen:",
    await p.evaluate(() => {
      const z = [...document.querySelectorAll(".acc-zone")].at(-1).getBoundingClientRect();
      return { lastZoneBottom: Math.round(z.bottom), vh: innerHeight };
    }),
  );
  await ctx.close();
}
// 3. Level-5 grade-8, high contrast, keyboard only
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, forcedColors: "none" });
  await ctx.addInitScript(() =>
    localStorage.setItem("accessPracticeLab:v1:prefs", JSON.stringify({ theme: "contrast" })),
  );
  const p = await ctx.newPage();
  await p.goto(`${base}/access-practice-lab/assess/b68-read-01?mode=summative`, {
    waitUntil: "networkidle",
  });
  await p.evaluate(() => document.documentElement.setAttribute("data-comfort-theme", "contrast"));
  await p.locator("#accTimer").focus();
  await p.keyboard.press("Space");
  await p.locator("[data-act=begin]").focus();
  await p.keyboard.press("Enter");
  await p.locator(".acc-stem").waitFor();
  const order = [];
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press("Tab");
    const d = await p.evaluate(() => {
      const e = document.activeElement;
      return `${e.tagName.toLowerCase()}${e.className ? "." + String(e.className).split(" ")[0] : ""}:${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 28)}`;
    });
    order.push(d);
    if (/acc-choice|input/.test(d) && /radio|input/.test(d)) break;
  }
  console.log("P3 tabs to first answer:", order.length, "\n  " + order.join("\n  "));
  await p.screenshot({ path: `${OUT}/p3-contrast-keyboard.jpg`, type: "jpeg", quality: 60 });
  await ctx.close();
}
await b.close();
server.close();

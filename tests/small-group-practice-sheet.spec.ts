import { expect, test } from "@playwright/test";

const SHEET = "/lessons/6-8-group1/practice.html";
const SORT = "/lessons/2-1-group1/practice.html";

test("student can read a matching example, choose an answer by keyboard, and resume", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(SHEET);

  const hint = page.getByRole("button", { name: "Hint for problem 1", exact: true });
  await hint.press("Enter");
  await expect(page.getByRole("button", { name: "Hide hint for problem 1", exact: true })).toHaveAttribute("aria-expanded", "true");
  const example = page.locator("#sp-help-1").getByRole("button", { name: "Review example" });
  await example.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Worked example" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("li:visible")).toHaveCount(1);
  await expect(dialog.locator("li").first()).toHaveText(
    (await page.locator(".sp-model-steps > li").first().textContent()) || "",
  );
  await dialog.getByRole("button", { name: "Show next step" }).press("Enter");
  await expect(dialog.locator("li:visible")).toHaveCount(2);
  await dialog.getByRole("button", { name: "Start over" }).press("Enter");
  await expect(dialog.locator("li:visible")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(example).toBeFocused();

  await page.getByRole("button", { name: "Hint for problem 2", exact: true }).press("Enter");
  await expect(page.locator("#sp-help-2").getByRole("button", { name: "Review example" })).toHaveCount(0);
  const answer = page.getByRole("radiogroup", { name: "Answer to problem 2", exact: true });
  await answer.getByRole("radio").first().press("Space");
  await answer.getByRole("radio").first().press("ArrowDown");
  await expect(answer.getByRole("radio").nth(1)).toBeChecked();
  await page.getByRole("textbox", { name: "Show your work for problem 1", exact: true }).fill("I compared the two sums.");
  await page.getByRole("tab", { name: /Part 3/ }).click();
  await page.getByRole("textbox", { name: /^Blank 1\./ }).fill("value");
  await expect(page.locator("#sp-save-indicator")).toHaveText("Saved on this device");

  await page.reload();
  await expect(page.getByRole("textbox", { name: /^Blank 1\./ })).toHaveValue("value");
  await page.getByRole("tab", { name: /Part 1/ }).click();
  await expect(answer.getByRole("radio").nth(1)).toBeChecked();
  await expect(page.getByRole("textbox", { name: "Show your work for problem 1", exact: true })).toHaveValue("I compared the two sums.");
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(noOverflow).toBe(true);

  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".sp-work-toolbar")).toBeHidden();
  await expect(page.locator(".sp-meta").first()).toBeVisible();
  await expect(page.locator(".sp-cloze-print").first()).toHaveText("value");
  await expect(page.locator(".sp-choice-input").first()).toBeHidden();
});

test("the printable sorting activity takes the categories from its lesson", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SORT);
  await page.getByRole("tab", { name: /Part 2/ }).click();
  const first = page.getByRole("radiogroup", { name: /How many points does each player/ });
  await expect(first).toBeVisible();
  const options = first.getByRole("radio");
  await expect(options).toHaveCount(2);
  await expect(first.locator("label").first()).toHaveText(/Statistical/i);
  await options.first().check();
  const value = await options.first().inputValue();
  await page.reload();
  await expect(options.first()).toBeChecked();

  await page.emulateMedia({ media: "print" });
  await expect(first).toBeHidden();
  await expect(page.locator(".sp-sort .sp-blank").first()).toHaveText(value);
  await expect(page.getByText("Sort it again — on paper this time", { exact: true })).toBeVisible();
});

test("blocked storage keeps the worksheet usable and reports that it cannot save", async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("ewl_practice_")) throw new Error("Test: storage unavailable");
      return setItem.call(this, key, value);
    };
  });
  await page.goto(SHEET);
  await expect(page.locator("#sp-save-indicator")).toHaveText("Saving is off on this device");
  const response = page.getByRole("textbox", { name: "Show your work for problem 1", exact: true });
  await response.fill("I can still work here.");
  await expect(response).toHaveValue("I can still work here.");
  await expect(page.locator("#sp-save-indicator")).toHaveText("Could not save on this device");
});

test("a scratchpad sketch survives reload and Escape returns focus", async ({ page }) => {
  await page.goto(SHEET);
  const scratchpad = page.getByRole("button", { name: /Scratchpad/ });
  await scratchpad.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Scratchpad" });
  const canvas = dialog.locator("canvas");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 35, box.y + 35, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(scratchpad).toBeFocused();

  await page.reload();
  await scratchpad.press("Enter");
  await expect.poll(() => canvas.evaluate((el) => {
    const context = el.getContext("2d");
    return context?.getImageData(0, 0, 70, 70).data.some((value) => value > 0);
  })).toBe(true);
});

test("a guided step keeps its answer hidden until asked, and paper still prints it", async ({ page }) => {
  await page.goto("/lessons/4-3-group2/practice.html");
  const check = page.getByRole("button", { name: /^Check this step: Divide 100% and 220 by 10/ });
  const answer = page.locator(`#${await check.getAttribute("aria-controls")}`);
  await expect(answer).toBeHidden();
  await check.press("Enter");
  await expect(answer).toHaveText("(22)");
  await expect(answer).toBeVisible();
  await page.reload();
  await page.emulateMedia({ media: "print" });
  await expect(answer).toBeVisible();
});

test("tapping a bank word fills the next blank and saves it", async ({ page }) => {
  await page.goto("/lessons/4-3-group2/practice.html");
  await page.getByRole("tab", { name: /Part 3/ }).click();
  await page.getByRole("button", { name: /^estimate/ }).click();
  const blanks = page.locator(".sp-cloze-input");
  await expect(blanks.nth(0)).toHaveValue("estimate");
  await blanks.nth(2).focus();
  await page.getByRole("button", { name: /^compatible numbers/ }).click();
  await expect(blanks.nth(2)).toHaveValue("compatible numbers");
  await page.reload();
  await expect(blanks.nth(0)).toHaveValue("estimate");
  await expect(blanks.nth(2)).toHaveValue("compatible numbers");
});

test("a carried question shows the story it depends on", async ({ page }) => {
  await page.goto("/lessons/4-3-group2/practice.html");
  await page.getByRole("tab", { name: /Part 4/ }).click();
  const task = page.locator(".sp-task", { hasText: "So what do you actually pay for the game?" });
  await expect(task.locator(".sp-story")).toContainText("$40");
});

/** A "Math at the table" page opens on its own front door; the full lesson a gate drives is behind "All lesson tools". */
export async function openAllTools(page) {
  // The button is in the HTML from the start, but a tap does nothing until the launcher script has run.
  await page.waitForLoadState("load");
  const button = "#family_table [data-ft-more-btn]";
  const closed = page.locator(`${button}[aria-expanded="false"]`);
  if (!(await closed.isVisible())) return;
  await closed.click();
  await page.locator(`${button}[aria-expanded="true"]`).waitFor();
  // Opening them scrolls down; a gate reads the page from the top, as it first arrives.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

// A page's entry chunk runs that page's startup code. If another chunk imports it, even for one build helper, the code
// runs on pages it was never written for. On 2026-12-04 the bundler put its namespace helper inside the Live Class
// Snapshot entry, every lesson imported it, and every lesson loaded blank. Fail the build instead of publishing that.

/** @param {Record<string, any>} bundle Rollup/Rolldown output bundle */
export function importedPageEntries(bundle) {
  const pages = new Set(
    Object.values(bundle)
      .filter((c) => c.type === "chunk" && c.isEntry && c.facadeModuleId?.endsWith(".html"))
      .map((c) => c.fileName),
  );
  return Object.values(bundle)
    .filter((c) => c.type === "chunk")
    .flatMap((c) =>
      c.imports.filter((dep) => pages.has(dep)).map((dep) => `${c.fileName} imports ${dep}`),
    );
}

export const pageEntryGuard = () => ({
  name: "page-entry-guard",
  generateBundle(_options, bundle) {
    const bad = importedPageEntries(bundle);
    if (bad.length)
      this.error(
        `a page's entry chunk is shared with other pages:\n  ${bad.slice(0, 8).join("\n  ")}`,
      );
  },
});

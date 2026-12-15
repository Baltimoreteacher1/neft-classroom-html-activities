// The site's vendored browser libraries in node. This package is "type": "module", so a UMD file cannot be required
// directly; it is evaluated here with the CommonJS names it looks for. Tests and the fixture script only.
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const DIR = new URL("../../../assets/vendor/", import.meta.url);
function umd(file) {
  const module = { exports: {} };
  const code = fs.readFileSync(new URL(file, DIR), "utf8");
  new Function("module", "exports", "require", code)(module, module.exports, require);
  return module.exports;
}
export const jspdf = () => umd("jspdf-2.5.1.umd.min.js").jsPDF;
export function pdfjs() {
  globalThis.pdfjsWorker ||= umd("pdfjs-3.11.174.worker.min.js"); // found by PDF.js when there is no Worker
  return umd("pdfjs-3.11.174.min.js");
}

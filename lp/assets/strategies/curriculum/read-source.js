// The one import engine for lessons and curriculum: a teacher's file or pasted text in, plain text, tables and
// pictures out. Everything happens on this device. What a file says is data: it is never run or followed, and a page
// must escape it when showing it.
import { scanIdentifiers } from "./identifiers.js";
import { hashText, LIMITS, makeBudget, SourceError } from "./limits.js";
import { SOURCE_ERRORS, SOURCE_WARNINGS } from "./source-errors.js";
import { finish, kindOfName, parseBytes } from "./parse-bytes.js";
import { textParts } from "./text.js";

export { LIMITS, SOURCE_ERRORS, SOURCE_WARNINGS, SourceError, scanIdentifiers };
/** For <input type="file" accept>. */
export const ACCEPT = ".pptx,.docx,.pdf,.xlsx,.csv,.tsv,.txt,.md";

const aborted = () => new DOMException("Stopped", "AbortError");

/** Start the reader worker; null when this browser or policy does not allow one. */
function startWorker() {
  if (typeof Worker !== "function") return Promise.resolve(null);
  return new Promise((resolve) => {
    let worker;
    try {
      worker = new Worker(new URL("./read-worker.js", import.meta.url), { type: "module" });
    } catch {
      return resolve(null);
    }
    const give = (value) => {
      clearTimeout(timer);
      if (!value) worker.terminate();
      resolve(value);
    };
    const timer = setTimeout(() => give(null), 6000);
    worker.onerror = () => give(null);
    worker.onmessage = () => give(worker);
  });
}

function readInWorker(worker, u8, name, { limits, signal, onProgress }) {
  return new Promise((resolve, reject) => {
    const end = (fn, value) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      worker.terminate();
      fn(value);
    };
    const stop = () => end(reject, aborted());
    const timer = setTimeout(
      () => end(reject, new SourceError("timeout")),
      { ...LIMITS, ...limits }.ms,
    );
    signal?.addEventListener("abort", stop);
    worker.onerror = () => end(reject, new SourceError("corrupt", "the reader stopped"));
    worker.onmessage = ({ data }) => {
      if (data.progress) onProgress?.(data.progress);
      else if (data.source) end(resolve, data.source);
      else if (data.code) end(reject, new SourceError(data.code, data.detail));
    };
    worker.postMessage({ buffer: u8.buffer, name, limits }, [u8.buffer]);
  });
}

/**
 * Read a File (or anything with name, size and arrayBuffer()). Rejects with SourceError (show SOURCE_ERRORS[err.code])
 * or, when `signal` fires, an AbortError. onProgress gets {done, total} in slides, pages or sheets.
 */
export async function readSource(file, opts = {}) {
  const { signal, limits } = opts;
  if (signal?.aborted) throw aborted();
  const name = String(file?.name || "");
  const { kind } = kindOfName(name);
  if (file.size > { ...LIMITS, ...limits }.fileBytes) throw new SourceError("size");
  const u8 = new Uint8Array(await file.arrayBuffer());
  if (signal?.aborted) throw aborted();
  // PDF.js starts a worker of its own, so a PDF is driven from here.
  const worker = kind === "pdf" ? null : await startWorker();
  if (signal?.aborted) {
    worker?.terminate();
    throw aborted();
  }
  return worker ? readInWorker(worker, u8, name, opts) : parseBytes(u8, name, opts);
}

/** Pasted text as a Source, at once. */
export function readText(text, { name = "", limits } = {}) {
  const budget = makeBudget(limits);
  const raw = String(text ?? "");
  if (raw.length > budget.lim.textChars) throw new SourceError("size");
  const warnings = new Set();
  const parts = textParts(raw, budget, (c) => warnings.add(c));
  return finish({ id: `s-${hashText(raw)}`, name, kind: "text", parts, warnings });
}

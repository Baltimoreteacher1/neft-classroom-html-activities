// Module worker: unpacks and reads one Office or text file away from the page. It has no access to the page or its
// storage, and the page ends it when the file is done, stopped or too slow.
import { parseBytes } from "./parse-bytes.js";

self.addEventListener("message", async ({ data }) => {
  try {
    const source = await parseBytes(new Uint8Array(data.buffer), data.name, {
      limits: data.limits,
      onProgress: (progress) => self.postMessage({ progress }),
    });
    const buffers = new Set(source.parts.flatMap((p) => p.images.map((i) => i.bytes.buffer)));
    self.postMessage({ source }, [...buffers]);
  } catch (err) {
    self.postMessage({ code: err?.code || "corrupt", detail: String(err?.message || "") });
  }
});
self.postMessage({ ready: true });

// Static exports for the Visual Model Builder (models/lib/export.js): SVG file, PNG image, Word (.docx through
// the site's NeftDocx writer in /assets/docx-export.js) and print / Save as PDF. Every export is a still picture;
// the interactive model lives only on the web page.

export function download(blob, name) {
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob),
    download: name,
  });
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}

export const svgBlob = (svg) => new Blob([svg], { type: "image/svg+xml" });

const sizeOf = (svg) => {
  const m = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg);
  return m ? { w: Number(m[1]), h: Number(m[2]) } : { w: 720, h: 400 };
};

/** Renders a self-contained SVG string to a PNG blob at `scale` times its size. */
export async function svgToPng(svg, scale = 2) {
  const { w, h } = sizeOf(svg);
  const url = URL.createObjectURL(svgBlob(svg));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), {
      width: w * scale,
      height: h * scale,
    });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
    if (!blob) throw new Error("PNG export failed");
    return { blob, w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

let docxReady;
function loadDocx() {
  if (globalThis.NeftDocx?.exportBlocks) return Promise.resolve(globalThis.NeftDocx);
  docxReady ||= new Promise((done, fail) => {
    const s = Object.assign(document.createElement("script"), { src: "/assets/docx-export.js" });
    s.onload = () =>
      globalThis.NeftDocx?.exportBlocks
        ? done(globalThis.NeftDocx)
        : fail(new Error("Word export unavailable"));
    s.onerror = () => fail(new Error("Word export unavailable"));
    document.head.append(s);
  });
  return docxReady;
}

/** Word file: title, the picture (PNG), then plain lines (directions, question, frame). */
export async function exportDocx({ title, svg, alt, lines = [], filename }) {
  const [docx, png] = await Promise.all([loadDocx(), svgToPng(svg, 2)]);
  const data = new Uint8Array(await png.blob.arrayBuffer());
  docx.exportBlocks(
    [
      { t: "title", text: title },
      { t: "image", data, w: png.w, h: png.h, alt },
      ...lines.filter(Boolean).map((text) => ({ t: "p", text })),
    ],
    filename || title,
  );
}

/** Prints only the picture and its lines (the browser's print dialog also saves a PDF). */
export function printPicture({ title, svg, lines = [] }) {
  document.querySelector(".vm-print")?.remove();
  const sheet = document.createElement("section");
  sheet.className = "vm-print";
  sheet.innerHTML = `<h1></h1><div class="vm-print-pic">${svg}</div>`;
  sheet.querySelector("h1").textContent = title;
  for (const text of lines.filter(Boolean))
    sheet.append(Object.assign(document.createElement("p"), { textContent: text }));
  document.body.append(sheet);
  document.body.classList.add("vm-printing");
  const done = () => {
    document.body.classList.remove("vm-printing");
    sheet.remove();
    removeEventListener("afterprint", done);
  };
  addEventListener("afterprint", done);
  print();
}

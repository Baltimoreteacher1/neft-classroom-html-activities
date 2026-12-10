// Book Maker progress on this device: which idea, the step the student is on and what they chose per page. The book
// itself is saved in IndexedDB (db.js) after every change; this small record lets the guided maker reopen where the
// student stopped. Storage can be blocked (private windows): every access is guarded and the maker still works.
const KEY = (id) => `accessPracticeLab:v1:bookMaker:${id}`;

export function readMaker(id) {
  if (!id) return null;
  try {
    const s = JSON.parse(localStorage.getItem(KEY(id)) || "null");
    return s && typeof s === "object" && Array.isArray(s.pages) ? s : null;
  } catch {
    return null;
  }
}

export function writeMaker(s) {
  try {
    localStorage.setItem(KEY(s.bookId), JSON.stringify(s));
  } catch {}
}

/** A book made in the maker that has not moved to the full editor: the shelf reopens it in the maker. */
export const inMaker = (id) => {
  const s = readMaker(id);
  return !!s && !s.graduated;
};

/** The student chose the full editor: from now on the book opens there and the maker never rewrites its pages. */
export function graduate(id) {
  const s = readMaker(id);
  if (s) writeMaker({ ...s, graduated: true });
}

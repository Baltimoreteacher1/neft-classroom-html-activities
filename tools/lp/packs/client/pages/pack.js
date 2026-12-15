// /strategies/packs/<id>/: the buttons on a teacher's pack page. The page itself is static; this adds the week plan,
// favorites, the share link, the Word file and the teacher notes.
import { copyText, printOnly } from "../../lib.js";
import { $, esc, pageData, t, today } from "../ui.js";
import { isFavorite, toggleFavorite, ws } from "./pk-common.js";
import { packDoc, scriptSections } from "./pk-export.js";
import { fetchNotes, notesHtml, notesSection } from "./pk-notes.js";
import { announce, docxOrPrint } from "./pln-common.js";

const root = $("[data-pk-pack]");
const data = pageData("pk-data");
const status = $("[data-pk-status]");
const favBtn = $("[data-pk-fav]");
const notesBtn = $("[data-pk-notes]");
const notesOut = $("[data-pk-notes-out]");
let notes = null;

function paintFav() {
  const on = isFavorite(data.row.id);
  favBtn.setAttribute("aria-pressed", String(on));
  favBtn.textContent = t(on ? "ss.pack.saved" : "ss.pack.save");
}

async function addToWeek() {
  try {
    const { addPackToWeek } = await import("../week-model.js");
    const result = addPackToWeek(ws, data.row, { today: today() });
    // The model may report a failed save (storage full or blocked); never claim a save that did not happen.
    if (result === false || result?.ok === false) throw new Error("not saved");
    status.innerHTML = `${esc(t("ss.pack.added"))} <a href="/strategies/week/">${esc(t("ss.pack.openWeek"))}</a>`;
  } catch (err) {
    console.error(err);
    announce(status, t("ss.pack.addFailed"));
  }
}

async function exportWord() {
  const doc = packDoc(
    { ...data, scripts: scriptSections(data) },
    notes ? notesSection(notes, data.row) : null,
  );
  // docxOrPrint falls back to print with a message from the planner's strings, so check the bundle here first.
  const ready = await import("/lp/assets/strategies/export.bundle.js").then(
    (m) => typeof m.makeDocx === "function",
    () => false,
  );
  if (!ready) {
    announce(status, t("ss.pack.docxFailed"));
    printOnly(root);
    return;
  }
  if (await docxOrPrint(doc, root))
    announce(status, t(notes ? "ss.pack.docxDoneNotes" : "ss.pack.docxDone"));
}

function paintNotes() {
  if (notes) notesOut.innerHTML = notesHtml(notes, data.row);
}
async function toggleNotes() {
  const open = notesBtn.getAttribute("aria-expanded") === "true";
  if (!open && !notes) {
    notesBtn.setAttribute("aria-disabled", "true");
    try {
      notes = await fetchNotes(data.row.id);
      paintNotes();
    } catch (err) {
      announce(status, t(err.missing ? "ss.pack.notes.missing" : "ss.pack.notes.failed"));
      notesOut.innerHTML = `<p class="note amber">${esc(t(err.missing ? "ss.pack.notes.missing" : "ss.pack.notes.failed"))}</p>`;
      notesOut.hidden = false;
      return;
    } finally {
      notesBtn.removeAttribute("aria-disabled");
    }
  }
  notesOut.hidden = open;
  notesBtn.setAttribute("aria-expanded", String(!open));
  notesBtn.textContent = t(open ? "ss.pack.notes.show" : "ss.pack.notes.hide");
  if (!open) notesOut.focus();
}

if (root && data) {
  const on = (sel, fn) => {
    const b = $(sel);
    b.hidden = false;
    b.addEventListener("click", fn);
  };
  on("[data-pk-add]", addToWeek);
  on("[data-pk-fav]", () => {
    const now = toggleFavorite(data.row.id);
    announce(status, t(now ? "ss.pack.savedMsg" : "ss.pack.unsavedMsg"));
  });
  on("[data-pk-share]", async () => {
    const url = new URL(data.row.s, location.origin).href;
    status.textContent = (await copyText(url))
      ? t("ss.pack.shared", { url })
      : t("ss.pack.shareCopy", { url });
  });
  on("[data-pk-docx]", exportWord);
  on("[data-pk-notes]", toggleNotes);
  paintFav();
  ws.subscribe(paintFav);
  document.addEventListener("lp:lang", () => {
    paintFav();
    paintNotes();
    if (notesBtn.getAttribute("aria-expanded") === "true")
      notesBtn.textContent = t("ss.pack.notes.hide");
  });
}

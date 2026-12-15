// /strategies/packs/: filters and favorites on the static catalog. Filters stay in the URL, cards are shown or hidden
// but never rebuilt, so the page still lists every pack without this script.
import { $, esc, t } from "../ui.js";
import { isFavorite, toggleFavorite, ws } from "./pk-common.js";
import { keepFocus } from "./pln-common.js";

const KEYS = ["grade", "subject", "skill", "use"];
const root = $("[data-pk-catalog]");
const form = $("[data-pk-filters]");
const cards = [...document.querySelectorAll("[data-pack]")];

/** The filters in the URL that this catalog really offers; anything else is ignored. */
function fromUrl() {
  const q = new URLSearchParams(location.search);
  for (const k of KEYS) {
    const sel = form.elements[k];
    const v = q.get(k) || "";
    sel.value = [...sel.options].some((o) => o.value === v) ? v : "";
  }
  form.elements.show.checked = q.get("show") === "saved";
}
function read() {
  const f = Object.fromEntries(KEYS.map((k) => [k, form.elements[k].value]));
  return { ...f, saved: form.elements.show.checked };
}
function toUrl(f) {
  // Other parameters (?demo=1) are not ours to drop.
  const q = new URLSearchParams(location.search);
  for (const k of KEYS) f[k] ? q.set(k, f[k]) : q.delete(k);
  f.saved ? q.set("show", "saved") : q.delete("show");
  const s = q.toString();
  history.replaceState(null, "", `${location.pathname}${s ? `?${s}` : ""}${location.hash}`);
}
function matches(d, f) {
  const [min, max] = d.grades.split("-").map(Number);
  return (
    (!f.grade || (Number(f.grade) >= min && Number(f.grade) <= max)) &&
    (!f.subject || d.subject === f.subject) &&
    (!f.skill || d.domains.split(" ").includes(f.skill)) &&
    (!f.use || d.klu === f.use) &&
    (!f.saved || isFavorite(d.pack))
  );
}

function apply() {
  const f = read();
  let n = 0;
  for (const c of cards) {
    c.hidden = !matches(c.dataset, f);
    if (!c.hidden) n++;
  }
  for (const g of root.querySelectorAll("[data-pk-group]"))
    g.hidden = !g.querySelector("[data-pack]:not([hidden])");
  const count = $("[data-pk-count]");
  const text = t("ss.pack.count", { n, total: cards.length });
  if (count.textContent !== text) count.textContent = text;
  $("[data-pk-empty]").hidden = n > 0;
}
function paint() {
  keepFocus(() => {
    for (const c of cards) {
      const id = c.dataset.pack;
      const on = isFavorite(id);
      const name = esc(
        [...c.querySelectorAll(".card-link span")].find((s) => getComputedStyle(s).display !== "none")
          ?.textContent || "",
      );
      c.querySelector("[data-pk-tools]").innerHTML =
        `<button type="button" class="btn small secondary" data-focus="fav-${esc(id)}" data-pk-fav="${esc(id)}" aria-pressed="${on}">${esc(t(on ? "ss.pack.saved" : "ss.pack.save"))}<span class="visually-hidden">: ${name}</span></button>`;
    }
  });
  apply();
}

if (root && form) {
  form.hidden = false;
  fromUrl();
  form.addEventListener("change", () => {
    toUrl(read());
    apply();
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("reset", () =>
    setTimeout(() => {
      toUrl(read());
      apply();
      form.elements.grade.focus();
    }),
  );
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pk-fav]");
    if (b) toggleFavorite(b.dataset.pkFav);
  });
  addEventListener("popstate", () => {
    fromUrl();
    apply();
  });
  document.addEventListener("lp:lang", paint);
  ws.subscribe(paint);
  paint();
}

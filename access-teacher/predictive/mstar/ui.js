// Small presentation helpers for the MSTAR lab. Text always becomes a text node; nothing here uses innerHTML.
import { h, s } from "../dom.js";

export const BAND_COLORS = {
  entering: "#8a5a44",
  emerging: "#b06a3b",
  developing: "#1a7f7b",
  expanding: "#1fa6a2",
  bridging: "#17324d",
  none: "#7d8a96",
};

export const DOMAIN_ORDER = ["Listening", "Speaking", "Reading", "Writing"];

export const pill = (text, kind = "") => h("span", { class: `msx-pill${kind ? ` is-${kind}` : ""}` }, text);

export function field(label, control, { hint = null, id = null } = {}) {
  const ctl = h("label", { class: "msx-field", for: id || undefined }, h("span", { class: "msx-field-label" }, label), control);
  if (!hint) return ctl;
  return h("div", { class: "msx-field-wrap" }, ctl, h("p", { class: "msx-hint" }, hint));
}

export const select = (options, { id, value, onChange, label = null }) => {
  const el = h(
    "select",
    { id, class: "msx-select", on: { change: (e) => onChange?.(e.target.value) } },
    options.map((o) =>
      h("option", { value: o.value, selected: String(o.value) === String(value) }, o.label),
    ),
  );
  if (!label) return el;
  return h("div", { class: "msx-field-wrap" }, h("label", { class: "msx-field", for: id }, h("span", { class: "msx-field-label" }, label), el));
};

export const button = (text, onClick, { kind = "", id = null, ariaLabel = null, disabled = false, submit = false } = {}) =>
  h(
    "button",
    {
      type: submit ? "submit" : "button",
      id,
      class: `btn msx-btn${kind ? ` ${kind}` : ""}`,
      "aria-label": ariaLabel || undefined,
      disabled,
      on: typeof onClick === "function" ? { click: onClick } : undefined,
    },
    text,
  );

/** A horizontal bar for one WIDA level (1-6) with the value printed, so colour is never the only signal. */
export function levelBar(domain, level, { max = 6 } = {}) {
  const pct = level == null ? 0 : Math.max(0, Math.min(1, level / max));
  return h(
    "div",
    { class: "msx-bar-row" },
    h("span", { class: "msx-bar-label" }, domain),
    h(
      "span",
      { class: "msx-bar-track", role: "img", "aria-label": level == null ? `${domain}: no level reported` : `${domain}: level ${level.toFixed(1)} of ${max}` },
      h("span", { class: "msx-bar-fill", style: `width:${Math.round(pct * 100)}%` }),
    ),
    h("span", { class: "msx-bar-value" }, level == null ? "—" : level.toFixed(1)),
  );
}

/** Domain profile as text plus bars. Screen readers get the table; sighted users get the bars. */
export function domainProfileBars(levels = {}) {
  return h(
    "div",
    { class: "msx-bars" },
    DOMAIN_ORDER.map((d) => levelBar(d, levels[d] ?? null)),
  );
}

/** A tiny distribution chart for ordered categories (levels, bands). Pure SVG, labelled by a caption. */
export function barChart({ data, caption, maxValue, unit = "" }) {
  const w = 360;
  const barH = 22;
  const gap = 8;
  const height = data.length * (barH + gap) + 8;
  const max = maxValue || Math.max(1, ...data.map((d) => d.value));
  return h(
    "figure",
    { class: "msx-figure" },
    h(
      "svg",
      { viewBox: `0 0 ${w} ${height}`, class: "msx-svg", role: "img", "aria-label": caption },
      data.map((d, i) =>
        s(
          "g",
          { transform: `translate(0 ${i * (barH + gap)})` },
          s("text", { x: 0, y: 15, class: "msx-svg-label" }, d.label),
          s("rect", { x: 120, y: 0, width: w - 160, height: barH, rx: 4, class: "msx-svg-track" }),
          s("rect", {
            x: 120,
            y: 0,
            width: Math.max(2, ((d.value / max) * (w - 160)) || 0),
            height: barH,
            rx: 4,
            class: "msx-svg-bar",
            style: d.color ? `fill:${d.color}` : "",
          }),
          s("text", { x: w - 34, y: 15, class: "msx-svg-value" }, `${d.value}${unit}`),
        ),
      ),
    ),
    h("figcaption", { class: "msx-caption" }, caption),
  );
}

/** Section with a heading level, an id for aria-labelledby and an optional aside. */
export function section(id, heading, lead, ...kids) {
  const titleId = `${id}-title`;
  return h(
    "section",
    { class: "msx-section", id, "aria-labelledby": titleId },
    h("div", { class: "msx-section-head" }, h("h2", { id: titleId, tabindex: "-1" }, heading), lead ? h("p", { class: "msx-lead" }, lead) : null),
    ...kids.filter(Boolean),
  );
}

export function card(title, ...kids) {
  return h("article", { class: "msx-card" }, title ? h("h3", {}, title) : null, ...kids.filter(Boolean));
}

export function note(text, kind = "info") {
  return h("p", { class: `msx-note is-${kind}`, role: kind === "warn" ? "note" : undefined }, text);
}

export function definitionList(rows) {
  return h(
    "dl",
    { class: "msx-dl" },
    rows.filter(Boolean).map((r) => h("div", {}, h("dt", {}, r[0]), h("dd", {}, r[1]))),
  );
}

export function details(summary, ...kids) {
  return h("details", { class: "msx-details" }, h("summary", {}, summary), h("div", { class: "msx-details-body" }, ...kids.filter(Boolean)));
}

export const dataTable = (caption, headers, rows) =>
  h(
    "div",
    { class: "msx-table-wrap", role: "region", "aria-label": caption, tabindex: "0" },
    h(
      "table",
      { class: "msx-table" },
      h("caption", {}, caption),
      h("thead", {}, h("tr", {}, headers.map((x) => h("th", { scope: "col" }, x)))),
      h(
        "tbody",
        {},
        rows.map((r) => h("tr", {}, r.map((c, i) => (i === 0 ? h("th", { scope: "row" }, c) : h("td", {}, c))))),
      ),
    ),
  );

/** Download a string as a file, in this browser only. Nothing leaves the device. */
export function download(filename, text, type = "text/plain") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Print an HTML document through a hidden frame: no pop-up blocker, no navigation away from the workspace. */
export function printHTML(html) {
  const frame = h("iframe", { title: "Printable document", class: "msx-print-frame" });
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.open();
  doc.write(html);
  doc.close();
  const go = () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } finally {
      setTimeout(() => frame.remove(), 60000);
    }
  };
  if (frame.contentDocument.readyState === "complete") setTimeout(go, 120);
  else frame.addEventListener("load", () => setTimeout(go, 120), { once: true });
}

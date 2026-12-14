// One WIDA practice test screen: /wida-test/<cluster>/<listening|reading|speaking|writing>, the report
// (/wida-test/<cluster>/report), the printable Writing booklet (/wida-test/<cluster>/booklet) and the
// Kindergarten one-to-one practice (/wida-test/K/kinder).
import { ensureStylesheet, html } from "../util.js";
import { i18nFor } from "../i18n.js";
import { loadWidaForm } from "../content.js";
import { DOMAINS } from "../wida/engine.js";
import { ALL_CLUSTERS } from "../wida/store.js";

let active = null; // "player" | "kinder" | null

export async function render(ctx) {
  await ensureStylesheet("wida.css");
  const I = i18nFor(ctx);
  const { cluster = "", domain = "" } = ctx.route || {};
  if (!ALL_CLUSTERS.includes(cluster)) return { title: "WIDA", html: html`<p class="panel">${I.T("This test was not found.", "No se encontró esta prueba.")}</p>` };
  if (cluster === "K" || DOMAINS.includes(domain)) {
    return { title: I.S("WIDA Practice Test", "Prueba de práctica WIDA"), html: html`<div class="wt-host" data-wt-host></div>` };
  }
  const form = await loadWidaForm(cluster);
  const report = await import("../wida/report.js");
  if (domain === "booklet") return { title: I.S("Writing Booklet", "Cuadernillo de escritura"), html: report.bookletHTML(I, form, cluster) };
  return { title: I.S("My practice report", "Mi informe de práctica"), html: report.reportHTML(I, form, cluster) };
}

export async function mount(root, ctx) {
  const host = root.querySelector("[data-wt-host]");
  const I = i18nFor(ctx);
  const { cluster, domain } = ctx.route;
  if (!host) {
    if (domain === "report") {
      active = "report";
      return (await import("../wida/report.js")).mountReport(root, I, cluster);
    }
    return;
  }
  if (cluster === "K") {
    active = "kinder";
    return (await import("../wida/kinder.js")).mountKinder(host, ctx, I);
  }
  active = "player";
  return (await import("../wida/player.js")).mountPlayer(host, ctx, I, cluster, domain);
}

export function unmount() {
  if (active === "player") import("../wida/player.js").then((m) => m.unmountPlayer());
  if (active === "kinder") import("../wida/kinder.js").then((m) => m.unmountKinder());
  if (active === "report") import("../wida/report.js").then((m) => m.unmountReport());
  active = null;
}

export async function onClick(e, ctx) {
  if (e.target.closest("[data-wr-print]")) {
    window.print();
    return true;
  }
  if (
    e.target.closest("[data-wr-keep]") ||
    e.target.closest("[data-wr-unkeep]") ||
    e.target.closest("[data-wr-export]")
  ) {
    const report = await import("../wida/report.js");
    return report.onReportClick(e, i18nFor(ctx), ctx.route?.cluster);
  }
  return false;
}

export async function onChange(e, ctx) {
  const { cluster } = ctx.route || {};
  if (!e.target.closest("[data-wr-rate]")) return;
  const report = await import("../wida/report.js");
  if (report.onReportChange(e, cluster)) {
    const y = window.scrollY;
    await ctx.rerender?.();
    window.scrollTo(0, y);
  }
}

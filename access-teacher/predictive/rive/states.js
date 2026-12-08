// Friendly scenes beside the studio's own loading and empty-state text. The words stay; the art is decoration.
const SCENES = {
  loading: "Loading",
  emptyDocuments: "EmptyDocuments",
  emptyForecast: "EmptyForecast",
  noData: "NoData",
};

function scene(ctx, anchor, kind) {
  if (!anchor || anchor.previousElementSibling?.dataset.riveScene === kind) return;
  const host = document.createElement("div");
  host.className = "pi-rive pi-rive-scene";
  host.dataset.riveScene = kind;
  anchor.before(host);
  ctx.mount(host, { id: "states", artboard: SCENES[kind], bind: { kind }, fit: "contain" });
}

const byText = (root, selector, test) => [...root.querySelectorAll(selector)].find((el) => test.test(el.textContent));

export function attach(ctx) {
  const { root } = ctx;
  scene(ctx, byText(root, "p.pi-note[role=status]", /^Loading…$/), "loading");
  scene(ctx, byText(root, "p.pi-note", /^No documents made yet\./), "emptyDocuments");
  scene(ctx, root.querySelector("[data-forecast-withheld]"), "emptyForecast");
  // On Growth, one scene only, and only when no card on the page has a forecast.
  const cards = root.querySelectorAll(".pi-gcard");
  const withheld = byText(root, ".pi-gcard p.fine", /^No forecast drawn:/);
  if (withheld && [...cards].every((c) => /No forecast drawn:/.test(c.textContent))) scene(ctx, withheld, "emptyForecast");
  scene(ctx, root.querySelector(".pi-empty > h2"), "noData");
}

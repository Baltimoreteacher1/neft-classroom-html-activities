// Applies saved display settings before first paint (no flash). Loaded synchronously in <head>; keep it tiny.
(function () {
  var d = document.documentElement;
  var p = {};
  try {
    p = JSON.parse(localStorage.getItem("lp:display") || "{}") || {};
  } catch (e) {}
  if (p.size && /^(16|18|21|24)$/.test(p.size)) d.style.setProperty("--fs-base", p.size + "px");
  if (p.theme === "dark" || p.theme === "contrast") d.setAttribute("data-theme", p.theme);
  if (p.font === "readable") d.setAttribute("data-font", "readable");
  if (p.spacing === "roomy") d.setAttribute("data-spacing", "roomy");
  if (p.tapHear === "on") d.setAttribute("data-tap-hear", "on");
  var lang = "";
  try {
    lang = new URLSearchParams(location.search).get("lang");
    if (!lang) {
      // site.js stores the choice through store.set, which JSON-encodes it ("es" with quotes); accept either form.
      lang = localStorage.getItem("lp:lang") || "";
      try {
        lang = JSON.parse(lang);
      } catch (e) {}
    }
  } catch (e) {}
  if (typeof lang !== "string") lang = "";
  // Only a live language from the registry (#lp-languages, written by the page generator) is accepted.
  var live = [];
  try {
    live = JSON.parse(document.getElementById("lp-languages").textContent) || [];
  } catch (e) {}
  for (var i = 0; i < live.length; i++) {
    if (live[i].code.toLowerCase() === lang.toLowerCase()) {
      d.setAttribute("data-ui-lang", live[i].code);
      d.lang = live[i].code;
      d.dir = live[i].direction;
    }
  }
})();

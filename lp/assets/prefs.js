// Applies the interface language (lang, dir, data-ui-lang) before first paint. Display settings live in a11y-profile.js. Loaded synchronously in <head>; keep it tiny.
(function () {
  var d = document.documentElement;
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

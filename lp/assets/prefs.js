// Applies the interface language (lang, dir, data-ui-lang) before first paint. Display settings live in a11y-profile.js. Loaded synchronously in <head>; keep it tiny.
(function () {
  // A classroom computer left alone for 30 minutes: go and sign out before the last student's work can show
  // (shared/accounts/device.js isIdle; the lab host's pages get the same check from functions/_lib/account-bar.js).
  try {
    var mark = JSON.parse(localStorage.getItem("tlp-account"));
    if (mark && mark.role === "student" && mark.shared && Date.now() - mark.at > 18e5 && location.pathname !== "/connect/")
      location.replace("/connect/#idle");
  } catch (e) {}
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
    if (!lang) {
      // No choice made on these pages yet: use the one made in the Practice Lab (English + Español reads as Spanish here).
      var lab = JSON.parse(localStorage.getItem("accessPracticeLab:v1:prefs") || "{}") || {};
      if (lab.lang === "es" || lab.lang === "bi") lang = "es";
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

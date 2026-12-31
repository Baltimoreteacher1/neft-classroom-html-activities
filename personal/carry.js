// Hands saved progress to the page's new address, when that address opened this window and asks for it by name.
(function () {
  "use strict";
  var NEW_HOME = "https://family.eduwonderlab.com";
  window.addEventListener("message", function (event) {
    var ask = event.data;
    if (event.origin !== NEW_HOME || !window.opener || event.source !== window.opener) return;
    if (!ask || ask.type !== "family-carry-get" || !Array.isArray(ask.keys)) return;
    var found = {};
    ask.keys.slice(0, 200).forEach(function (key) {
      var value = null;
      try {
        value = localStorage.getItem(String(key));
      } catch (_error) {}
      if (value !== null) found[key] = value;
    });
    event.source.postMessage({ type: "family-carry-data", id: ask.id, found: found }, NEW_HOME);
  });
})();

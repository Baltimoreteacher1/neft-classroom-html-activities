// Low-data mode, the part that needs a script. Loaded by a11y-profile.js only while the choice is on (the person's own
// switch in the Display panel, or the device's data-saver request). The look of it (no motion, a calm block in place of
// decorative pictures) is plain CSS in a11y-profile.css under [data-a11y-lowdata]. This file does what CSS cannot:
//   - audio and video: preload="none" and no autoplay, so a file is fetched only when someone presses play;
//   - decorative pictures not yet loaded: the request is dropped, and restored if the mode is switched off.
// Only pictures that are purely decorative are touched (DECOR below, kept in step with a11y-profile.css). The
// "I'm a student / family / teacher" door pictures and every picture that carries meaning are left alone.
// Nothing is stored or sent from here; it only reads the page.
(function () {
  "use strict";
  var A = window.lpA11y;
  if (!A || A.lowDataReady) return;
  A.lowDataReady = true;
  var DECOR = ".at-hero-scene, .fs-head-art, .fam-hero-art, .prog-hero-art, [data-decor]";
  var observer = null;

  function isDecorImg(img) {
    return img.matches("[data-decor]") || !!img.closest(DECOR);
  }
  function saveMedia(el) {
    if (!el.hasAttribute("data-lowdata-preload")) {
      el.setAttribute("data-lowdata-preload", el.getAttribute("preload") || "-");
    }
    el.setAttribute("preload", "none");
    el.removeAttribute("autoplay");
    el.autoplay = false;
  }
  function holdImage(img) {
    if (img.complete && img.naturalWidth) return;
    var src = img.getAttribute("src");
    if (!src || img.hasAttribute("data-lowdata-src")) return;
    img.setAttribute("data-lowdata-src", src);
    img.removeAttribute("src");
  }
  function sweep(scope) {
    scope.querySelectorAll("audio, video").forEach(saveMedia);
    scope.querySelectorAll("img").forEach(function (img) {
      if (isDecorImg(img)) holdImage(img);
    });
  }
  function visit(node) {
    if (node.nodeType !== 1) return;
    if (node.matches("audio, video")) saveMedia(node);
    else if (node.matches("img") && isDecorImg(node)) holdImage(node);
    sweep(node);
  }
  function start() {
    sweep(document);
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) records[i].addedNodes.forEach(visit);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
  function stop() {
    if (observer) observer.disconnect();
    observer = null;
    document.querySelectorAll("[data-lowdata-src]").forEach(function (img) {
      img.setAttribute("src", img.getAttribute("data-lowdata-src"));
      img.removeAttribute("data-lowdata-src");
    });
    document.querySelectorAll("[data-lowdata-preload]").forEach(function (el) {
      var was = el.getAttribute("data-lowdata-preload");
      if (was === "-") el.removeAttribute("preload");
      else el.setAttribute("preload", was);
      el.removeAttribute("data-lowdata-preload");
    });
  }
  function sync() {
    if (A.resolved().lowData) start();
    else stop();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync);
  else sync();
  A.subscribe(function (profile, changed) {
    if (changed.indexOf("lowData") > -1) sync();
  });
})();

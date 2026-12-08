// lp-brand-guard.js: on thelanguagepage.com, pages shared with eduwonderlab.com (the Math Fluency Lab) name this site.
// The server renames the HTML it sends (brandLabHtml in functions/_lib/language-page.js); this keeps what the page's own
// scripts draw afterwards (the tab title, cards, dialogs) saying the same thing. Decision lp-separate-from-eduwonderlab.
// It only changes visible text and four label attributes. Scripts, styles, form fields, editable areas and URLs are never
// touched, and on any other host it does nothing.
(function () {
  "use strict";
  var host = (location.hostname || "").toLowerCase();
  if (host !== "thelanguagepage.com" && host !== "www.thelanguagepage.com") return;

  var NAME = "The Language Page";
  var RE = /EduWonderLab/gi;
  var HAS = /EduWonderLab/i;
  function rename(text) {
    return text.replace(RE, function (w) {
      return w === w.toUpperCase() ? NAME.toUpperCase() : NAME;
    });
  }
  var ATTRS = ["title", "aria-label", "alt", "placeholder"];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1 };

  function skipped(el) {
    return !el || SKIP[el.nodeName] === 1 || el.isContentEditable;
  }
  function fixText(node) {
    if (HAS.test(node.nodeValue) && !skipped(node.parentNode))
      node.nodeValue = rename(node.nodeValue);
  }
  function fixAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v && HAS.test(v)) el.setAttribute(ATTRS[i], rename(v));
    }
  }
  function fix(node) {
    if (!node) return;
    if (node.nodeType === 3) return fixText(node);
    if (node.nodeType !== 1 || skipped(node)) return;
    fixAttrs(node);
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    var t = walker.nextNode();
    while (t) {
      fixText(t);
      t = walker.nextNode();
    }
    var labelled = node.querySelectorAll("[title],[aria-label],[alt],[placeholder]");
    for (var j = 0; j < labelled.length; j++) fixAttrs(labelled[j]);
  }
  function fixTitle() {
    if (HAS.test(document.title)) document.title = rename(document.title);
  }

  new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var m = mutations[i];
      if (m.type === "childList")
        for (var k = 0; k < m.addedNodes.length; k++) fix(m.addedNodes[k]);
      else if (m.type === "characterData") fixText(m.target);
      else if (m.target.nodeType === 1 && !skipped(m.target)) fixAttrs(m.target);
    }
    fixTitle();
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS,
  });

  function run() {
    fix(document.body);
    fixTitle();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();

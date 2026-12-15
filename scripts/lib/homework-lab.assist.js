/* Family homework, Learning Lab shell: student helper (bundled with homework-lab.runtime.js by homework-lab.mjs).
   Like the shell, it adds no problem and no answer. It puts a "3 steps to distribute" guide on problems whose own text
   teaches the distributive property. The guide is written with letters (a, b, c), never the problem's numbers, so it
   shows the method and not the answer. (Typing powers and expressions is already covered by the page's math keyboard;
   the shared matcher, engine/core/answer-match.js, treats a caret and a superscript digit as one answer.)
   Plain ES5 like the rest of the page. */
function assistBi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}
function guideHtml(withFactor) {
  return (
    "<summary>" +
    assistBi(
      "Need the steps? 3 steps to distribute",
      "¿Necesitas los pasos? 3 pasos para distribuir",
    ) +
    "</summary>" +
    '<p class="hw-dist-eq" aria-hidden="true"><span class="o">a</span>(<span class="t">b</span> + <span class="t">c</span>) = <span class="o">a</span> · <span class="t">b</span> + <span class="o">a</span> · <span class="t">c</span></p>' +
    "<ol>" +
    "<li>" +
    assistBi(
      "Multiply the outside number by the first term inside.",
      "Multiplica el número de afuera por el primer término de adentro.",
    ) +
    "</li>" +
    "<li>" +
    assistBi(
      "Multiply the outside number by the second term inside.",
      "Multiplica el número de afuera por el segundo término de adentro.",
    ) +
    "</li>" +
    "<li>" +
    assistBi(
      "Join the two results with the same sign.",
      "Une los dos resultados con el mismo signo.",
    ) +
    "</li>" +
    "</ol>" +
    (withFactor
      ? '<p class="hw-dist-back">' +
        assistBi(
          "Going backwards? Find the greatest common factor, write it outside the brackets, and put what is left inside.",
          "¿Al revés? Halla el máximo común divisor, escíbelo afuera del paréntesis y pon lo que queda adentro.",
        ) +
        "</p>"
      : "")
  );
}
function addGuide(section) {
  if (section.querySelector(".hw-dist-guide")) return;
  if (section.getAttribute("data-topic") === "statistics") return;
  var text = section.textContent || "";
  if (!/distributive/i.test(text)) return;
  var guide = document.createElement("details");
  guide.className = "hw-dist-guide";
  guide.open = true;
  guide.innerHTML = guideHtml(/factor/i.test(text));
  var stem = section.querySelector(".problem-stem");
  if (stem && stem.parentNode) stem.parentNode.insertBefore(guide, stem.nextSibling);
  else {
    var body = section.querySelector(".problem-body");
    if (body) body.insertBefore(guide, body.firstChild);
  }
}

function assistScan() {
  Array.prototype.forEach.call(document.querySelectorAll("section.problem-section"), addGuide);
}
function assistStart() {
  assistScan();
  /* Some blocks are filled in by other scripts after load; scan again when the page changes, once per frame. */
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      assistScan();
    });
  }).observe(document.body, { childList: true, subtree: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", assistStart);
else assistStart();

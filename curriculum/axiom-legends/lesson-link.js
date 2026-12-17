(function () {
  var match = location.pathname.match(/\/lessons\/(\d+)-(\d+)\/?$/);
  if (!match) return;
  var unit = Number(match[1]);
  if (unit === 1 || unit === 10) return;
  if (document.getElementById("axiom-lesson-link")) return;
  var link = document.createElement("a");
  link.id = "axiom-lesson-link";
  link.href =
    "/curriculum/axiom-legends/unit-" + unit + "/lesson-" + match[1] + "-" + match[2] + "/";
  link.textContent = "Play Adventure";
  var es = document.createElement("span");
  es.lang = "es";
  es.textContent = " · Jugar la aventura";
  link.append(es);
  var style = document.createElement("style");
  style.textContent =
    "#axiom-lesson-link{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:30;background:#12355b;color:#f7f4ef;text-decoration:none;font-weight:700;padding:10px 14px;border-radius:999px;min-height:44px}";
  document.head.append(style);
  document.body.append(link);
})();

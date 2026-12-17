(function () {
  document.querySelectorAll("details.lesson").forEach(function (row) {
    var search = row.getAttribute("data-search") || "";
    var match = search.match(/^(\d{1,2})-(\d{1,2})(?:\s|$)/);
    if (!match) return;
    var unit = Number(match[1]);
    if (unit === 1 || unit === 10) return;
    var res = row.querySelector(".res-row");
    if (!res || res.querySelector(".axiom-unit-link")) return;
    var link = document.createElement("a");
    link.className = "res axiom-unit-link";
    link.href =
      "/curriculum/axiom-legends/unit-" + unit + "/lesson-" + match[1] + "-" + match[2] + "/";
    link.textContent = "Play Adventure";
    var es = document.createElement("span");
    es.lang = "es";
    es.textContent = " · Jugar la aventura";
    link.append(es);
    res.append(link);
  });
  document.querySelectorAll('a[href*="-adventure-review"]').forEach(function (anchor) {
    var found = anchor.getAttribute("href").match(/unit-(\d+)-adventure-review/);
    if (!found) return;
    var unit = Number(found[1]);
    if (unit === 1 || unit === 10) return;
    if (anchor.parentElement.querySelector(".axiom-review-link")) return;
    var link = document.createElement("a");
    link.className = "res axiom-review-link";
    link.href = "/curriculum/axiom-legends/unit-" + unit + "/review/";
    link.textContent = "Axiom Legends unit finale";
    anchor.after(link);
  });
})();

/* The library's "Keep reading" shelf: books this browser has a saved page in, newest place first.
 * The books keep their own progress under ewl_axiom_<slug>_page; reading it here changes nothing. */
(() => {
  const host = document.getElementById("gnlResume");
  if (!host) return;
  const shelf = host.querySelector(".gnl-shelf");
  const seen = new Set();
  for (const a of document.querySelectorAll("main .gnl-book[data-key]")) {
    if (seen.has(a.dataset.key)) continue;
    seen.add(a.dataset.key);
    let page = 0;
    let gates = [];
    try {
      page = JSON.parse(localStorage.getItem(`ewl_axiom_${a.dataset.key}_page`)) || 0;
      gates = JSON.parse(localStorage.getItem(`ewl_axiom_${a.dataset.key}_gates`)) || [];
    } catch {
      return; // storage blocked: no shelf, and the library is whole without it
    }
    if (!(page > 0) && !gates.length) continue;
    const card = a.cloneNode(true);
    card.classList.remove("is-big");
    const [topic, lessons] = card.querySelectorAll(".gnl-topic");
    lessons?.remove();
    topic.textContent = `Page ${page + 1}${gates.length ? ` · ${gates.length} ${gates.length === 1 ? "gate" : "gates"} open` : ""}`;
    shelf.append(card);
  }
  host.hidden = !shelf.children.length;
})();

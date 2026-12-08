/* Official City Schools presentation template for all three decks (source: "City Schools PPT Template.pptx").
   Adds the template shell (gray box, dot columns, "B | Baltimore City Public Schools" footer, page number) to every
   slide. Load after engine.js, interact.js, brand-data.js and any kit file; before the deck file.

   A beat picks its template layout with `dc`:
     (omitted)                                content slide: white page, gray box
     dc: { layout: 'title' }                  title slide with the district photo banner (use DC.cover for the html)
     dc: { layout: 'section', color: 'blue' } section break: solid color box
     dc: { layout: 'frame', color: 'navy' }   color page, white box
   Colors: blue, navy, gold, honor, magenta, green. */
(function () {
  const E = window.Engine,
    B = window.BRAND;
  const DC = (window.DC = {});
  const COLOR = {
    blue: ["#2575a9", "#fff"],
    navy: ["#0e2841", "#fff"],
    green: ["#31724f", "#fff"],
    gold: ["#fdb71b", "#000"],
    honor: ["#42c1ea", "#000"],
    magenta: ["#fe595c", "#000"],
  };
  DC.colors = COLOR;
  DC.presenter = {
    name: "Joel Neft",
    school: "Graceland Park / O'Donnell Heights Elementary/Middle School",
  };

  /* Title slide body. o: { title, sub, lines: [..], note } */
  DC.cover = (o) =>
    `<div class="dc-cover"><h1>${o.title}</h1>` +
    (o.sub ? `<div class="dc-cover-sub">${o.sub}</div>` : "") +
    "<hr>" +
    (o.lines || [DC.presenter.name, DC.presenter.school])
      .map((l) => `<p>${l}</p>`)
      .join("") +
    (o.note ? `<div class="dc-foot">${o.note}</div>` : "") +
    "</div>";

  /* Standard content slide. o: { title, sub, body, foot, cls }. In `title`, wrap the blue part in <em>.
     `foot` is a 28 px footnote line pinned to the bottom (timing, sources, citations). */
  DC.slide = (o) =>
    `<div class="dc-slide ${o.cls || ""}"><h1 class="dc-title" data-split="words">${o.title}</h1>` +
    (o.sub ? `<p class="dc-sub in" style="--d:.35s">${o.sub}</p>` : "") +
    `<div class="dc-body">${o.body || ""}</div>` +
    (o.foot ? `<div class="dc-slide-foot dc-foot">${o.foot}</div>` : "") +
    "</div>";

  const brand = (page) =>
    `<div class="dc-brand"><img src="${B.b}" alt=""><i></i><span>Baltimore City Public Schools</span></div>` +
    `<span class="dc-page">${page}</span>`;
  const dots =
    `<img class="dc-dots tr" src="${B.dots}" alt="">` +
    `<img class="dc-dots bl" src="${B.dots}" alt="">`;

  function shell(dc, page) {
    const layout = dc.layout || "content";
    const [fill, ink] = COLOR[dc.color || "blue"] || COLOR.blue;
    if (layout === "title")
      return (
        `<div class="dc-shell dc-title-slide"><div class="dc-box"></div>${dots}` +
        `<div class="dc-banner"><img src="${B.banner}" alt="City Schools administrative headquarters building"><s></s></div>` +
        `<img class="dc-wordmark" src="${B.wordmark}" alt="Baltimore City Public Schools">${brand(page)}</div>`
      );
    if (layout === "frame")
      return (
        `<div class="dc-shell dc-frame ${ink === "#fff" ? "on-dark" : "on-light"}" style="--frame:${fill}">` +
        `<div class="dc-page-bg"></div><div class="dc-box"></div>${brand(page)}</div>`
      );
    return `<div class="dc-shell"><div class="dc-box"></div>${dots}${brand(page)}</div>`;
  }

  /* one world: a plain page behind the template shell (the letterbox takes the frame color) */
  E.world("dc", {
    hud: "dark",
    swatch: "#2575a9",
    grain: 0,
    vig: 0,
    fullBleed: true,
    draw(c, w, h, s) {
      const dc = (s.beat && s.beat.dc) || {};
      c.fillStyle =
        dc.layout === "frame" ? (COLOR[dc.color] || COLOR.blue)[0] : "#fff";
      c.fillRect(-s.fx, -s.fy, s.vw, s.vh);
    },
  });

  const deck = E.deck;
  E.deck = (cfg) => {
    cfg.beats.forEach((b, i) => {
      const dc = (b.dc = Object.assign({ layout: "content" }, b.dc));
      const [fill, ink] = COLOR[dc.color || "blue"] || COLOR.blue;
      b.world = "dc";
      b.tx = "dissolve";
      b.din = null;
      b.html =
        `<div class="dc-layout dc-l-${dc.layout}" style="--fill:${fill};--fill-ink:${ink}">` +
        `${shell(dc, i + 1)}${b.html || ""}</div>`;
    });
    deck(cfg);
  };
})();

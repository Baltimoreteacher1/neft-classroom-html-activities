// One projected view for the field notes, planning table and printed comparisons.
export function courtyard(plan = "", pins = [], id = "yard") {
  const prefix = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const use = (name, x, y, s = 1) =>
    `<use href="#${prefix}-${name}" transform="translate(${x} ${y}) scale(${s})"/>`;
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
  const heat = pins.includes("heat");
  const water = pins.includes("water");
  const path = pins.includes("path");
  const sail = plan === "sail";
  const move = plan === "move";
  const bench = move
    ? "Two benches sit under the tree near the puddle."
    : sail
      ? "A shade sail shelters both benches on the brick patio."
      : "Two benches stand in full sun on the brick patio.";
  const label = (x, y, text, fill) => `<g transform="translate(${x} ${y})">
    <path d="M-61 -44Q-61 -56 -49 -56H49Q61 -56 61 -44V-12Q61 0 49 0H10L0 12L-10 0H-49Q-61 0 -61 -12Z" stroke="white" stroke-width="4" fill="${fill}"/>
    <text x="0" y="-16" fill="white" font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle" font-size="35">${text}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 484" width="800" height="484" role="img" aria-labelledby="${prefix}-title">
  <title id="${prefix}-title">School courtyard at lunch. ${bench} The center path leads to school. A puddle lies in the shade on the right.</title>
  <defs>
    <linearGradient id="${prefix}-sky" x2="0" y2="1"><stop stop-color="#79cadd"/><stop offset="1" stop-color="#ffefca"/></linearGradient>
    <linearGradient id="${prefix}-lawn" x2="0" y2="1"><stop stop-color="#cee587"/><stop offset="1" stop-color="#84bc70"/></linearGradient>
    <pattern id="${prefix}-brick" width="56" height="26" patternUnits="userSpaceOnUse" patternTransform="skewX(-26)">
      <rect width="56" height="26" fill="#ea9c70"/><path d="M0 0H56M0 13H56M28 13V26M0 0V13" fill="none" stroke="#ffce97" stroke-width="2"/>
    </pattern>
    <g id="${prefix}-window">
      <path fill="#b76649" d="M-5 -4H45V48H-5Z"/><path fill="#367587" d="M0 0H40V44H0Z"/>
      <path fill="#7cbfc2" d="M1 6H39V13L8 44H1ZM39 21V32L27 44H16Z"/>
      <path d="M20 0V44M0 14H40M-4 45H44" stroke="#fff2cc" stroke-width="4"/>
    </g>
    <g id="${prefix}-leaves">
      <path fill="#216853" d="M-65 0Q-94 -36 -46 -46Q-27 -94 12 -64Q52 -82 59 -44Q100 -13 62 11Q45 46 11 30Q-22 53 -43 26Q-74 24 -65 0"/>
      <path fill="#449759" d="M-65 0Q-94 -36 -46 -46Q-27 -94 12 -64Q52 -82 59 -44Q85 -26 64 -9Q37 -29 20 3Q-2 -13 -22 6Q-34 -10 -65 0"/>
      <path fill="#8ec258" d="M-77 -20Q-80 -41 -46 -46Q-27 -94 12 -64Q43 -75 49 -53Q27 -58 16 -42Q-7 -55 -19 -32Q-45 -41 -52 -22Z"/>
      <path fill="#cee587" d="M-38 -49Q-30 -58 -18 -53Q-26 -43 -38 -49M-52 -29Q-48 -39 -39 -38Q-39 -28 -52 -29"/>
    </g>
    <g id="${prefix}-seat" stroke-linejoin="round">
      <path fill="#794c37" opacity=".32" d="M-6 0L102 -3L137 9L28 13Z"/>
      <path d="M6 -47L10 -2M98 -47L103 -3M1 -18V0M92 -18V0" stroke="#17324d" stroke-width="6"/>
      <path fill="#bb592d" stroke="#8c442b" stroke-width="2" d="M0 -46H107L109 -23H2ZM-8 -18H100V-12H-8Z"/>
      <path d="M0 -45H107M1 -34H108" stroke="#ffc464" stroke-width="5"/>
      <path fill="#ffce72" d="M-8 -18L2 -25H109L100 -18Z"/>
    </g>
  </defs>
  <path fill="url(#${prefix}-sky)" d="M0 0H800V250H0Z"/>
  <circle fill="#fff5b0" cx="80" cy="55" r="33"/><circle fill="#fff5b0" opacity=".27" cx="80" cy="55" r="46"/>
  <path fill="#fffcdf" d="M105 80Q119 60 151 64Q169 15 213 53Q238 44 246 70Q278 69 284 80ZM443 47Q465 31 483 34Q516 0 539 33Q576 32 579 47Z"/>
  <path stroke="#346074" stroke-width="3" fill="none" d="M303 39q10 -3 16 7q5 -11 18 -12m12 23q9 -3 13 5q5 -9 13 -9"/>
  <path fill="#76a788" d="M0 130Q86 81 178 137T332 128T526 104T800 106V260H0Z"/>
  <path fill="#e68a59" d="M106 132H712V246H106Z"/>
  <path fill="#ad583d" d="M102 126H705V146H102Z"/>
  <path stroke="#fff2cc" stroke-width="8" d="M100 127H706M105 209H671"/>
  ${repeat(8, (i) => use("window", 127 + i * 67, 153))}
  <path fill="#b15e43" d="M318 124H480V247H318Z"/>
  <path fill="#ffcf81" d="M334 112H474V246H334Z"/>
  <path fill="#245064" d="M323 118L404 73L486 118Z"/>
  <path stroke="#fff3d2" stroke-width="8" fill="none" d="M321 116L404 71L487 116"/>
  <circle cx="404" cy="138" r="22" fill="#fff9de" stroke="#17324d" stroke-width="4"/>
  <path d="M404 123V138L414 144" stroke="#17324d" stroke-width="4" fill="none"/>
  <path fill="#17475a" d="M364 178H444V247H364Z"/>
  <path fill="#4ea4ac" d="M369 184H401V223H369ZM407 184H439V223H407Z"/>
  <path fill="#245064" d="M349 164H459L473 182H335Z"/>
  <path fill="url(#${prefix}-lawn)" d="M0 242H800V484H0Z"/>
  ${use("leaves", 20, 157, 1.4)}${use("leaves", 97, 193, 0.75)}
  ${repeat(6, (i) => use("leaves", 15 + i * 57, 238, 0.49))}
  ${repeat(6, (i) => use("leaves", 509 + i * 51, 238, 0.52))}
  <path fill="#fff1cd" d="M362 244H448L550 484H262Z"/>
  <path fill="#e3c59d" d="M368 244H442L532 484H280Z"/>
  <path d="M355 280H456M342 315H469M326 359H485M306 414H506" stroke="#c2a683" stroke-width="3"/>
  <path fill="url(#${prefix}-brick)" d="M0 271H327L218 484H0Z"/>
  <path fill="#175b4c" opacity=".41" d="M498 333Q452 287 555 266Q633 229 753 255L800 249V484H582Q529 465 545 439Q495 446 510 404Q449 391 498 333"/>
  <path fill="#724530" d="M626 302Q688 267 660 190L593 141L616 138L670 166L687 87L705 125L696 192L760 133L766 156L699 228Q691 278 741 298L689 286L676 309L666 289Z"/>
  <path fill="#b57542" d="M626 302Q688 267 660 190L593 141L616 138L672 180Q698 277 650 292Z"/>
  ${use("leaves", 702, 108, 1.31)}${use("leaves", 590, 142, 1.24)}${use("leaves", 656, 62, 1.45)}${use("leaves", 748, 32, 0.86)}
  <path fill="#6fcadd" stroke="#388798" stroke-width="3" d="M566 443Q541 426 609 423Q624 404 681 419Q749 418 717 437Q743 453 660 452Q587 473 566 443Z"/>
  <path d="M584 435H621M652 426H685M624 447H647" stroke="#d9ffff" stroke-width="4" stroke-linecap="round"/>
${
  sail
    ? `<path fill="#19445d" opacity=".47" d="M5 285Q137 305 310 283Q287 387 251 458Q146 439 4 417Z"/>
  <path d="M26 337V158M306 307V179M250 435V236" stroke="#17324d" stroke-width="7"/>
  <path d="M26 158Q142 198 306 179Q269 206 250 236Q152 195 26 158Z" stroke="#075b61" stroke-width="5" fill="#1fa6a2"/>
  <path d="M26 158Q142 198 306 179L250 236Z" fill="#63d6c8"/>`
    : ""
}
  ${use("seat", move ? 502 : 46, 344, 0.87)}
  ${use("seat", move ? 626 : 132, 407)}
  ${use("leaves", 4, 497, 1.24)}${use("leaves", 97, 505, 0.93)}${use("leaves", 752, 497, 0.85)}
  ${repeat(10, (i) => `<circle fill="${i % 2 ? "#f2c15b" : "#fff0cd"}" cx="${(i < 7 ? 4 : 612) + i * 17}" cy="${457 + ((i * 13) % 24)}" r="5"/>`)}
  ${path ? '<g data-pin="path"><path d="M405 475V267M382 294L405 266L428 294" fill="none" stroke="#075b61" stroke-width="10" stroke-dasharray="16 7"/></g>' : ""}
  ${water ? '<g data-pin="water"><ellipse cx="647" cy="436" rx="102" ry="32" stroke="#17324d" stroke-width="6" fill="none" stroke-dasharray="12 6"/></g>' : ""}
  ${heat ? '<g data-pin="heat">' + label(137, 277, "98°F", "#96381d") + label(591, 277, "81°F", "#075b61") + "</g>" : ""}
</svg>`;
}

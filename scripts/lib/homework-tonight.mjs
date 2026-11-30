/**
 * Tonight flow on the family homework page, build side.
 *
 * Every generated /lessons/<id>/homework.html carries the same ~700-byte boot stub inside the shared core bundle
 * (no new byte in the page itself). The stub decides whether the flow runs on this device (the
 * `family_tonight_flow` flag, or the device's own `?tonight=on|off`) and only then fetches ONE content-hashed runtime,
 * assets/homework/homework-tonight-<hash>.bundle.js: the pure rules in engine/core/tonight/tonight.js, the EN/ES string
 * table in data/tonight-flow/strings.json, the stylesheet and the page runtime. With the flag off nothing of it is
 * downloaded and the page is the page it was.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { TONIGHT_RUNTIME_JS } from "./homework-tonight-js.mjs";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const ENGINE = read("../../engine/core/tonight/tonight.js").replace(/^export /gm, "");
const CSS = read("./homework-tonight.css");
const STRINGS = JSON.parse(read("../../data/tonight-flow/strings.json")).strings;

/** { key: [en, es] }, the only shape the runtime reads. */
export const tonightStrings = () =>
  Object.fromEntries(Object.entries(STRINGS).map(([k, v]) => [k, [v.en, v.es]]));

const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);

const css = CSS.replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\s+/g, " ")
  .replace(/\s*([{};,>])\s*/g, "$1")
  .trim();

const RUNTIME = `(function () {
"use strict";
${ENGINE}
var TONIGHT_STRINGS = ${json(tonightStrings())};
var TONIGHT_CSS = ${json(css)};
(function () { var s = document.createElement('style'); s.id = 'hw-tonight-style'; s.textContent = TONIGHT_CSS; document.head.appendChild(s); })();
${TONIGHT_RUNTIME_JS}
})();
`;

const NAME = `homework-tonight-${hash(RUNTIME)}.bundle.js`;

export const TONIGHT_URL = `/assets/homework/${NAME}`;
/** { name: content } for the shared files writer. */
export const tonightFiles = () => ({ [NAME]: RUNTIME });

/**
 * The stub placed in the core bundle. It carries the engine's own `tonightParam` and `flowEnabled`, so the decision is
 * made by the same code the tests and the gate run. A device that has chosen (`?tonight=` or the remembered choice)
 * never asks the server; otherwise the flag is read once per tab session from the origin's own /api/flags.
 */
export const TONIGHT_BOOT_JS = `
/* Tonight flow boot: loads nothing unless the flow is on for this device. */
(function () {
${ENGINE}
  var url = ${json(TONIGHT_URL)};
  var param = tonightParam(window.location.search);
  var stored = null;
  try {
    if (param) window.localStorage.setItem(DEVICE_KEY, param);
    stored = window.localStorage.getItem(DEVICE_KEY);
  } catch (e) {}
  function load() {
    var s = document.createElement('script');
    s.src = url;
    s.defer = true;
    document.head.appendChild(s);
  }
  function decide(flag) { if (flowEnabled({ param: param, stored: stored, flag: flag })) load(); }
  if (param || stored === 'on' || stored === 'off') return decide(false);
  var cached = null;
  try { cached = JSON.parse(window.sessionStorage.getItem('ewl-tonight-flag')); } catch (e) {}
  if (cached && Date.now() - cached.t < 600000) return decide(cached.v === true);
  if (typeof window.fetch !== 'function') return;
  window.fetch('/api/flags', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (b) {
      var on = Boolean(b && b.flags && b.flags[FLAG] === true);
      try { window.sessionStorage.setItem('ewl-tonight-flag', JSON.stringify({ t: Date.now(), v: on })); } catch (e) {}
      decide(on);
    })
    .catch(function () {});
})();
`;

// UI-level coverage for mlr1Panel (wl-coach-ui.js): flag gating and real rendering, with jsdom
// since wl-core.js registers a window listener and h() builds real DOM nodes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://thelanguagepage.com/bcpss-teachers/writing-lab/",
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.localStorage = dom.window.localStorage;
globalThis.Node = dom.window.Node;

const { mlr1Panel } = await import("../bcpss-teachers/writing-lab/wl-coach-ui.js");
const { wl } = await import("../bcpss-teachers/writing-lab/wl-core.js");

function setUp({ withProtocol = true } = {}) {
  wl.level = "l3_4";
  wl.studio = { vocab: [{ term: "net" }, { term: "area" }] };
  wl.w = { transitions: [], extra_words: [] };
  wl.connections = withProtocol
    ? [
        {
          partner_talk_protocol: {
            protocol_name: "Prove It to Your Partner",
            role_a_title: "Explainer",
            role_a_prompt: "I decomposed the shape into ___ because ___.",
            role_b_title: "Challenger",
            role_b_prompt: "Is there another way?",
            talk_moves: [{ label: "Say more", stem: "Can you tell me more?" }],
          },
        },
      ]
    : [{}];
  wl.state = { snap: { first: "I did it. The shape is flat." } };
}

test("flag OFF: mlr1Panel renders nothing (real negative control)", () => {
  setUp();
  const panel = mlr1Panel(() => "anything", { stronger_and_clearer: false });
  assert.equal(panel.el, null);
});

test("flag ON, no draft 1 snapshot yet: renders nothing (nothing to compare against)", () => {
  setUp();
  wl.state = { snap: {} };
  const panel = mlr1Panel(() => "anything", { stronger_and_clearer: true });
  assert.equal(panel.el, null);
});

test("flag ON with a real draft 1 and protocol: renders the protocol, the side-by-side, and live-updating counts", () => {
  setUp();
  let now =
    "I decomposed the net into six rectangles because each face is flat. The area is the sum.";
  const panel = mlr1Panel(() => now, { stronger_and_clearer: true });
  assert.ok(panel.el, "panel must render when flag is on and a first draft exists");
  const html = panel.el.outerHTML;
  assert.match(html, /Prove It to Your Partner/);
  assert.match(html, /Is there another way\?/);
  assert.match(html, /Draft 1/);
  assert.match(html, /I did it\. The shape is flat\./);
  assert.match(html, /Reason words.*\+1/);
  assert.match(html, /Math words.*\+2/);

  now = "I did it.";
  panel.update();
  const after = panel.el.outerHTML;
  assert.match(
    after,
    /Reason words.*0 word/,
    "reverting the text back to draft 1's shape should zero the delta",
  );
});

test("flag ON, unit with no authored protocol: says so plainly, invents nothing", () => {
  setUp({ withProtocol: false });
  const panel = mlr1Panel(() => "some text", { stronger_and_clearer: true });
  assert.match(panel.el.outerHTML, /No partner-feedback protocol is authored for this unit yet\./);
});

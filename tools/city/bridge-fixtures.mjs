// Good and malicious .bridge files, built in code (no file on disk holds markup, so no scanner or dist budget is touched).
// Shared by tools/validate-bridge-files.mjs and tools/bridge-maker.test.mjs.
const panel = (o = {}) => ({
  at: "market",
  time: "morning",
  cast: [
    ["amara", "point"],
    ["mateo", "think"],
  ],
  props: ["bread", "basket"],
  t: "Amara wants bread for the class party.",
  ...o,
});
export const goodFile = (o = {}) => ({
  bridge: 1,
  kind: "episode",
  band: "4-5",
  title: "The bread problem",
  by: "Sam",
  klu: "narrate",
  made: "alone",
  open: [
    panel(),
    panel({
      cast: [
        ["tilo", "think"],
        ["amara", "talk"],
      ],
      t: "Tilo asks what she needs.",
      say: ["amara", "Please, I need three loaves."],
    }),
  ],
  ask: "What does Amara say to the baker?",
  need: ["please", "bread/loaves"],
  strong: {
    sample: "Please, can I have three loaves of bread?",
    panels: [
      panel({
        time: "day",
        cast: [["amara", "cheer"]],
        props: ["bread"],
        t: "The baker smiles and gives her three loaves.",
      }),
    ],
  },
  weak: {
    sample: "Give me bread.",
    panels: [
      panel({ cast: [["amara", "sad"]], props: [], t: "The baker gives her one small roll." }),
    ],
  },
  ...o,
});
/** A second and third good file, to prove the check is not tuned to one shape. */
export const goodFiles = () => [
  goodFile(),
  goodFile({
    band: "2-3",
    by: "",
    made: "help",
    klu: "inform",
    title: "Our park",
    open: [panel({ at: "park" }), panel({ at: "park", t: "A dog runs by." })],
    need: ["dog"],
  }),
  goodFile({
    band: "6-8",
    klu: "argue",
    title: "Should the bridge open?",
    need: ["because", "should*", "evidence/proof"],
    strong: {
      sample: "We should open it because the stones are safe.",
      panels: [
        panel({ at: "bridge", t: "The council opens the bridge." }),
        panel({ at: "bridge", t: "People cross it." }),
      ],
    },
  }),
];
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const withText = (t) => goodFile({ title: t });
const withPanelText = (t) => {
  const f = goodFile();
  f.open[0].t = t;
  return f;
};

/** [name, text of the file]. Every one must be refused. Built by breaking a good file. */
export const maliciousFiles = () => {
  const j = JSON.stringify;
  const edit = (fn) => {
    const f = goodFile();
    fn(f);
    return j(f);
  };
  const list = [
    ["script tag in a title", j(withText("<script>alert(1)</script>"))],
    ["img onerror in panel text", j(withPanelText('<img src=x onerror="alert(1)">'))],
    ["html entity", j(withPanelText("&lt;b&gt;bold&lt;/b&gt;"))],
    ["ampersand", j(withPanelText("Tom & Jerry"))],
    ["http url", j(withPanelText("Go to http://evil.example/steal"))],
    ["https url", j(withPanelText("see https://evil.example"))],
    ["scheme without slashes", j(withPanelText("click javascript:alert(1)"))],
    ["data uri", j(withPanelText("data:text/html;base64,PHNjcmlwdD4="))],
    ["blob uri", j(withPanelText("blob:abc"))],
    ["www address", j(withPanelText("visit www.example.net now"))],
    ["bare web address", j(withPanelText("find us at example.com"))],
    ["email address", j(withPanelText("write to kid@example.org"))],
    ["backslash escape", j(withPanelText("a\\u003cscript\\u003e"))],
    ["template braces", j(withPanelText("{{constructor.constructor('x')()}}"))],
    ["backtick", j(withPanelText("`x`"))],
    ["zero-width character", j(withPanelText("Hel​lo"))],
    ["bidi override", j(withPanelText("abc‮def"))],
    ["control character", j(withPanelText("abc\u0007def"))],
    [
      "script in the question",
      edit((f) => {
        f.ask = "<svg onload=alert(1)>";
      }),
    ],
    [
      "script in a need word",
      edit((f) => {
        f.need = ["<b>"];
      }),
    ],
    [
      "script in a sample answer",
      edit((f) => {
        f.strong.sample = "javascript:void(0)";
      }),
    ],
    [
      "script in a speech bubble",
      edit((f) => {
        f.open[1].say = ["amara", "<a href=x>hi</a>"];
      }),
    ],
    [
      "script in the nickname",
      edit((f) => {
        f.by = "<i>x</i>";
      }),
    ],
    [
      "unknown top-level key",
      edit((f) => {
        f.html = "<b>x</b>";
      }),
    ],
    [
      "unknown panel key",
      edit((f) => {
        f.open[0].onclick = "x()";
      }),
    ],
    [
      "unknown branch key",
      edit((f) => {
        f.strong.script = "x";
      }),
    ],
    [
      "unknown place",
      edit((f) => {
        f.open[0].at = "../../etc/passwd";
      }),
    ],
    [
      "unknown prop",
      edit((f) => {
        f.open[0].props = ["<img>"];
      }),
    ],
    [
      "unknown character",
      edit((f) => {
        f.open[0].cast = [["villain", "stand"]];
      }),
    ],
    [
      "unknown pose",
      edit((f) => {
        f.open[0].cast = [["amara", "fly"]];
      }),
    ],
    [
      "Tilo with a pose he does not use",
      edit((f) => {
        f.open[0].cast = [["tilo", "sad"]];
      }),
    ],
    [
      "speaker not in the picture",
      edit((f) => {
        f.open[1].say = ["june", "Hello there."];
      }),
    ],
    [
      "wrong version",
      edit((f) => {
        f.bridge = 2;
      }),
    ],
    [
      "wrong kind",
      edit((f) => {
        f.kind = "script";
      }),
    ],
    [
      "band that does not type",
      edit((f) => {
        f.band = "k-1";
      }),
    ],
    [
      "unknown band",
      edit((f) => {
        f.band = "9-12";
      }),
    ],
    [
      "too few panels",
      edit((f) => {
        f.open = [f.open[0]];
      }),
    ],
    [
      "too many panels",
      edit((f) => {
        f.open = repeat(7, () => panel());
      }),
    ],
    [
      "nine panels in all",
      edit((f) => {
        f.open = repeat(5, () => panel());
        f.strong.panels = repeat(2, () => panel());
        f.weak.panels = repeat(2, () => panel());
      }),
    ],
    [
      "four cast members",
      edit((f) => {
        f.open[0].cast = [
          ["amara", "stand"],
          ["mateo", "stand"],
          ["linh", "stand"],
          ["yusuf", "stand"],
        ];
      }),
    ],
    [
      "the same person twice",
      edit((f) => {
        f.open[0].cast = [
          ["amara", "stand"],
          ["amara", "wave"],
        ];
      }),
    ],
    [
      "four props",
      edit((f) => {
        f.open[0].props = ["bread", "bag", "ball", "bell"];
      }),
    ],
    [
      "no need words",
      edit((f) => {
        f.need = [];
      }),
    ],
    [
      "four need words",
      edit((f) => {
        f.need = ["a", "b", "c", "d"];
      }),
    ],
    [
      "need word with a symbol",
      edit((f) => {
        f.need = ["please;drop"];
      }),
    ],
    [
      "empty title",
      edit((f) => {
        f.title = "";
      }),
    ],
    [
      "text with no letters",
      edit((f) => {
        f.title = "12345";
      }),
    ],
    [
      "text too long",
      edit((f) => {
        f.open[0].t = "a".repeat(221);
      }),
    ],
    [
      "text not a string",
      edit((f) => {
        f.title = { toString: "x" };
      }),
    ],
    [
      "panel not an object",
      edit((f) => {
        f.open[0] = "x";
      }),
    ],
    [
      "cast is a string",
      edit((f) => {
        f.open[0].cast = "amara";
      }),
    ],
    [
      "untidy whitespace",
      edit((f) => {
        f.title = "  two  spaces ";
      }),
    ],
    [
      "made is not alone or help",
      edit((f) => {
        f.made = "robot";
      }),
    ],
    [
      "klu is not a language use",
      edit((f) => {
        f.klu = "hack";
      }),
    ],
    ["a list instead of an object", j([goodFile()])],
    ["null", "null"],
    ["a number", "42"],
    ["a string", j("<script>")],
    ["empty text", ""],
    ["not JSON", "<html><script>alert(1)</script></html>"],
    ["truncated JSON", j(goodFile()).slice(0, 80)],
    ["prototype key", j(goodFile()).replace('"bridge"', '"__proto__":{"x":1},"bridge"')],
    ["over the size cap", j(goodFile({ pad: "x".repeat(70 * 1024) }))],
    ["deep nesting", `${"[".repeat(5000)}${"]".repeat(5000)}`],
  ];
  return list;
};

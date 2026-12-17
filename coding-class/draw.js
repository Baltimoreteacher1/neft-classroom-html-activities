/* Picture Maker: type or pick an idea, get a starter scene, then stamp and draw on top.
   Everything is local. The idea box is a word-to-picture lookup, not AI, and says so. */
(() => {
  const W = 640,
    H = 400;
  const $ = (id) => document.getElementById(id);
  const canvas = $("pic"),
    ctx = canvas.getContext("2d");

  /* Places set the background. Things become stamps. Words are matched exactly or by simple plural. */
  const PLACES = {
    beach: ["#4cc9ff", "#f2c15b"],
    ocean: ["#1fa6a2", "#17324d"],
    sea: ["#1fa6a2", "#17324d"],
    space: ["#102538", "#3f5566"],
    night: ["#102538", "#27506f"],
    sunset: ["#e8604c", "#f2c15b"],
    forest: ["#d9f4ff", "#78dc52"],
    jungle: ["#d9f4ff", "#0f8a68"],
    city: ["#87f2ff", "#8a9aa4"],
    snow: ["#d9f4ff", "#ffffff"],
    winter: ["#d9f4ff", "#ffffff"],
    desert: ["#4cc9ff", "#f2c15b"],
    farm: ["#87f2ff", "#78dc52"],
    park: ["#87f2ff", "#78dc52"],
    school: ["#87f2ff", "#e5cdc4"],
    sky: ["#4cc9ff", "#d9f4ff"],
    day: ["#4cc9ff", "#d9f4ff"],
    garden: ["#87f2ff", "#78dc52"],
  };
  const THINGS = {
    dragon: "🐉",
    dinosaur: "🦖",
    dino: "🦖",
    cat: "🐱",
    kitten: "🐱",
    dog: "🐶",
    puppy: "🐶",
    robot: "🤖",
    unicorn: "🦄",
    fish: "🐟",
    shark: "🦈",
    whale: "🐳",
    bird: "🐦",
    owl: "🦉",
    butterfly: "🦋",
    bee: "🐝",
    monkey: "🐵",
    lion: "🦁",
    tiger: "🐯",
    bear: "🐻",
    horse: "🐴",
    frog: "🐸",
    turtle: "🐢",
    octopus: "🐙",
    rocket: "🚀",
    ufo: "🛸",
    alien: "👽",
    astronaut: "👩‍🚀",
    car: "🚗",
    bus: "🚌",
    train: "🚂",
    boat: "⛵",
    plane: "✈️",
    house: "🏠",
    castle: "🏰",
    tree: "🌳",
    flower: "🌸",
    sun: "☀️",
    moon: "🌙",
    star: "⭐",
    cloud: "☁️",
    rainbow: "🌈",
    heart: "❤️",
    pizza: "🍕",
    taco: "🌮",
    donut: "🍩",
    cake: "🍰",
    apple: "🍎",
    icecream: "🍦",
    ball: "⚽",
    guitar: "🎸",
    crown: "👑",
    gem: "💎",
    fire: "🔥",
    snowman: "⛄",
    ghost: "👻",
    wizard: "🧙",
    king: "🤴",
    queen: "👸",
    kid: "🧒",
    family: "👪",
    friend: "🧑",
    music: "🎵",
    book: "📘",
    mountain: "⛰️",
  };
  const STAMPS = [
    "🐉",
    "🦖",
    "🐱",
    "🐶",
    "🤖",
    "🦄",
    "🐟",
    "🚀",
    "🏠",
    "🌳",
    "🌸",
    "☀️",
    "🌙",
    "⭐",
    "🌈",
    "❤️",
    "🍕",
    "🍩",
    "👑",
    "👻",
  ];
  const COLORS = [
    ["black", "#24323f"],
    ["red", "#e8604c"],
    ["yellow", "#f2c15b"],
    ["green", "#0f9d68"],
    ["blue", "#1d6fd1"],
    ["teal", "#1fa6a2"],
    ["white", "#ffffff"],
  ];
  const IDEAS = [
    "a dragon at the beach",
    "a robot city at night",
    "a cat in space",
    "a unicorn in a rainbow garden",
    "dinosaurs and a volcano party",
  ];

  /* A picture is an ordered list of operations. Undo removes the last one. */
  let ops = [{ t: "bg", place: "sky" }];
  let tool = "stamp",
    stamp = STAMPS[0],
    color = COLORS[0],
    cursor = { x: W / 2, y: H / 2 };
  let drawing = null;

  const plain = (w) => w.toLowerCase().replace(/[^a-z]/g, "");
  const singular = (w) => (THINGS[w] || PLACES[w] ? w : w.replace(/(es|s)$/, ""));

  /* idea text -> operations. Returns { ops, unknown } */
  function fromIdea(text) {
    const words = text.split(/\s+/).map(plain).filter(Boolean).map(singular);
    const place = words.find((w) => PLACES[w]);
    const found = words.filter((w) => THINGS[w]);
    const unknown = words.filter(
      (w) =>
        !PLACES[w] &&
        !THINGS[w] &&
        !["a", "an", "the", "at", "in", "on", "and", "with", "of", "my", "to", "by"].includes(w),
    );
    const out = [{ t: "bg", place: place || "sky" }];
    found.slice(0, 8).forEach((w, i) => {
      const n = Math.min(found.length, 8);
      const x = Math.round(((i + 1) / (n + 1)) * W + (i % 2 ? 14 : -14));
      const y = 150 + ((i * 53) % 150);
      out.push({ t: "stamp", e: THINGS[w], x, y, s: 80 - Math.min(n, 5) * 4 });
    });
    return { ops: out, unknown, any: !!place || found.length > 0 };
  }

  function render() {
    const bg = ops.find((o) => o.t === "bg");
    const [top, bottom] = PLACES[bg.place];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const o of ops) {
      if (o.t === "stamp") {
        ctx.font = `${o.s}px sans-serif`;
        ctx.fillText(o.e, o.x, o.y);
      }
      if (o.t === "stroke") {
        ctx.strokeStyle = o.c;
        ctx.lineWidth = o.w;
        ctx.beginPath();
        o.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        if (o.pts.length === 1) ctx.lineTo(o.pts[0][0] + 0.1, o.pts[0][1]);
        ctx.stroke();
      }
    }
    if (document.activeElement === canvas && tool === "stamp") {
      /* keyboard cursor */
      ctx.strokeStyle = "#24323f";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(cursor.x - 30, cursor.y - 30, 60, 60);
      ctx.setLineDash([]);
    }
    renderCode();
  }

  function renderCode() {
    const lines = ops
      .slice(-7)
      .map((o) =>
        o.t === "bg"
          ? `background("${o.place}")`
          : o.t === "stamp"
            ? `stamp("${o.e}", ${Math.round(o.x)}, ${Math.round(o.y)})`
            : `draw("${COLORS.find((c) => c[1] === o.c)?.[0] || "color"}", ${o.pts.length} points)`,
      );
    const pre = $("code");
    pre.textContent = "";
    lines.forEach((l) => {
      const d = document.createElement("div");
      d.textContent = l;
      pre.append(d);
    });
  }

  const say = (m) => {
    $("status").textContent = m;
  };
  function apply(newOps) {
    ops = newOps;
    render();
  }

  /* ---- idea box ---- */
  function makeIdea(text) {
    const r = fromIdea(text);
    if (!r.any) {
      say("I don't know those words yet. Pick a stamp, or draw it yourself!");
      return;
    }
    apply(r.ops);
    say(
      r.unknown.length
        ? `Made it! I don't know "${r.unknown.slice(0, 3).join('", "')}" yet. Draw that part yourself.`
        : "Made it! Now add to it or draw on top.",
    );
  }
  $("idea-form").addEventListener("submit", (e) => {
    e.preventDefault();
    makeIdea($("idea").value);
  });
  IDEAS.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = t;
    b.addEventListener("click", () => {
      $("idea").value = t;
      makeIdea(t);
    });
    $("chips").append(b);
  });

  /* ---- tools ---- */
  STAMPS.forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pick";
    b.setAttribute("role", "radio");
    b.textContent = s;
    b.setAttribute("aria-label", `Stamp ${s}`);
    b.setAttribute("aria-checked", String(s === stamp));
    b.addEventListener("click", () => {
      stamp = s;
      $("stamps")
        .querySelectorAll("[role=radio]")
        .forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    });
    $("stamps").append(b);
  });
  COLORS.forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.setAttribute("role", "radio");
    b.style.background = c[1];
    b.setAttribute("aria-label", c[0]);
    b.setAttribute("aria-checked", String(c === color));
    b.addEventListener("click", () => {
      color = c;
      $("colors")
        .querySelectorAll("[role=radio]")
        .forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    });
    $("colors").append(b);
  });
  document.querySelectorAll(".tool").forEach((b) =>
    b.addEventListener("click", () => {
      tool = b.dataset.tool;
      document
        .querySelectorAll(".tool")
        .forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      $("stamps").classList.toggle("hidden", tool !== "stamp");
      $("colors").classList.toggle("hidden", tool !== "pen");
    }),
  );

  $("undo").addEventListener("click", () => {
    if (ops.length > 1) {
      ops = ops.slice(0, -1);
      render();
    }
  });
  $("clear").addEventListener("click", () => {
    apply([{ t: "bg", place: "sky" }]);
    $("idea").value = "";
    say("");
  });
  $("save").addEventListener("click", () => {
    canvas.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "my-picture.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      say("Saved to your Downloads folder.");
    });
  });

  /* ---- pointer + keyboard on the canvas ---- */
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = at(e);
    if (tool === "stamp") {
      ops.push({ t: "stamp", e: stamp, x, y, s: 72 });
      render();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drawing = { t: "stroke", c: color[1], w: 6, pts: [[x, y]] };
    ops.push(drawing);
    render();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    drawing.pts.push(at(e));
    render();
  });
  const stop = () => {
    drawing = null;
  };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
  canvas.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 60 : 20;
    const move = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (move) {
      cursor.x = Math.min(W, Math.max(0, cursor.x + move[0]));
      cursor.y = Math.min(H, Math.max(0, cursor.y + move[1]));
      e.preventDefault();
      render();
    }
    if ((e.key === "Enter" || e.key === " ") && tool === "stamp") {
      ops.push({ t: "stamp", e: stamp, x: cursor.x, y: cursor.y, s: 72 });
      e.preventDefault();
      render();
      say(`Added ${stamp}`);
    }
  });
  canvas.addEventListener("focus", render);
  canvas.addEventListener("blur", render);

  render();
  window.PictureMaker = {
    fromIdea,
    get ops() {
      return ops;
    },
  }; /* test hook */
})();

/* The "Paths" chooser and the "Where will it stop?" game. */
(() => {
  "use strict";
  const { el, speak, done } = window.KidsFx;

  const keyFor = (week, path) => (path === "start" ? week : `${week}-${path}`);

  /* One window that lists every path and every challenge in it. Nothing is locked. */
  function openPicker({ week, current, sessionFor, choose }) {
    document.querySelector("dialog.picker")?.remove();
    const box = el("dialog", { class: "picker", "aria-label": "Pick a path" });
    const body = el("div", { class: "picker-body" });
    const paths = [
      { id: "start", icon: "⭐", name: "Start", say: "Easy puzzles and class games." },
      ...window.KidsPaths.PATHS,
    ];
    const show = (id) => {
      const session = sessionFor(id);
      const got = done.call(window.KidsFx, keyFor(week, id));
      tabs.querySelectorAll("button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.path === id)),
      );
      body.replaceChildren(
        el("p", { class: "picker-say" }, paths.find((p) => p.id === id).say),
        ...session.stops.map((stop) =>
          el(
            "section",
            {},
            el("h3", {}, `${stop.icon} ${stop.name}`),
            el(
              "div",
              { class: "numbers" },
              stop.list.map((_, k) => {
                const i = stop.from + k;
                return el(
                  "button",
                  {
                    type: "button",
                    class: got.includes(i) ? "won" : "",
                    "data-go": `${stop.name}:${k + 1}`,
                    "aria-label": `${stop.name} ${k + 1}${got.includes(i) ? ", finished" : ""}`,
                    onclick: () => {
                      box.close();
                      choose(id, i);
                    },
                  },
                  got.includes(i) ? "⭐" : String(k + 1),
                );
              }),
            ),
          ),
        ),
      );
    };
    const tabs = el(
      "div",
      { class: "path-tabs" },
      paths.map((p) =>
        el("button", { type: "button", "data-path": p.id, onclick: () => show(p.id) }, `${p.icon} ${p.name}`),
      ),
    );
    box.append(
      el(
        "div",
        { class: "picker-head" },
        el("h2", {}, "Pick a path"),
        el("button", { type: "button", class: "close", "aria-label": "Close", onclick: () => box.close() }, "✖"),
      ),
      tabs,
      body,
    );
    box.addEventListener("close", () => box.remove());
    document.body.append(box);
    show(current);
    box.showModal();
  }

  /* Read the code, then tap the square where the hero ends up. Help walks it one step at a time. */
  function guess({ level, stage, controls, board, describe, walkHero, win, tone, announce }) {
    let shown = 0;
    let over = false;
    const wrap = board();
    stage.replaceChildren(wrap);
    const cellAt = (at) => wrap.querySelector(`[data-at="${at}"]`);
    wrap.querySelectorAll("button.cell").forEach((cell) =>
      cell.addEventListener("click", async () => {
        if (over) return;
        if (cell.dataset.at !== level.answer) {
          tone([180, 140]);
          cell.classList.remove("nope");
          void cell.offsetWidth;
          cell.classList.add("nope");
          announce("Not there. Follow the code one step at a time.");
          return;
        }
        over = true;
        cellAt(level.answer).classList.add("yes");
        if (await walkHero(level.code.length, true)) win();
      }),
    );
    controls.replaceChildren(
      el("h2", {}, "The code"),
      el(
        "ol",
        { class: "track", "aria-label": "Code to read" },
        level.code.map((block, i) => {
          const d = describe(block);
          return el("li", {}, el("span", { class: "slot read", "data-slot": i, role: "img", "aria-label": d.text }, d.icon));
        }),
      ),
      el(
        "button",
        {
          type: "button",
          class: "hint",
          id: "help",
          onclick: async () => {
            if (over) return;
            shown = Math.min(shown + 1, level.code.length - 1);
            speak("Watch. Then you finish it.");
            await walkHero(shown);
          },
        },
        "💡 Show me one step",
      ),
    );
  }

  window.KidsPicker = { openPicker, guess, keyFor };
})();

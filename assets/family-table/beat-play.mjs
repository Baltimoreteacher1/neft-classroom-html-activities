// Play: two people, one problem, and neither can solve it alone. One phone passed back and forth, two phones that
// share a table number, or one person holding both cards.
import { DEALS, isTable, newTable } from "./deals.mjs";
import { button, h, icon, note, numberBox, t } from "./kit.mjs";
import { listen } from "./voice.mjs";

const GAMES = {
  vault: () => import("./game-vault.mjs"),
  pitcher: () => import("./game-pitcher.mjs"),
  blueprint: () => import("./game-blueprint.mjs"),
};
const seat = (who, line) =>
  h("div", { class: "ft-seat" }, h("strong", {}, t(who)), h("p", {}, t(line)), listen(line));

export function mount(ctx, { join, table: asked } = {}) {
  const { content, common } = ctx;
  const c = content.play;
  const w = common.play;
  const deal = DEALS[content.game];
  let live = true;
  let game = null;
  GAMES[content.game]().then((m) => {
    game = m;
    if (!live) return;
    if (join) guest(isTable(asked) ? asked : null);
    else choose();
  }).catch((error) => {
    if (live) ctx.fail(error);
  });
  const badge = (i) => h("p", { class: "ft-round" }, t(w.round, { n: i + 1 }));

  function choose() {
    const mode = (key, name, sub, count) =>
      button(
        [
          h("span", { class: "ft-mode__i", "aria-hidden": "true" }, Array.from({ length: count }, () => icon("phone"))),
          h("strong", {}, t(name)),
          h("span", {}, t(sub)),
        ],
        () => (key === "two" ? pair() : round(newTableDeal(), 0, key)),
        "ft-mode",
      );
    ctx.screen(
      h("h2", {}, t(content.launch.title)),
      h("div", { class: "ft-seats" }, seat(w.guide, c.guideJob), seat(w.builder, c.builderJob)),
      h("h3", {}, t(w.how)),
      h("div", { class: "ft-modes" }, mode("one", w.one, w.oneNote, 1), mode("two", w.two, w.twoNote, 2)),
      button(t(w.solo), () => round(newTableDeal(), 0, "solo"), "ft-link"),
    );
  }
  const newTableDeal = () => deal(newTable());

  /* ---- two phones ---- */
  async function pair() {
    const number = newTable();
    const link = `${location.origin}${location.pathname}?seat=guide&deal=${number}`;
    const code = h("div", { class: "ft-qr", "aria-hidden": "true" });
    ctx.screen(
      h("h2", {}, t(w.scan)),
      code,
      h("p", { class: "ft-tableno" }, h("span", {}, t(w.tableNo)), h("strong", {}, number)),
      h("p", { class: "ft-small" }, t(w.scanNote)),
      button(t(w.ready), () => round(deal(number), 0, "two"), "ft-btn ft-btn--gold"),
    );
    const { qrSvg } = await import("/shared/qr/qr-code.mjs");
    code.innerHTML = qrSvg(link, { px: 208 });
  }
  function guest(number) {
    if (number) return guestCards(deal(number), 0, number);
    const say = note();
    const enter = () => {
      if (isTable(box.get())) return guestCards(deal(box.get()), 0, box.get());
      box.bad(true);
      say.set(w.joinBad);
    };
    const box = numberBox({ label: w.tableNo, onenter: enter });
    ctx.screen(
      h("h2", {}, t(w.join)),
      h("p", {}, t(w.joinHelp)),
      box.el,
      button(t(w.join), enter, "ft-btn ft-btn--gold"),
      say.el,
    );
    box.input.focus();
  }
  function guestCards(rounds, i, number) {
    ctx.screen(
      badge(i),
      h("h2", {}, t(w.guide)),
      secret(rounds[i], i),
      h("p", { class: "ft-small" }, t(c.guideJob)),
      h(
        "div",
        { class: "ft-row" },
        i > 0 ? button(t(common.nav.back), () => guestCards(rounds, i - 1, number), "ft-btn ft-btn--quiet") : null,
        i < 2 ? button(t(w.nextRound), () => guestCards(rounds, i + 1, number), "ft-btn") : null,
      ),
      h("p", { class: "ft-small" }, t(w.guestNote), " ", t(w.tableNo), ` ${number}`),
    );
  }

  /* ---- the rounds ---- */
  const secret = (r, i) =>
    h("div", { class: "ft-secret" }, h("p", { class: "ft-secret__tag" }, t(w.secret)), game.guideCard(r, i, c));

  const curtain = (line, sub, go, then) =>
    ctx.screen(
      h(
        "div",
        { class: "ft-pass" },
        h("span", { class: "ft-pass__i", "aria-hidden": "true" }, icon("phone")),
        h("h2", {}, t(line)),
        sub ? h("p", {}, t(sub)) : null,
        listen(line),
        button(t(go), then, "ft-btn ft-btn--gold"),
      ),
    );

  function round(rounds, i, mode) {
    const r = rounds[i];
    const after = h("div", { class: "ft-after", hidden: true });
    const win = () => {
      after.hidden = false;
      after.replaceChildren(
        i < 2
          ? button([t(w.nextRound), icon("arrow")], () => round(rounds, i + 1, mode), "ft-btn ft-btn--gold")
          : button([t(common.nav.next), icon("arrow")], won, "ft-btn ft-btn--gold"),
      );
      peek?.remove();
      after.firstChild.focus({ preventScroll: true });
      after.scrollIntoView({ block: "nearest" });
    };
    const board = game.builder(r, i, c, { win });
    const showCard = (then) =>
      ctx.screen(
        badge(i),
        h("h2", {}, t(w.guide)),
        secret(r, i),
        h("p", {}, t(w.write)),
        button(t(w.hide), then, "ft-btn ft-btn--gold"),
      );
    const peek =
      mode === "one"
        ? button([icon("eye"), h("span", {}, t(w.peek))], () => curtain(w.passGuide, null, w.imGuide, () => showCard(toBuilder)), "ft-link")
        : null;
    const build = () =>
      ctx.screen(
        badge(i),
        h("h2", {}, t(c.intro[i], game.introVars?.(r))),
        mode === "solo" ? secret(r, i) : null,
        board,
        after,
        peek,
      );
    const toBuilder = () => curtain(w.passBuilder, w.passBuilderNote, w.imBuilder, build);
    if (mode === "one") curtain(w.passGuide, i === 0 ? w.passGuideNote : null, w.imGuide, () => showCard(toBuilder));
    else build();
  }
  function won() {
    ctx.finish("play");
    ctx.screen(
      h("div", { class: "ft-won" }, h("span", { class: "ft-won__i", "aria-hidden": "true" }, icon("check")), h("h2", {}, t(w.won))),
      button([t(common.nav.toProve), icon("arrow")], () => ctx.go("prove"), "ft-btn ft-btn--gold"),
      ctx.stopLink(),
    );
  }
  return () => {
    live = false;
  };
}

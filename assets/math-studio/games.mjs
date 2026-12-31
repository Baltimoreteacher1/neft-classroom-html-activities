// Games: the lesson's own skill game plays right on this page, and the arcade's games open in the same place with a way
// back. Nothing loads until the student presses Play.
import { bi } from './items.mjs';

const $ = (s, root = document) => root.querySelector(s);

export function setupGames({ root, L, plus, state, save, level, lang, short }) {
  if (!root) return null;
  const shelf = $('[data-games-shelf]', root), player = $('[data-games-player]', root);
  const stage = $('[data-games-stage]', player), title = $('[data-games-title]', player), full = $('[data-games-full]', player);
  let game = null, opener = null, playing = '', turn = 0;
  const rounds = () => { const all = plus.game?.[level()] || []; return short() ? all.slice(0, 5) : all; };

  /** The bar sits at the top of the screen with the game right under it. Called again once the game has its height. */
  const toTop = () => scrollTo({ top: root.getBoundingClientRect().top + scrollY - $('.ms-stagebar').offsetHeight, behavior: 'instant' });

  function open(name, from, href = '') {
    opener = from;
    shelf.hidden = true; player.hidden = false;
    title.innerHTML = name;
    full.hidden = !href;
    if (href) full.href = href;
    $('[data-games-back]', player).focus({ preventScroll: true });
    toTop();
  }
  function close() {
    game?.destroy(); game = null; playing = ''; turn += 1;
    stage.replaceChildren();
    player.hidden = true; shelf.hidden = false;
    opener?.focus({ preventScroll: true });
  }
  async function playSkill(button) {
    open($('h3', button.closest('article')).innerHTML, button);
    playing = 'skill';
    const mine = turn;
    stage.innerHTML = `<p class="ms-muted">${bi('Loading the game…', 'Cargando el juego…')}</p>`;
    try {
      const { mountSkillGame } = await import('./skill-game/index.mjs');
      if (mine !== turn) return;
      stage.replaceChildren();
      game = mountSkillGame(stage, {
        lesson: L.id, unit: L.unit, title: L.title, level: level(), rounds: rounds(), lang,
        saved: state.games.skill || null,
        onSave: (data) => { state.games.skill = data; save(); },
        activeRun: state.games.skillRun || null,
        onRunSave: (data) => { state.games.skillRun = data; save(); },
        onExit: close,
        renderFigure: (round) => round.figureHtml || '',
      });
      toTop();
    } catch (error) {
      console.warn('Skill game', error);
      if (mine !== turn) return;
      stage.innerHTML = `<p class="ms-warn">${bi('The game could not load. Go back and try another game.', 'El juego no se pudo cargar. Regresa y prueba otro juego.')}</p>`;
    }
  }
  root.addEventListener('click', (e) => {
    const skill = e.target.closest('[data-play-skill]');
    if (skill) { playSkill(skill); return; }
    if (e.target.closest('[data-games-back]')) { close(); return; }
    const link = e.target.closest('a[data-play]');
    // A new-tab click, or a phone, gets the game's own page.
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button || innerWidth < 700) return;
    e.preventDefault();
    open($('h3', link.closest('article')).innerHTML, link, link.href);
    playing = link.href;
    const frame = document.createElement('iframe');
    frame.className = 'gm-frame';
    frame.title = link.closest('article').querySelector('h3 .t-en')?.textContent || 'Game';
    frame.src = link.href;
    stage.replaceChildren(frame);
    toTop();
  });
  $('#ms-lang')?.addEventListener('click', () => game?.setLang());
  return {
    refresh: () => game?.setLevel(level(), rounds()),
    /** Leaving the stage closes the game, so nothing keeps running out of sight. */
    leave: () => { if (!player.hidden) close(); },
  };
}

import { AdManager } from '../ads/AdManager.js';
import { buzz, sfx } from '../audio.js';
import { ECONOMY, RULES } from '../config.js';
import type { Block } from '../core/types.js';
import { addCoins, buyBooster, dailyReward, highScoreReward, levelReward, spend } from '../data/economy.js';
import { LEVELS } from '../data/levels.js';
import { BOOSTERS, persist, save, today, type Booster } from '../data/save.js';
import { Session, type Exit } from '../game/session.js';
import { BoardView } from '../game/view.js';
import { t } from '../i18n.js';
import { go, onBack, register, type Route } from '../ui/app.js';
import { announceAchievements, coinPill, h, modal, toast } from '../ui/dom.js';

export const BOOSTER_ICON: Record<Booster, string> = { freeze: '❄️', hammer: '🔨', vacuum: '🌀', magnet: '🧲' };

register('play', (root, route) => {
  const { mode, level = 1 } = route as Extract<Route, { name: 'play' }>;
  const session = new Session(mode, level);
  let finished = false;
  let pendingBoard = false;
  let alive = true;
  const timeouts: number[] = [];
  const later = (ms: number, fn: () => void) => timeouts.push(window.setTimeout(() => { if (alive) fn(); }, ms));

  const title = h('h2'), clock = h('div', { class: 'clock' }), sub = h('div', { class: 'sub' });
  const banner = h('div', { class: 'prompt hidden' });
  const canvas = h('canvas', { class: 'board' });
  const tools = h('div', { class: 'tools' });
  root.append(
    h('header', { class: 'bar' }, h('button', { class: 'icon', 'aria-label': 'Pause', text: '⏸', onclick: () => pause() }), title, coinPill()),
    h('div', { class: 'hud' }, clock, sub), banner, h('div', { class: 'stage' }, canvas), tools);

  const view = new BoardView(canvas, session, {
    exit: (e: Exit) => {
      if (e.combo > 1) flash(t('combo', { n: e.combo }));
      if (session.cleared) pendingBoard = true;
    },
    moveEnd: exited => {
      session.spendMove(exited);
      if (session.cleared) later(550, clearedBoard);
      else if (mode === 'classic' && session.movesLeft === 0) { session.over = true; later(500, fail); }
    },
    target: block => useOn(block),
    timeUp: () => later(100, fail),
    frame: updateHud,
  });
  view.tutorial = mode === 'adventure' && level <= 3 && !save.tutorialSeen.includes(level);

  function updateHud(): void {
    title.textContent = mode === 'adventure' ? t('level', { n: level }) : mode === 'daily' ? t('daily') : t('board', { n: session.boards });
    if (session.timed) {
      const s = Math.ceil(session.timeLeft);
      clock.textContent = `${session.frozen > 0 ? '❄️' : '⏱'} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      clock.classList.toggle('urgent', s <= 10 && session.started && session.frozen === 0);
      clock.classList.toggle('frozen', session.frozen > 0);
      const stars = '★'.repeat(session.stars) + '☆'.repeat(3 - session.stars);
      if (sub.textContent !== stars) sub.textContent = stars;
    } else {
      clock.textContent = `${t('score')} ${session.score}`;
      const m = `${t('moves')} ${session.movesLeft}${session.freeMoves ? ` (❄️${session.freeMoves})` : ''}`;
      if (sub.textContent !== m) sub.textContent = m;
      clock.classList.toggle('urgent', session.movesLeft <= 5);
    }
  }

  function flash(text: string): void {
    const el = h('div', { class: 'combo', text });
    root.append(el);
    later(900, () => el.remove());
  }

  function prompt(text: string, cancel?: () => void): void {
    banner.replaceChildren(h('span', { text }), ...(cancel ? [h('button', { class: 'btn small', text: t('cancel'), onclick: cancel })] : []));
    banner.classList.toggle('hidden', !text);
  }
  if (view.tutorial) prompt(t('tut' + level));

  // ----- boosters -----
  let armed: Booster | null = null;
  function renderTools(): void {
    tools.replaceChildren(
      ...BOOSTERS.map(b => h('button', { class: 'tool', 'aria-label': t(b), onclick: () => pickBooster(b) },
        h('span', { text: BOOSTER_ICON[b] }),
        h('small', { class: save.inventory[b] ? 'count' : 'price', text: save.inventory[b] ? '×' + save.inventory[b] : '🪙' + ECONOMY.prices[b] }))),
      h('button', { class: 'tool', 'aria-label': t('hint'), onclick: hint }, h('span', { text: '💡' }),
        h('small', { class: 'price', text: '🪙' + ECONOMY.prices.hint })));
  }

  function disarm(): void { armed = null; view.targeting = false; prompt(''); }

  function pickBooster(b: Booster): void {
    if (session.over || finished || view.locked || pendingBoard) return;
    if (!save.inventory[b] && !buyBooster(b)) { offerBooster(b); return; }
    renderTools();
    if (b === 'hammer' || b === 'vacuum') {
      armed = b; view.targeting = true; session.started = true;
      prompt(`${BOOSTER_ICON[b]} ${t('pickBlock')}`, disarm);
    } else apply(b);
  }

  function useOn(block: Block): void { if (armed) apply(armed, block); }

  function apply(kind: Booster, target?: Block): void {
    if (!save.inventory[kind]) return;
    save.inventory[kind]--;
    persist();
    disarm();
    sfx('boost'); buzz(40);
    session.started = true;
    session.boost(kind, target).forEach(e => view.animateExit(e));
    renderTools();
    if (session.cleared) later(550, clearedBoard);
  }

  function offerBooster(b: Booster): void {
    view.locked = true;
    const done = (close: () => void) => { close(); view.locked = false; renderTools(); };
    modal(close => [
      h('h3', { text: `${BOOSTER_ICON[b]} ${t(b)}` }), h('p', { text: t(b + 'Desc') }), h('p', { text: t('noCoins') }),
      h('button', { class: 'btn primary', text: t('freeAd'), onclick: async () => {
        if (await AdManager.rewarded()) { save.inventory[b]++; persist(); }
        done(close);
      } }),
      h('button', { class: 'btn', text: t('cancel'), onclick: () => done(close) }),
    ], false);
  }

  function hint(): void {
    if (session.over || finished || view.locked || pendingBoard) return;
    const move = session.hint();
    if (!move) { toast(t('noHint')); return; }
    if (!spend(ECONOMY.prices.hint)) { toast(t('noCoins')); return; }
    view.showHint(move);
  }

  // ----- outcomes -----
  function clearedBoard(): void {
    if (finished) return;
    pendingBoard = false;
    if (mode === 'classic') {
      const bonus = session.boardBonus();
      save.mostBlocks = Math.max(save.mostBlocks, session.released);
      persist();
      flash(t('boardClear', { n: bonus }));
      sfx('win');
      AdManager.countClear();
      later(900, async () => {
        view.locked = true;
        await AdManager.between();
        if (!alive) return;
        session.nextBoard(); view.newBoard(); view.locked = false;
        announceAchievements();
      });
      return;
    }
    win();
  }

  function win(): void {
    finished = true;
    view.locked = true;
    AdManager.countClear();
    prompt('');
    const ratio = session.timeLeft / session.timeLimit, stars = session.stars;
    let coins = 0;
    if (mode === 'adventure') {
      coins = levelReward(stars, ratio, save.stars[level] ?? 0);
      save.stars[level] = Math.max(stars, save.stars[level] ?? 0);
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, level + 1));
      if (level <= 3 && !save.tutorialSeen.includes(level)) save.tutorialSeen.push(level);
    } else if (save.dailyDone !== today()) {
      coins = dailyReward(ratio);
      save.dailyDone = today();
      save.dailiesWon++;
    }
    save.bestCombo = Math.max(save.bestCombo, session.maxCombo);
    persist();
    sfx('win'); buzz([30, 60, 30, 60, 60]);
    modal(() => [
      h('h3', { text: t('win') }),
      h('div', { class: 'stars', html: [1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s">★</span>`).join('') }),
      coins ? h('div', { class: 'reward', text: `+${coins}` }, h('i', { class: 'coin' })) : h('p', { text: t('dailyDone') }),
      ...(mode === 'adventure' && level < LEVELS.length
        ? [h('button', { class: 'btn primary', text: t('next'), onclick: () => void leave({ name: 'play', mode, level: level + 1 }) })] : []),
      h('button', { class: 'btn', text: t('restart'), onclick: () => void leave({ name: 'play', mode, level }) }),
      h('button', { class: 'btn', text: t('home'), onclick: () => void leave({ name: 'home' }) }),
    ], false);
    if (coins) addCoins(coins);
    announceAchievements();
  }

  /** Interstitials appear between screens, never during play. */
  let leaving = false;
  async function leave(next: Route): Promise<void> {
    if (leaving) return;
    leaving = true;
    if (next.name !== 'home') await AdManager.between();
    if (alive) go(next);
  }

  const canSkip = () => mode === 'adventure' && level < LEVELS.length && level >= save.unlocked;
  const skipButton = () => h('button', { class: 'btn', text: t('skip', { c: ECONOMY.prices.skip }), onclick: () => {
    if (!spend(ECONOMY.prices.skip)) { toast(t('noCoins')); return; }
    save.unlocked = level + 1; persist();
    go({ name: 'play', mode, level: level + 1 });
  } });

  function resume(): void {
    session.revive();
    view.locked = false;
  }

  function fail(): void {
    if (finished) return;
    view.locked = true;
    disarm();
    sfx('lose');
    const canRevive = session.revives < RULES.maxRevives;
    modal(close => [
      h('h3', { text: session.timed ? t('timeUp') : t('noMoves') }),
      h('p', { text: session.timed ? `+${RULES.reviveSeconds}s` : `+${RULES.reviveMoves} ${t('moves')}` }),
      ...(canRevive ? [
        h('button', { class: 'btn primary', text: t('revive', { c: ECONOMY.prices.revive }), onclick: () => {
          if (!spend(ECONOMY.prices.revive)) { toast(t('noCoins')); return; }
          close(); resume();
        } }),
        h('button', { class: 'btn ad', text: '▶ ' + t('reviveAd'), onclick: async () => {
          if (await AdManager.rewarded()) { close(); resume(); }
          else toast(t('adFail'));
        } }),
      ] : []),
      ...(canSkip() ? [skipButton()] : []),
      h('button', { class: 'btn', text: t('giveUp'), onclick: () => { close(); gameOver(); } }),
    ], false);
  }

  function gameOver(): void {
    finished = true;
    if (mode !== 'classic') { go({ name: mode === 'adventure' ? 'levels' : 'home' }); return; }
    const record = session.score > save.highScore;
    const coins = record && session.score > 0 ? highScoreReward(session.score) : 0;
    if (record) save.highScore = session.score;
    recordRun();
    modal(() => [
      h('h3', { text: record ? t('newHigh') : t('noMoves') }),
      h('div', { class: 'final', text: String(session.score) }),
      h('p', { text: `${t('mostBlocks')}: ${session.released} · ${t('bestCombo')}: x${session.maxCombo}` }),
      h('button', { class: 'btn primary', text: t('playAgain'), onclick: () => go({ name: 'play', mode }) }),
      h('button', { class: 'btn', text: t('home'), onclick: () => go({ name: 'home' }) }),
    ], false);
    if (coins) addCoins(coins);
    announceAchievements();
  }

  function recordRun(): void {
    if (session.score <= 0) return;
    save.leaderboard = [...save.leaderboard, { score: session.score, boards: session.boards, date: today() }]
      .sort((a, b) => b.score - a.score).slice(0, 5);
    save.mostBlocks = Math.max(save.mostBlocks, session.released);
    persist();
  }

  function pause(): void {
    if (finished || session.over || view.locked) return;
    view.locked = true;
    disarm();
    modal(close => [
      h('h3', { text: t('paused') }),
      h('button', { class: 'btn primary', text: t('resume'), onclick: () => { close(); view.locked = false; } }),
      ...(mode === 'classic'
        ? [h('button', { class: 'btn', text: t('giveUp'), onclick: () => { close(); session.over = true; gameOver(); } })]
        : [h('button', { class: 'btn', text: t('restart'), onclick: () => go({ name: 'play', mode, level }) })]),
      ...(canSkip() ? [skipButton()] : []),
      h('button', { class: 'btn', text: t('home'), onclick: () => {
        if (mode === 'classic') { save.highScore = Math.max(save.highScore, session.score); recordRun(); persist(); }
        go({ name: 'home' });
      } }),
    ], false);
  }

  const hidden = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', hidden);
  onBack(() => { if (!view.locked) pause(); });
  renderTools();
  updateHud();

  return () => {
    alive = false;
    view.destroy();
    timeouts.forEach(clearTimeout);
    document.removeEventListener('visibilitychange', hidden);
  };
});

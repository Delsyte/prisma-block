/** Shop, Settings and Profile. */
import { AdManager } from '../ads/AdManager.js';
import { syncMusic } from '../audio.js';
import { ECONOMY } from '../config.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { addCoins, buyBooster, countRewarded, rewardedLeft, spend } from '../data/economy.js';
import { BOOSTERS, persist, resetSave, save } from '../data/save.js';
import { t } from '../i18n.js';
import { header, refresh, register } from '../ui/app.js';
import { h, modal, toast } from '../ui/dom.js';
import { BOOSTER_ICON } from './play.js';

let tab: 'boosters' | 'special' = 'boosters';

async function watch(reward: () => void): Promise<void> {
  if (!rewardedLeft()) return;
  if (await AdManager.rewarded()) { countRewarded(); reward(); refresh(); }
}

const row = (icon: string, name: string, desc: string, ...actions: HTMLElement[]) =>
  h('div', { class: 'row' }, h('span', { class: 'row-icon', text: icon }),
    h('div', { class: 'row-text' }, h('b', { text: name }), h('small', { text: desc })),
    h('div', { class: 'row-actions' }, ...actions));

const buyButton = (price: number, onclick: () => void) => h('button', { class: 'btn small primary', text: `🪙 ${price}`, onclick });

register('shop', root => {
  const left = rewardedLeft();
  const body = h('div', { class: 'scroll' });
  if (tab === 'boosters') {
    for (const b of BOOSTERS) {
      body.append(row(BOOSTER_ICON[b], `${t(b)} · ${t('owned', { n: save.inventory[b] })}`, t(b + 'Desc'),
        buyButton(ECONOMY.prices[b], () => { if (buyBooster(b)) refresh(); else toast(t('noCoins')); }),
        h('button', { class: 'btn small ad', text: '▶ ' + t('freeAd'), disabled: !left, onclick: () => void watch(() => { save.inventory[b]++; persist(); }) })));
    }
    body.append(h('p', { class: 'note', text: t('leftToday', { n: left }) }));
  } else {
    body.append(
      row('🪙', t('freeCoins'), `${ECONOMY.rewardedCoins[0]}–${ECONOMY.rewardedCoins[1]} · ${t('leftToday', { n: left })}`,
        h('button', { class: 'btn small ad', text: '▶ ' + t('freeAd'), disabled: !left, onclick: () => void watch(() => {
          const [lo, hi] = ECONOMY.rewardedCoins;
          addCoins(lo + Math.floor(Math.random() * (hi - lo + 1)));
        }) })),
      row('🚫', t('removeAds'), t('removeAdsDesc'), save.removeAds
        ? h('span', { text: '✓ ' + t('done') })
        : buyButton(ECONOMY.prices.removeAds, () => {
          if (!spend(ECONOMY.prices.removeAds)) { toast(t('noCoins')); return; }
          save.removeAds = true; persist(); void AdManager.banner(false); refresh();
        })),
      row('🎁', t('starter'), t('starterDesc'), save.starterBought
        ? h('span', { text: '✓ ' + t('done') })
        : h('button', { class: 'btn small primary', text: t('demoBuy'), onclick: () => {
          save.starterBought = true;
          for (const b of BOOSTERS) save.inventory[b] += 3;
          addCoins(1500);
          refresh();
        } })),
      h('p', { class: 'note', text: t('demoNote') }));
  }
  const tabButton = (id: typeof tab) => h('button', { class: 'tab' + (tab === id ? ' on' : ''), text: t(id), onclick: () => { tab = id; refresh(); } });
  root.append(header(t('shop')), h('div', { class: 'tabs' }, tabButton('boosters'), tabButton('special')), body);
});

register('settings', root => {
  const toggle = (label: string, key: 'music' | 'sfx' | 'haptic') => h('button', {
    class: 'setting', role: 'switch', 'aria-checked': String(save.settings[key]),
    onclick: () => { save.settings[key] = !save.settings[key]; persist(); syncMusic(); refresh(); },
  }, h('span', { text: label }), h('i', { class: 'switch' + (save.settings[key] ? ' on' : '') }));
  root.append(header(t('settings')), h('div', { class: 'scroll' },
    toggle(t('music'), 'music'), toggle(t('sfx'), 'sfx'), toggle(t('haptic'), 'haptic'),
    h('button', { class: 'setting', onclick: () => { save.settings.lang = save.settings.lang === 'id' ? 'en' : 'id'; persist(); refresh(); } },
      h('span', { text: t('language') }), h('b', { text: save.settings.lang === 'id' ? 'Indonesia' : 'English' })),
    h('button', { class: 'btn danger', text: t('reset'), onclick: () => {
      modal(close => [
        h('p', { text: t('resetAsk') }),
        h('button', { class: 'btn danger', text: t('reset'), onclick: () => { resetSave(); close(); refresh(); } }),
        h('button', { class: 'btn', text: t('cancel'), onclick: close }),
      ]);
    } })));
});

register('profile', root => {
  const lang = save.settings.lang === 'id' ? 0 : 1;
  const stars = Object.values(save.stars);
  const stats: [string, string | number][] = [
    ['cleared', stars.filter(s => s > 0).length + ' / 50'], ['starsTotal', stars.reduce((a, b) => a + b, 0) + ' / 150'],
    ['highScore', save.highScore], ['bestCombo', 'x' + save.bestCombo], ['mostBlocks', save.mostBlocks],
    ['totalBlocks', save.totalBlocks], ['streak', save.streak], ['earned', save.coinsEarned],
  ];
  root.append(header(t('profile')), h('div', { class: 'scroll' },
    h('h3', { class: 'chapter', text: t('stats') }),
    h('div', { class: 'stats' }, ...stats.map(([k, v]) => h('div', {}, h('b', { text: String(v) }), h('small', { text: t(k) })))),
    h('h3', { class: 'chapter', text: t('leaderboard') }),
    ...(save.leaderboard.length
      ? save.leaderboard.map((e, i) => row(['🥇', '🥈', '🥉', '4', '5'][i]!, String(e.score), `${t('board', { n: e.boards })} · ${e.date}`))
      : [h('p', { class: 'note', text: t('empty') })]),
    h('h3', { class: 'chapter', text: t('achievements') }),
    ...ACHIEVEMENTS.map(a => {
      const done = save.achievements.includes(a.id);
      return row(done ? '🏆' : '🔒', a.name[lang]!, `${Math.min(a.value(), a.goal)} / ${a.goal}`, h('span', { text: done ? '✓' : `🪙 ${a.coins}` }));
    })));
});

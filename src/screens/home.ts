import { claimLogin, pendingLogin } from '../data/economy.js';
import { save, today } from '../data/save.js';
import { t } from '../i18n.js';
import { go, register } from '../ui/app.js';
import { announceAchievements, coinPill, h, modal } from '../ui/dom.js';

const big = (cls: string, icon: string, title: string, sub: string, onclick: () => void) =>
  h('button', { class: 'big ' + cls, onclick }, h('span', { class: 'big-icon', text: icon }),
    h('span', {}, h('b', { text: title }), h('small', { text: sub })));

const tile = (icon: string, label: string, onclick: () => void, badge = false) =>
  h('button', { class: 'tile' + (badge ? ' badge' : ''), onclick }, h('span', { text: icon }), h('small', { text: label }));

register('home', root => {
  const stars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const logo = h('div', { class: 'logo' },
    h('div', { class: 'logo-blocks', html: '<i></i><i></i><i></i><i></i>' }),
    h('h1', { html: 'PRISMA<span>SLIDE</span>' }));
  root.append(
    h('header', { class: 'bar' }, h('div', { class: 'stars-pill', text: '★ ' + stars }), coinPill()),
    logo,
    h('nav', { class: 'menu' },
      big('adventure', '🗺️', t('adventure'), `${t('level', { n: Math.min(save.unlocked, 50) })} · ${t('adventureSub')}`, () => go({ name: 'levels' })),
      big('classic', '♾️', t('classic'), `${t('classicSub')} · ${t('highScore')} ${save.highScore}`, () => go({ name: 'play', mode: 'classic' })),
      big('daily', '📅', t('daily'), save.dailyDone === today() ? '✓ ' + t('dailyDone') : '+30–80 🪙', () => {
        modal(close => [
          h('h3', { text: t('daily') }), h('p', { text: t('dailyIntro') }),
          h('button', { class: 'btn primary', text: t('play'), onclick: () => { close(); go({ name: 'play', mode: 'daily' }); } }),
        ]);
      }),
      h('div', { class: 'tiles' },
        tile('🛒', t('shop'), () => go({ name: 'shop' })),
        tile('👤', t('profile'), () => go({ name: 'profile' })),
        tile('⚙️', t('settings'), () => go({ name: 'settings' }))),
    ),
  );

  const bonus = pendingLogin();
  if (bonus) {
    modal(close => [
      h('h3', { text: t('loginTitle') }), h('p', { text: t('loginDay', { n: bonus.streak }) }),
      h('div', { class: 'reward', text: `+${bonus.coins}` }, h('i', { class: 'coin' })),
      h('button', { class: 'btn primary', text: t('claim'), onclick: () => { close(); claimLogin(); announceAchievements(); } }),
    ], false);
  }
});

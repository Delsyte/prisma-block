import { LEVELS } from '../data/levels.js';
import { save } from '../data/save.js';
import { t } from '../i18n.js';
import { go, header, register } from '../ui/app.js';
import { h } from '../ui/dom.js';

register('levels', root => {
  const list = h('div', { class: 'scroll' });
  let currentTile: HTMLElement | null = null;
  for (const [name, from, to] of [['easy', 1, 10], ['medium', 11, 30], ['hard', 31, 50]] as const) {
    const grid = h('div', { class: 'level-grid' });
    for (const l of LEVELS.slice(from - 1, to)) {
      const locked = l.id > save.unlocked, stars = save.stars[l.id] ?? 0;
      const btn = h('button', {
        class: `level ${name}${locked ? ' locked' : ''}${l.id === save.unlocked ? ' current' : ''}`,
        onclick: () => { if (!locked) go({ name: 'play', mode: 'adventure', level: l.id }); },
        'aria-label': t('level', { n: l.id }),
      }, h('b', { text: locked ? '🔒' : String(l.id) }),
        h('small', { html: [1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}">★</span>`).join('') }));
      if (l.id === save.unlocked) currentTile = btn;
      grid.append(btn);
    }
    list.append(h('h3', { class: 'chapter', text: `${t(name)} · ${from}–${to}` }), grid);
  }
  root.append(header(t('adventure')), list);
  requestAnimationFrame(() => currentTile?.scrollIntoView({ block: 'center' }));
});

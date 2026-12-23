import { sfx } from '../audio.js';
import { onCoins } from '../data/economy.js';
import { save } from '../data/save.js';
import { checkAchievements } from '../data/achievements.js';
import { t } from '../i18n.js';

type Props = { class?: string; html?: string; text?: string; onclick?: () => void; [attr: string]: unknown };

/** Tiny element builder. All html strings come from this codebase, never from user input. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') el.className = v as string;
    else if (k === 'html') el.innerHTML = v as string;
    else if (k === 'text') el.textContent = v as string;
    else if (k === 'onclick') el.addEventListener('click', () => { sfx('tap'); (v as () => void)(); });
    else el.setAttribute(k, String(v));
  }
  el.append(...kids.filter((x): x is Node | string => x !== null));
  return el;
}

export function toast(message: string): void {
  const el = h('div', { class: 'toast', text: message });
  document.getElementById('overlay')!.append(el);
  setTimeout(() => el.remove(), 2200);
}

export function modal(build: (close: () => void) => Node[], dismissable = true): () => void {
  const card = h('div', { class: 'card', role: 'dialog' });
  const back = h('div', { class: 'modal' }, card);
  const close = () => back.remove();
  if (dismissable) back.addEventListener('click', e => { if (e.target === back) close(); });
  card.append(...build(close));
  document.getElementById('overlay')!.append(back);
  return close;
}

export const closeModals = () => document.querySelectorAll('#overlay .modal').forEach(m => m.remove());

export function coinPill(): HTMLElement {
  return h('div', { class: 'coins' }, h('i', { class: 'coin' }), h('b', { class: 'coin-value', text: String(save.coins) }));
}

/** "+XX" popup with coins flying into the counter. */
function celebrate(gain: number): void {
  const overlay = document.getElementById('overlay')!;
  const target = document.querySelector('.screen:last-child .coins')?.getBoundingClientRect();
  const pop = h('div', { class: 'gain', text: `+${gain}` }, h('i', { class: 'coin' }));
  overlay.append(pop);
  setTimeout(() => pop.remove(), 1300);
  const tx = target ? target.left + 14 : window.innerWidth - 60, ty = target ? target.top + 14 : 30;
  for (let i = 0; i < 10; i++) {
    const c = h('i', { class: 'coin fly' });
    overlay.append(c);
    const sx = window.innerWidth / 2 + (Math.random() - 0.5) * 120, sy = window.innerHeight / 2 + (Math.random() - 0.5) * 80;
    c.animate([
      { transform: `translate(${sx}px,${sy}px) scale(.3)`, opacity: 0 },
      { transform: `translate(${sx + (Math.random() - 0.5) * 80}px,${sy - 50}px) scale(1.2)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${tx}px,${ty}px) scale(.7)`, opacity: 1 },
    ], { duration: 700, delay: i * 45, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).onfinish = () => c.remove();
  }
  sfx('coin');
}

onCoins(n => {
  if (n > 0) celebrate(n);
  document.querySelectorAll('.coin-value').forEach(e => (e.textContent = String(save.coins)));
});

export function announceAchievements(): void {
  const lang = save.settings.lang === 'id' ? 0 : 1;
  checkAchievements().forEach((a, i) => setTimeout(() => toast('🏆 ' + t('unlocked', { n: a.name[lang]! })), i * 900));
}

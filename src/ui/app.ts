/** Screen router with cross-fade transitions. */
import { AdManager } from '../ads/AdManager.js';
import type { Mode } from '../game/session.js';
import { closeModals, coinPill, h } from './dom.js';

export type Route =
  | { name: 'home' } | { name: 'levels' } | { name: 'shop' } | { name: 'settings' } | { name: 'profile' }
  | { name: 'play'; mode: Mode; level?: number };

type Screen = (root: HTMLElement, route: Route) => void | (() => void);

const screens = new Map<Route['name'], Screen>();
let current: { el: HTMLElement; route: Route; cleanup?: () => void } | null = null;
/** Lets a screen intercept the back button. */
let backHandler: (() => void) | null = null;

export const register = (name: Route['name'], screen: Screen) => screens.set(name, screen);
export const onBack = (fn: () => void) => { backHandler = fn; };

export function go(route: Route): void {
  closeModals();
  backHandler = null;
  const previous = current;
  previous?.cleanup?.();
  previous?.el.classList.add('leaving');
  setTimeout(() => previous?.el.remove(), 220);

  const el = h('section', { class: 'screen screen-' + route.name });
  document.getElementById('app')!.append(el);
  const cleanup = screens.get(route.name)!(el, route) ?? undefined;
  current = { el, route, cleanup };
  void AdManager.banner(route.name === 'home' || route.name === 'levels');
  if (route.name === 'home' && previous) void AdManager.returnedHome();
}

/** Redraw the current screen (after a language change or purchase). */
export const refresh = () => current && go(current.route);

export function back(): boolean {
  if (backHandler) { backHandler(); return true; }
  if (document.querySelector('#overlay .modal')) { closeModals(); return true; }
  if (current && current.route.name !== 'home') { go({ name: 'home' }); return true; }
  return false;
}

export function header(title: string): HTMLElement {
  return h('header', { class: 'bar' },
    h('button', { class: 'icon', 'aria-label': 'Back', text: '‹', onclick: () => go({ name: 'home' }) }),
    h('h2', { text: title }), coinPill());
}

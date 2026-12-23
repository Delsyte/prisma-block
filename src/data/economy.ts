import { ECONOMY } from '../config.js';
import { persist, save, today, type Booster } from './save.js';

type Listener = (gained: number) => void;
const listeners = new Set<Listener>();
export const onCoins = (fn: Listener): (() => void) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = (n: number) => listeners.forEach(f => f(n));

export function addCoins(n: number): void {
  save.coins += n;
  save.coinsEarned += n;
  persist();
  emit(n);
}

export function spend(n: number): boolean {
  if (save.coins < n) return false;
  save.coins -= n;
  persist();
  emit(-n);
  return true;
}

export function buyBooster(b: Booster): boolean {
  if (!spend(ECONOMY.prices[b])) return false;
  save.inventory[b]++;
  persist();
  return true;
}

export function levelReward(stars: number, timeRatio: number, previousStars: number): number {
  if (stars <= previousStars) return 10;
  return Math.min(50, [10, 25, 40][stars - 1]! + Math.round(10 * timeRatio));
}

export const highScoreReward = (score: number) => Math.min(100, 20 + Math.floor(score / 1000) * 5);
export const dailyReward = (timeRatio: number) => 30 + Math.round(50 * Math.max(0, Math.min(1, timeRatio)));

/** Returns today's login bonus if it has not been claimed yet. */
export function pendingLogin(): { coins: number; streak: number } | null {
  const now = today();
  if (save.lastLogin >= now) return null; // also ignores a clock set backwards
  const streak = save.lastLogin === today(-1) ? save.streak + 1 : 1;
  return { coins: Math.min(100, 50 + (streak - 1) * 10), streak };
}

export function claimLogin(): number {
  const p = pendingLogin();
  if (!p) return 0;
  save.lastLogin = today();
  save.streak = p.streak;
  addCoins(p.coins);
  return p.coins;
}

export function rewardedLeft(): number {
  return save.ads.date === today() ? Math.max(0, ECONOMY.rewardedPerDay - save.ads.count) : ECONOMY.rewardedPerDay;
}

export function countRewarded(): void {
  if (save.ads.date !== today()) save.ads = { date: today(), count: 0 };
  save.ads.count++;
  persist();
}

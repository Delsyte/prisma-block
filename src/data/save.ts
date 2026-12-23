import { ECONOMY } from '../config.js';

export type Booster = 'freeze' | 'hammer' | 'vacuum' | 'magnet';
export const BOOSTERS: Booster[] = ['freeze', 'hammer', 'vacuum', 'magnet'];

export interface SaveData {
  coins: number;
  inventory: Record<Booster, number>;
  stars: Record<number, number>;
  unlocked: number;
  highScore: number;
  bestCombo: number;
  mostBlocks: number;
  leaderboard: { score: number; boards: number; date: string }[];
  totalBlocks: number;
  coinsEarned: number;
  streak: number;
  lastLogin: string;
  ads: { date: string; count: number };
  dailyDone: string;
  dailiesWon: number;
  removeAds: boolean;
  starterBought: boolean;
  achievements: string[];
  tutorialSeen: number[];
  settings: { music: boolean; sfx: boolean; haptic: boolean; lang: 'id' | 'en' };
}

const KEY = 'prisma-slide-v1';

const fresh = (): SaveData => ({
  coins: ECONOMY.startCoins,
  inventory: { freeze: 0, hammer: 0, vacuum: 0, magnet: 0 },
  stars: {}, unlocked: 1, highScore: 0, bestCombo: 0, mostBlocks: 0, leaderboard: [],
  totalBlocks: 0, coinsEarned: 0, streak: 0, lastLogin: '', ads: { date: '', count: 0 },
  dailyDone: '', dailiesWon: 0, removeAds: false, starterBought: false, achievements: [], tutorialSeen: [],
  settings: { music: true, sfx: true, haptic: true, lang: typeof navigator !== 'undefined' && navigator.language?.startsWith('id') ? 'id' : 'en' },
});

function load(): SaveData {
  const base = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      return { ...base, ...raw, inventory: { ...base.inventory, ...raw.inventory }, settings: { ...base.settings, ...raw.settings } };
    }
  } catch { /* corrupted or blocked storage: start fresh */ }
  return base;
}

export const save: SaveData = load();

export function persist(): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage unavailable */ }
}

export function resetSave(): void {
  Object.assign(save, fresh(), { removeAds: save.removeAds, starterBought: save.starterBought });
  persist();
}

/** Local calendar day, YYYY-MM-DD. */
export function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

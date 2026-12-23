import { addCoins } from './economy.js';
import { persist, save } from './save.js';

export interface Achievement { id: string; coins: number; goal: number; value: () => number; name: [string, string]; }

const cleared = () => Object.values(save.stars).filter(s => s > 0).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', coins: 100, goal: 1, value: cleared, name: ['Langkah pertama', 'First steps'] },
  { id: 'lv10', coins: 150, goal: 10, value: cleared, name: ['Tamatkan 10 level', 'Clear 10 levels'] },
  { id: 'lv25', coins: 250, goal: 25, value: cleared, name: ['Tamatkan 25 level', 'Clear 25 levels'] },
  { id: 'lv50', coins: 500, goal: 50, value: cleared, name: ['Tamatkan 50 level', 'Clear all 50 levels'] },
  { id: 'perfect', coins: 300, goal: 10, value: () => Object.values(save.stars).filter(s => s === 3).length, name: ['10 level bintang tiga', '10 three-star levels'] },
  { id: 'combo5', coins: 150, goal: 5, value: () => save.bestCombo, name: ['Combo x5', 'Combo x5'] },
  { id: 'blocks100', coins: 100, goal: 100, value: () => save.totalBlocks, name: ['Keluarkan 100 blok', 'Release 100 blocks'] },
  { id: 'blocks500', coins: 300, goal: 500, value: () => save.totalBlocks, name: ['Keluarkan 500 blok', 'Release 500 blocks'] },
  { id: 'score5k', coins: 200, goal: 5000, value: () => save.highScore, name: ['Skor 5.000', 'Score 5,000'] },
  { id: 'streak7', coins: 400, goal: 7, value: () => save.streak, name: ['Login 7 hari beruntun', '7-day streak'] },
  { id: 'daily5', coins: 250, goal: 5, value: () => save.dailiesWon, name: ['5 tantangan harian', '5 daily challenges'] },
];

/** Grants every newly met achievement and returns them. */
export function checkAchievements(): Achievement[] {
  const unlocked = ACHIEVEMENTS.filter(a => !save.achievements.includes(a.id) && a.value() >= a.goal);
  for (const a of unlocked) {
    save.achievements.push(a.id);
    addCoins(a.coins);
  }
  if (unlocked.length) persist();
  return unlocked;
}

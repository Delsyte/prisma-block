import type { LevelData } from '../core/types.js';

export let LEVELS: LevelData[] = [];

export async function loadLevels(): Promise<void> {
  const inline = (globalThis as { __LEVELS__?: LevelData[] }).__LEVELS__;
  if (inline) { LEVELS = inline; return; }
  const res = await fetch('data/levels.json');
  if (!res.ok) throw new Error('levels.json: ' + res.status);
  LEVELS = await res.json();
}

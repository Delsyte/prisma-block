import { cloneState, exitGate, occupancy, reachable, removeBlock } from './board.js';
import type { BoardState, Gate } from './types.js';

export interface SolverMove { id: string; x: number; y: number; gate?: Gate; }

/** A block that can leave the board right now (possibly after sliding). */
export function findExit(s: BoardState): SolverMove | undefined {
  for (const b of s.blocks) {
    const occ = occupancy(s, b);
    for (const [x, y] of reachable(s, b, occ)) {
      const gate = exitGate(s, b, x, y, occ);
      if (gate) return { id: b.id, x, y, gate };
    }
  }
  return undefined;
}

const key = (s: BoardState) => s.blocks.map(b => `${b.id}${b.x},${b.y}`).join(';');

/**
 * Shortest list of moves ending in an exit (breadth-first).
 * Exits only ever free space, so taking any available exit is always safe.
 */
export function pathToNextExit(s: BoardState, maxNodes = 3000): SolverMove[] | undefined {
  const queue: { state: BoardState; path: SolverMove[] }[] = [{ state: s, path: [] }];
  const seen = new Set([key(s)]);
  let nodes = 0;
  for (let i = 0; i < queue.length; i++) {
    const { state, path } = queue[i]!;
    const exit = findExit(state);
    if (exit) return [...path, exit];
    for (let bi = 0; bi < state.blocks.length; bi++) {
      const b = state.blocks[bi]!;
      for (const [x, y] of reachable(state, b).slice(1)) {
        const next = cloneState(state);
        Object.assign(next.blocks[bi]!, { x, y });
        const k = key(next);
        if (seen.has(k)) continue;
        seen.add(k);
        if (++nodes > maxNodes) return undefined;
        queue.push({ state: next, path: [...path, { id: b.id, x, y }] });
      }
    }
  }
  return undefined;
}

/** Full solve. Returns the number of moves, or undefined if not solved within budget. */
export function solve(start: BoardState, maxNodes = 3000): { moves: number; setup: number } | undefined {
  const s = cloneState(start);
  let moves = 0, setup = 0;
  while (s.blocks.length) {
    const path = pathToNextExit(s, maxNodes);
    if (!path) return undefined;
    for (const m of path) {
      const b = s.blocks.find(o => o.id === m.id)!;
      b.x = m.x; b.y = m.y;
      if (m.gate) removeBlock(s, b);
    }
    moves += path.length;
    setup += path.length - 1;
  }
  return { moves, setup };
}

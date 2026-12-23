import { canExitVia, exitGate, fits, occupancy, reachable, size } from './board.js';
import { Rng } from './rng.js';
import { solve } from './solver.js';
import type { Block, BoardState, Cell, ColorId, Gate, Side } from './types.js';

export const COLORS: ColorId[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'cyan', 'pink'];

const SHAPES: Cell[][] = [
  [[0, 0]],
  [[0, 0], [1, 0]], [[0, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [0, 2], [1, 2]],
];

export interface GenOptions {
  w: number; h: number;
  blocks: number;
  colors: number;
  walls?: number;
  /** How many blocks only slide on one axis. */
  arrows?: number;
  /** How many blocks start frozen. */
  ice?: number;
  /** Random reversible moves applied after construction. */
  scramble?: number;
}

function makeGates(o: GenOptions, rng: Rng): Gate[] {
  const colors = rng.shuffle([...COLORS]).slice(0, o.colors);
  const sides: Side[] = rng.shuffle(['top', 'bottom', 'left', 'right'] as Side[]);
  const used: Record<Side, boolean[]> = {
    top: Array(o.w).fill(false), bottom: Array(o.w).fill(false), left: Array(o.h).fill(false), right: Array(o.h).fill(false),
  };
  const gates: Gate[] = [];
  colors.forEach((color, i) => {
    for (let attempt = 0; attempt < 40; attempt++) {
      const side = sides[(i + Math.floor(attempt / 10)) % 4]!;
      const span = used[side].length;
      const len = attempt > 25 ? 2 : 2 + rng.int(2);
      const at = rng.int(span - len + 1);
      if (used[side].slice(at, at + len).some(Boolean)) continue;
      used[side].fill(true, at, at + len);
      gates.push({ side, at, len, color });
      return;
    }
  });
  return gates;
}

function fitsGate(cells: Cell[], g: Gate): boolean {
  const horizontal = g.side === 'left' || g.side === 'right';
  return Math.max(...cells.map(c => c[horizontal ? 1 : 0])) + 1 <= g.len;
}

/** A position flush against the gate from which the block can leave. */
function doorway(s: BoardState, b: Block, g: Gate, occ: boolean[]): Cell | undefined {
  const { w, h } = size(b);
  for (let i = 0; i + (g.side === 'left' || g.side === 'right' ? h : w) <= g.len; i++) {
    const x = g.side === 'left' ? 0 : g.side === 'right' ? s.w - w : g.at + i;
    const y = g.side === 'top' ? 0 : g.side === 'bottom' ? s.h - h : g.at + i;
    if (fits(s, b, x, y, occ) && canExitVia(s, b, g, x, y, occ)) return [x, y];
  }
  return undefined;
}

/**
 * Builds a board backwards: each block enters through its own gate and slides
 * inward, so removing blocks in reverse order is always a valid solution.
 * Scrambling uses only reversible slides, so the board stays solvable.
 */
export function generate(o: GenOptions, seed: number): BoardState {
  const rng = new Rng(seed);
  const s: BoardState = { w: o.w, h: o.h, walls: new Set(), blocks: [], gates: makeGates(o, rng) };
  for (let i = 0; i < (o.walls ?? 0); i++) {
    const x = 1 + rng.int(o.w - 2), y = 1 + rng.int(o.h - 2);
    s.walls.add(y * o.w + x);
  }
  for (let attempt = 0; attempt < o.blocks * 40 && s.blocks.length < o.blocks; attempt++) {
    // Spread colours evenly over the gates.
    const count = (g: Gate) => s.blocks.filter(b => b.color === g.color).length;
    const least = Math.min(...s.gates.map(count));
    const gate = rng.pick(attempt % 3 ? s.gates.filter(g => count(g) === least) : s.gates);
    const cells = rng.pick(attempt > o.blocks * 20 ? SHAPES.slice(0, 3) : SHAPES);
    if (!fitsGate(cells, gate)) continue;
    const b: Block = { id: 'b' + s.blocks.length, color: gate.color, cells, x: 0, y: 0, ice: 0 };
    const occ = occupancy(s);
    const door = doorway(s, b, gate, occ);
    if (!door) continue;
    [b.x, b.y] = door;
    const spots = reachable(s, b, occ).filter(([x, y]) => !exitGate(s, b, x, y, occ));
    if (!spots.length) continue;
    // Prefer spots far from the door: longer routes make better puzzles.
    spots.sort((p, q) => Math.abs(q[0] - door[0]) + Math.abs(q[1] - door[1]) - Math.abs(p[0] - door[0]) - Math.abs(p[1] - door[1]));
    [b.x, b.y] = spots[rng.int(Math.max(1, Math.ceil(spots.length / 2)))]!;
    s.blocks.push(b);
  }
  addArrows(s, o.arrows ?? 0, rng);
  for (let i = 0; i < (o.scramble ?? 0); i++) {
    const b = rng.pick(s.blocks);
    const occ = occupancy(s, b);
    const spots = reachable(s, b, occ).filter(([x, y]) => !exitGate(s, b, x, y, occ));
    if (spots.length) [b.x, b.y] = rng.pick(spots);
  }
  addIce(s, o.ice ?? 0, rng);
  return s;
}

/** Restrict some blocks to one axis; only kept if the caller's solver still passes. */
function addArrows(s: BoardState, n: number, rng: Rng): void {
  for (const b of rng.shuffle([...s.blocks]).slice(0, n)) {
    const g = s.gates.find(x => x.color === b.color)!;
    b.axis = g.side === 'left' || g.side === 'right' ? 'h' : 'v';
  }
}

function addIce(s: BoardState, n: number, rng: Rng): void {
  rng.shuffle([...s.blocks]).slice(0, n).forEach((b, i) => { b.ice = i + 1; });
}

/** generate() plus a solver check (arrows and ice are not covered by construction). */
export function generateFair(o: GenOptions, seed: number): BoardState {
  for (let i = 0; i < 40; i++) {
    const s = generate(o, seed + i * 7919);
    if (s.blocks.length >= o.blocks - 2 && solve(s, 400)) return s;
  }
  return generate({ ...o, arrows: 0, ice: 0, scramble: 0 }, seed);
}

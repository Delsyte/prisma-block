import type { Block, BoardState, Cell, Gate, LevelData, Side } from './types.js';

export const DIRS: Record<Side, Cell> = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

export function size(b: Block): { w: number; h: number } {
  return { w: Math.max(...b.cells.map(c => c[0])) + 1, h: Math.max(...b.cells.map(c => c[1])) + 1 };
}

/** Occupancy grid without the given block: true = blocked. */
export function occupancy(s: BoardState, except?: Block): boolean[] {
  const occ = new Array<boolean>(s.w * s.h).fill(false);
  for (const i of s.walls) occ[i] = true;
  for (const b of s.blocks) {
    if (b === except) continue;
    for (const [cx, cy] of b.cells) occ[(b.y + cy) * s.w + b.x + cx] = true;
  }
  return occ;
}

export function fits(s: BoardState, b: Block, x: number, y: number, occ: boolean[]): boolean {
  return b.cells.every(([cx, cy]) => {
    const px = x + cx, py = y + cy;
    return px >= 0 && py >= 0 && px < s.w && py < s.h && !occ[py * s.w + px];
  });
}

export function axisAllows(b: Block, dx: number, dy: number): boolean {
  return !b.axis || (b.axis === 'h' ? dy === 0 : dx === 0);
}

/** Can the block at (x, y) leave the board straight through this gate? */
export function canExitVia(s: BoardState, b: Block, g: Gate, x: number, y: number, occ: boolean[]): boolean {
  if (b.ice > 0 || b.color !== g.color) return false;
  const [dx, dy] = DIRS[g.side];
  if (!axisAllows(b, dx, dy)) return false;
  const { w, h } = size(b);
  const horizontal = g.side === 'left' || g.side === 'right';
  const lo = horizontal ? y : x;
  const extent = horizontal ? h : w;
  if (lo < g.at || lo + extent > g.at + g.len) return false;
  const touching = g.side === 'left' ? x === 0 : g.side === 'right' ? x + w === s.w
    : g.side === 'top' ? y === 0 : y + h === s.h;
  if (!touching) return false;
  for (let k = 1; k <= Math.max(s.w, s.h); k++) {
    for (const [cx, cy] of b.cells) {
      const px = x + cx + dx * k, py = y + cy + dy * k;
      if (px >= 0 && py >= 0 && px < s.w && py < s.h && occ[py * s.w + px]) return false;
    }
  }
  return true;
}

export function exitGate(s: BoardState, b: Block, x = b.x, y = b.y, occ = occupancy(s, b)): Gate | undefined {
  return s.gates.find(g => canExitVia(s, b, g, x, y, occ));
}

/** Every position the block can slide to (including where it is now). */
export function reachable(s: BoardState, b: Block, occ = occupancy(s, b)): Cell[] {
  if (b.ice > 0) return [[b.x, b.y]];
  const out: Cell[] = [[b.x, b.y]];
  const seen = new Set<number>([b.y * s.w + b.x]);
  for (let i = 0; i < out.length; i++) {
    const [x, y] = out[i]!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy, key = ny * s.w + nx;
      if (!axisAllows(b, dx, dy) || seen.has(key) || !fits(s, b, nx, ny, occ)) continue;
      seen.add(key);
      out.push([nx, ny]);
    }
  }
  return out;
}

/** Removes a block and thaws the frozen ones. Returns ids that just thawed. */
export function removeBlock(s: BoardState, b: Block): string[] {
  s.blocks = s.blocks.filter(o => o !== b);
  const thawed: string[] = [];
  for (const o of s.blocks) if (o.ice > 0 && --o.ice === 0) thawed.push(o.id);
  return thawed;
}

export function cloneState(s: BoardState): BoardState {
  return { ...s, blocks: s.blocks.map(b => ({ ...b })) };
}

export function fromLevel(l: LevelData): BoardState {
  const h = l.grid.length, w = l.grid[0]!.length;
  const walls = new Set<number>();
  const found: Record<string, Cell[]> = {};
  l.grid.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '#') walls.add(y * w + x);
    else if (ch !== '.') (found[ch] ??= []).push([x, y]);
  }));
  const blocks = Object.entries(found).map(([id, abs]) => {
    const x = Math.min(...abs.map(c => c[0])), y = Math.min(...abs.map(c => c[1]));
    const def = l.blocks[id];
    if (!def) throw new Error(`Level ${l.id}: block ${id} has no definition`);
    return { id, color: def.color, axis: def.axis, ice: def.ice ?? 0, x, y, cells: abs.map(([a, b]) => [a - x, b - y] as Cell) };
  });
  return { w, h, walls, blocks, gates: l.gates };
}

export function toLevel(s: BoardState, id: number, time: number): LevelData {
  const rows: string[][] = Array.from({ length: s.h }, (_, y) => Array.from({ length: s.w }, (_, x) => (s.walls.has(y * s.w + x) ? '#' : '.')));
  const blocks: LevelData['blocks'] = {};
  s.blocks.forEach((b, i) => {
    const letter = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i]!;
    for (const [cx, cy] of b.cells) rows[b.y + cy]![b.x + cx] = letter;
    blocks[letter] = { color: b.color, ...(b.axis ? { axis: b.axis } : {}), ...(b.ice ? { ice: b.ice } : {}) };
  });
  return { id, time, grid: rows.map(r => r.join('')), blocks, gates: s.gates };
}

export type ColorId = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'cyan' | 'pink';
export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Axis = 'h' | 'v';
export type Cell = [number, number];

export interface Block {
  id: string;
  color: ColorId;
  /** Offsets from (x, y); the minimum offset on each axis is 0. */
  cells: Cell[];
  x: number;
  y: number;
  /** If set, the block only slides along this axis. */
  axis?: Axis;
  /** Frozen until this many other blocks have left the board. */
  ice: number;
}

export interface Gate { side: Side; at: number; len: number; color: ColorId; }

export interface BoardState {
  w: number;
  h: number;
  walls: Set<number>;
  blocks: Block[];
  gates: Gate[];
}

export interface LevelData {
  id: number;
  time: number;
  /** '.' empty, '#' wall, any letter = a block. */
  grid: string[];
  blocks: Record<string, { color: ColorId; axis?: Axis; ice?: number }>;
  gates: Gate[];
}

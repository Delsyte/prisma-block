/** Rules of one run: timer, move budget, scoring, boosters. No DOM here. */
import { fromLevel, removeBlock, size } from '../core/board.js';
import { generateFair } from '../core/generator.js';
import { pathToNextExit, type SolverMove } from '../core/solver.js';
import type { Block, BoardState, Gate } from '../core/types.js';
import { RULES } from '../config.js';
import { LEVELS } from '../data/levels.js';
import { persist, save, today, type Booster } from '../data/save.js';

export type Mode = 'adventure' | 'classic' | 'daily';
export interface Exit { block: Block; gate: Gate; points: number; combo: number; thawed: string[]; }

export class Session {
  state: BoardState;
  timeLimit = 0;
  timeLeft = 0;
  frozen = 0;
  movesLeft = RULES.classicStartMoves;
  freeMoves = 0;
  score = 0;
  combo = 0;
  maxCombo = 0;
  released = 0;
  boards = 1;
  revives = 0;
  started = false;
  over = false;
  private boardTime = 0;

  constructor(readonly mode: Mode, readonly level = 1) {
    if (mode === 'adventure') {
      const l = LEVELS[level - 1]!;
      this.state = fromLevel(l);
      this.timeLimit = l.time;
    } else if (mode === 'daily') {
      this.state = generateFair({ w: 6, h: 7, blocks: 9, colors: 5, walls: 2, arrows: 2, ice: 1, scramble: 30 }, Number(today().replace(/-/g, '')));
      this.timeLimit = 110;
    } else {
      this.state = this.classicBoard();
    }
    this.timeLeft = this.timeLimit;
  }

  get timed(): boolean { return this.mode !== 'classic'; }
  get stars(): number {
    const r = this.timeLeft / this.timeLimit;
    return r >= 0.5 ? 3 : r >= 0.25 ? 2 : 1;
  }

  private classicBoard(): BoardState {
    const n = this.boards - 1;
    return generateFair({
      w: n < 6 ? 6 : 7, h: n < 3 ? 7 : 8,
      blocks: Math.min(12, 6 + Math.floor(n / 2)), colors: Math.min(6, 4 + Math.floor(n / 3)),
      walls: n < 2 ? 0 : 1 + (n % 2), arrows: n < 3 ? 0 : 2, ice: n < 5 ? 0 : 1, scramble: 10 + n * 3,
    }, Math.floor(Math.random() * 1e9));
  }

  nextBoard(): void {
    this.boards++;
    this.state = this.classicBoard();
    this.boardTime = 0;
  }

  /** Advances the clock. Returns true when time has just run out. */
  tick(dt: number): boolean {
    if (this.over || !this.started || this.cleared) return false;
    this.boardTime += dt;
    if (!this.timed) return false;
    if (this.frozen > 0) { this.frozen = Math.max(0, this.frozen - dt); return false; }
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft > 0) return false;
    this.over = true;
    return true;
  }

  /** A finished drag costs one move in Classic. */
  spendMove(exited: boolean): void {
    if (!exited) this.combo = 0;
    if (this.mode !== 'classic') return;
    if (this.freeMoves > 0) this.freeMoves--;
    else this.movesLeft = Math.max(0, this.movesLeft - 1);
  }

  exit(block: Block, gate: Gate, viaBooster = false): Exit {
    this.combo = viaBooster ? this.combo : this.combo + 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const points = Math.round(100 * (1 + 0.5 * Math.max(0, this.combo - 1)));
    this.score += points;
    this.released++;
    save.totalBlocks++;
    if (this.mode === 'classic') save.bestCombo = Math.max(save.bestCombo, this.combo);
    const thawed = removeBlock(this.state, block);
    persist();
    return { block, gate, points, combo: this.combo, thawed };
  }

  get cleared(): boolean { return this.state.blocks.length === 0; }

  /** Classic: bonus for finishing a board, plus fresh moves. */
  boardBonus(): number {
    const bonus = 500 + Math.max(0, Math.round((45 - this.boardTime) * 20));
    this.score += bonus;
    this.movesLeft += 8 + Math.min(12, 6 + Math.floor(this.boards / 2));
    return bonus;
  }

  revive(): void {
    this.revives++;
    this.over = false;
    if (this.timed) this.timeLeft = Math.min(this.timeLimit, this.timeLeft + RULES.reviveSeconds);
    else this.movesLeft += RULES.reviveMoves;
  }

  private gateDistance(b: Block, g: Gate): number {
    const { w, h } = size(b);
    const x = g.side === 'left' ? 0 : g.side === 'right' ? this.state.w - w : g.at;
    const y = g.side === 'top' ? 0 : g.side === 'bottom' ? this.state.h - h : g.at;
    return Math.abs(x - b.x) + Math.abs(y - b.y);
  }

  private gateFor(b: Block): Gate {
    return this.state.gates.filter(g => g.color === b.color).sort((p, q) => this.gateDistance(b, p) - this.gateDistance(b, q))[0]!;
  }

  /** Applies a booster; returns the blocks it removed. */
  boost(kind: Booster, target?: Block): Exit[] {
    if (kind === 'freeze') {
      if (this.timed) this.frozen += RULES.freezeSeconds;
      else this.freeMoves += RULES.freezeMoves;
      return [];
    }
    let victims: Block[] = [];
    if (kind === 'hammer' && target) victims = [target];
    if (kind === 'vacuum' && target) victims = this.state.blocks.filter(b => b.color === target.color);
    if (kind === 'magnet') {
      const near = (b: Block) => this.gateDistance(b, this.gateFor(b));
      victims = [...this.state.blocks].sort((a, b) => near(a) - near(b)).slice(0, 2);
    }
    return victims.map(b => this.exit(b, this.gateFor(b), true));
  }

  hint(): SolverMove | undefined { return pathToNextExit(this.state, 4000)?.[0]; }
}

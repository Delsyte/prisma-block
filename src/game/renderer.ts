import type { Block, BoardState, ColorId, Gate } from '../core/types.js';

/** [top face, side/shadow, highlight, symbol]. Symbols help colour-blind players. */
export const PALETTE: Record<ColorId, [string, string, string, string]> = {
  red: ['#ff4d6d', '#b81d43', '#ff8ca0', '●'], blue: ['#3d8bff', '#1c52b8', '#86b8ff', '◆'],
  green: ['#35d07f', '#178a4f', '#82e8b2', '▲'], yellow: ['#ffc93c', '#c28a00', '#ffe08a', '★'],
  purple: ['#9b6bff', '#6234c4', '#c3a5ff', '■'], orange: ['#ff8a34', '#bd5508', '#ffb67f', '✚'],
  cyan: ['#22d3ee', '#0c8ca3', '#86eaf8', '♥'], pink: ['#ff6fd1', '#b82f8c', '#ffaae4', '✿'],
};

export interface Layout { cell: number; x: number; y: number; frame: number; }

export function layoutFor(s: BoardState, width: number, height: number): Layout {
  const cell = Math.floor(Math.min(width / (s.w + 0.9), height / (s.h + 0.9), 84));
  return { cell, frame: cell * 0.36, x: (width - cell * s.w) / 2, y: (height - cell * s.h) / 2 };
}

export function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

export function drawBoard(c: CanvasRenderingContext2D, s: BoardState, l: Layout, time: number, glow?: Gate): void {
  const { cell, frame, x, y } = l, W = s.w * cell, H = s.h * cell;
  c.fillStyle = '#171238';
  roundRect(c, x - frame, y - frame + 6, W + frame * 2, H + frame * 2, frame); c.fill();
  c.fillStyle = '#4a3f8f';
  roundRect(c, x - frame, y - frame, W + frame * 2, H + frame * 2, frame); c.fill();
  c.fillStyle = '#241d52';
  c.fillRect(x, y, W, H);
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
    c.fillStyle = (i + j) % 2 ? '#2a2260' : '#2e266a';
    roundRect(c, x + i * cell + 1.5, y + j * cell + 1.5, cell - 3, cell - 3, cell * 0.14); c.fill();
    if (s.walls.has(j * s.w + i)) drawWall(c, x + i * cell, y + j * cell, cell);
  }
  for (const g of s.gates) drawGate(c, s, l, g, time, g === glow);
}

function drawWall(c: CanvasRenderingContext2D, x: number, y: number, cell: number): void {
  c.fillStyle = '#4b4670';
  roundRect(c, x + 3, y + 3, cell - 6, cell - 6, cell * 0.16); c.fill();
  c.fillStyle = '#7b75a6';
  roundRect(c, x + 3, y + 3, cell - 6, cell - 12, cell * 0.16); c.fill();
  c.fillStyle = '#4b4670';
  for (const [dx, dy] of [[0.25, 0.22], [0.72, 0.22], [0.25, 0.66], [0.72, 0.66]] as const) {
    c.beginPath(); c.arc(x + cell * dx, y + cell * dy, cell * 0.05, 0, Math.PI * 2); c.fill();
  }
}

export function gateRect(s: BoardState, l: Layout, g: Gate): { x: number; y: number; w: number; h: number } {
  const { cell, frame, x, y } = l;
  const along = g.at * cell + 3, length = g.len * cell - 6, t = frame * 0.92;
  if (g.side === 'top') return { x: x + along, y: y - t, w: length, h: t };
  if (g.side === 'bottom') return { x: x + along, y: y + s.h * cell, w: length, h: t };
  if (g.side === 'left') return { x: x - t, y: y + along, w: t, h: length };
  return { x: x + s.w * cell, y: y + along, w: t, h: length };
}

function drawGate(c: CanvasRenderingContext2D, s: BoardState, l: Layout, g: Gate, time: number, glow: boolean): void {
  const r = gateRect(s, l, g), [face, side, light] = PALETTE[g.color];
  c.save();
  c.shadowColor = face;
  c.shadowBlur = glow ? 24 + Math.sin(time * 8) * 10 : 8;
  c.fillStyle = side;
  roundRect(c, r.x, r.y, r.w, r.h, l.frame * 0.4); c.fill();
  c.shadowBlur = 0;
  c.fillStyle = face;
  roundRect(c, r.x + 2, r.y + 2, r.w - 4, r.h - 4, l.frame * 0.3); c.fill();
  c.fillStyle = light;
  c.font = `900 ${Math.round(l.frame * 0.78)}px system-ui`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(PALETTE[g.color][3], r.x + r.w / 2, r.y + r.h / 2 + 1);
  c.restore();
}

/** Union of rounded cell squares plus bridges, so polyominoes read as one piece. */
function shape(c: CanvasRenderingContext2D, b: Block, ox: number, oy: number, cell: number, inset: number): void {
  const has = (i: number, j: number) => b.cells.some(k => k[0] === i && k[1] === j);
  const r = cell * 0.2, size = cell - inset * 2;
  c.beginPath();
  for (const [i, j] of b.cells) {
    const x = ox + i * cell + inset, y = oy + j * cell + inset;
    c.roundRect(x, y, size, size, r);
    if (has(i + 1, j)) c.rect(x + size - r, y, inset * 2 + r * 2, size);
    if (has(i, j + 1)) c.rect(x, y + size - r, size, inset * 2 + r * 2);
    if (has(i + 1, j) && has(i, j + 1) && has(i + 1, j + 1)) c.rect(x + size - r, y + size - r, inset * 2 + r * 2, inset * 2 + r * 2);
  }
}

export function drawBlock(c: CanvasRenderingContext2D, b: Block, px: number, py: number, cell: number, lifted = 0, highlight = false): void {
  const [face, side, light, symbol] = PALETTE[b.color];
  const depth = cell * (0.1 + lifted * 0.06), inset = cell * 0.04;
  c.save();
  c.shadowColor = highlight ? '#fff' : 'rgba(0,0,0,.45)';
  c.shadowBlur = highlight ? 22 : 6 + lifted * 14;
  c.shadowOffsetY = highlight ? 0 : 3 + lifted * 6;
  c.fillStyle = side;
  shape(c, b, px, py, cell, inset); c.fill('nonzero');
  c.restore();
  c.fillStyle = face;
  shape(c, b, px, py - depth, cell, inset); c.fill('nonzero');
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [i, j] of b.cells) {
    const x = px + i * cell, y = py + j * cell - depth;
    c.fillStyle = light;
    c.globalAlpha = 0.45;
    roundRect(c, x + cell * 0.18, y + cell * 0.14, cell * 0.64, cell * 0.16, cell * 0.08); c.fill();
    c.globalAlpha = 0.6;
    c.font = `900 ${Math.round(cell * 0.32)}px system-ui`;
    c.fillText(symbol, x + cell / 2, y + cell * 0.58);
    c.globalAlpha = 1;
  }
  const [i, j] = b.cells[0]!;
  const cx = px + i * cell + cell / 2, cy = py + j * cell - depth + cell / 2;
  if (b.axis) {
    c.fillStyle = '#fff';
    c.font = `900 ${Math.round(cell * 0.62)}px system-ui`;
    c.fillText(b.axis === 'h' ? '↔' : '↕', cx, cy);
  }
  if (b.ice > 0) {
    c.fillStyle = 'rgba(190,235,255,.72)';
    shape(c, b, px, py - depth, cell, inset * 2); c.fill('nonzero');
    c.fillStyle = '#12507a';
    c.font = `900 ${Math.round(cell * 0.44)}px system-ui`;
    c.fillText('❄' + b.ice, cx, cy);
  }
}

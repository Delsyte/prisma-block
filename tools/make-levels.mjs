// Designs the 50 Adventure levels: 1-10 are drawn by hand below, 11-50 are searched
// against a difficulty curve. Every level is verified by the solver.
import { writeFileSync } from 'node:fs';
import { exitGate, fromLevel, reachable, toLevel } from '../dist/js/core/board.js';
import { generate } from '../dist/js/core/generator.js';
import { solve } from '../dist/js/core/solver.js';

const g = (side, at, len, color) => ({ side, at, len, color });
const L = (grid, colors, gates, extra = {}) => ({
  grid,
  blocks: Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, { color: c, ...extra[k] }])),
  gates,
});

const hand = [
  L(['.....', '.....', '..AA.', '.....', '.....'], { A: 'red' }, [g('left', 1, 3, 'red')]),
  L(['.....', '.A...', '.A...', '...B.', '...B.'], { A: 'red', B: 'blue' }, [g('right', 0, 3, 'red'), g('left', 2, 3, 'blue')]),
  L(['.....', '.AA..', 'BBBB.', '.....', '.....'], { A: 'red', B: 'blue' }, [g('bottom', 1, 2, 'red'), g('right', 1, 2, 'blue')]),
  L(['.....', '.AA..', '.AA..', 'BBB..', '..C..', '..C..'], { A: 'green', B: 'yellow', C: 'red' },
    [g('top', 1, 2, 'green'), g('right', 3, 2, 'yellow'), g('left', 0, 2, 'red')]),
  L(['A....', 'AA.BB', '.....', '.CC..', '..C.D', '....D'], { A: 'blue', B: 'red', C: 'yellow', D: 'green' },
    [g('right', 3, 3, 'blue'), g('bottom', 0, 2, 'red'), g('top', 2, 3, 'yellow'), g('left', 1, 3, 'green')]),
  L(['.....', 'AAAB.', '...B.', '.#...', 'CC.DD', '.....'], { A: 'purple', B: 'red', C: 'green', D: 'blue' },
    [g('bottom', 0, 3, 'purple'), g('left', 3, 3, 'red'), g('top', 3, 2, 'green'), g('top', 0, 2, 'blue')]),
  L(['AA..B', '....B', '.CC..', '.CC..', 'D....', 'DEE..'], { A: 'red', B: 'blue', C: 'yellow', D: 'green', E: 'purple' },
    [g('bottom', 3, 2, 'red'), g('left', 0, 2, 'blue'), g('right', 2, 2, 'yellow'), g('top', 2, 2, 'green'), g('top', 0, 2, 'purple')]),
  L(['.....', 'AAAAA', '.....', 'BB.CC', '.....', '.DD..'], { A: 'orange', B: 'red', C: 'blue', D: 'green' },
    [g('bottom', 0, 5, 'orange'), g('left', 2, 2, 'red'), g('right', 2, 2, 'blue'), g('left', 4, 2, 'green')],
    { A: { axis: 'v' } }),
  L(['..AA..', '.B..C.', '.B..C.', '.DDDD.', '......', 'EE..FF'],
    { A: 'red', B: 'blue', C: 'green', D: 'yellow', E: 'purple', F: 'orange' },
    [g('bottom', 2, 2, 'red'), g('right', 1, 3, 'blue'), g('left', 1, 3, 'green'), g('top', 1, 4, 'yellow'), g('top', 0, 1, 'purple'), g('right', 4, 2, 'purple'), g('left', 4, 2, 'orange')]),
  L(['AA.BB.', 'A...B.', '..CC..', '..CC..', '.D...E', 'DD..EE'],
    { A: 'red', B: 'blue', C: 'green', D: 'yellow', E: 'purple' },
    [g('right', 0, 3, 'red'), g('left', 0, 3, 'blue'), g('bottom', 2, 2, 'green'), g('top', 0, 3, 'yellow'), g('top', 3, 3, 'purple')],
    { C: { ice: 2 } }),
];

const levels = [];
const timeFor = (id, n) => (id <= 10 ? 60 + n * 10 : id <= 30 ? 30 + n * 10 : 25 + n * 9);

hand.forEach((h, i) => {
  const l = { id: i + 1, time: 0, ...h };
  l.time = timeFor(l.id, Object.keys(l.blocks).length);
  const r = solve(fromLevel(l), 20000);
  if (!r) throw new Error('Hand level ' + l.id + ' is not solvable');
  levels.push(l);
});

const exitable = s => s.blocks.filter(b => reachable(s, b).some(([x, y]) => exitGate(s, b, x, y))).length;

for (let id = 11; id <= 50; id++) {
  const hard = id > 30;
  const t = hard ? (id - 31) / 19 : (id - 11) / 19;
  const opts = hard
    ? { w: t < 0.5 ? 6 : 7, h: t < 0.5 ? 8 : 9, blocks: Math.round(10 + t * 2.4), colors: 5 + Math.round(t * 2), walls: 1 + (id % 2), arrows: 2 + Math.round(t * 2), ice: 2 + Math.round(t), scramble: 90 }
    : { w: 6, h: t < 0.5 ? 6 : 7, blocks: Math.round(6 + t * 4), colors: 4 + Math.round(t), walls: id % 4 === 0 ? 2 : id % 3 === 0 ? 1 : 0, arrows: id >= 16 ? 1 + (id % 2) : 0, ice: id >= 21 ? 1 + (id % 2) : 0, scramble: 15 };
  let best;
  let tried = 0;
  for (let seed = id * 1000; tried < (hard ? 30 : 60) && seed < id * 1000 + 999 || (!best && seed < id * 1000 + 9000); seed++) {
    const s = generate(opts, seed);
    if (s.blocks.length < opts.blocks - 2) continue;
    const r = solve(s, hard ? 1200 : 600);
    if (!r) continue;
    tried++;
    const score = s.blocks.length * 3 + r.setup * (hard ? 9 : 4) - exitable(s) * 4;
    if (!best || score > best.score) best = { s, score, seed, r };
  }
  if (!best) throw new Error('No candidate for level ' + id);
  levels.push(toLevel(best.s, id, timeFor(id, best.s.blocks.length)));
  console.log(`level ${id}: ${best.s.blocks.length} blocks, ${best.r.moves} moves (${best.r.setup} setup), seed ${best.seed}`);
}

writeFileSync(new URL('../public/data/levels.json', import.meta.url), '[\n' + levels.map(l => JSON.stringify(l)).join(',\n') + '\n]\n');
console.log('Wrote', levels.length, 'levels');

// Checks every level can be solved and the Classic generator stays fair.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromLevel } from '../dist/js/core/board.js';
import { generateFair } from '../dist/js/core/generator.js';
import { solve } from '../dist/js/core/solver.js';

const levels = JSON.parse(readFileSync('public/data/levels.json', 'utf8'));
assert.equal(levels.length, 50);
for (const l of levels) assert.ok(solve(fromLevel(l), 20000), `level ${l.id} is not solvable`);
console.log('✓ 50 levels solvable');

for (let seed = 1; seed <= 200; seed++) {
  const s = generateFair({ w: 7, h: 8, blocks: 11, colors: 6, walls: 2, arrows: 2, ice: 1, scramble: 25 }, seed);
  assert.ok(solve(s, 3000), `generated board ${seed} is not solvable`);
}
console.log('✓ 200 generated boards solvable');

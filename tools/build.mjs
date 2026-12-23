// dist/ = public/ + compiled TypeScript. Works for GitHub Pages and Capacitor.
import { execSync } from 'node:child_process';
import { cpSync, rmSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
execSync('tsc -p tsconfig.json', { stdio: 'inherit', env: { ...process.env, PATH: `node_modules/.bin:${process.env.PATH}` } });
cpSync('public', 'dist', { recursive: true });
writeFileSync('dist/.nojekyll', '');
console.log('Built dist/');

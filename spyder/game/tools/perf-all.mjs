// Q3 — perf: run perf.mjs for every room (action + makeover) and each boss
// phase, and collect the mean/p95 lines into one log.
//   node perf-all.mjs
import { execFileSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './review.mjs';

const out = join(scratchDir('26'), 'perf-all.log');
const toolsDir = dirname(fileURLToPath(import.meta.url));
writeFileSync(out, 'Spyder Q3 perf — mean / p95 per state (perf.mjs, 4 s each)\n\n', 'utf8');

const ROOMS = [
  'front-porch', 'living-room', 'family-room', 'kitchen', 'dining-room',
  'downstairs-bathroom', 'upstairs-hallway', 'master-bedroom', 'kids-bedroom',
  'study', 'upstairs-bathroom', 'attic', 'basement', 'greenhouse', 'the-wall',
];
const BOSS_STATES = {
  'attic': ['queen-nest', 'queen-swing', 'queen-rage'],
  'the-wall': ['nests', 'wake', 'light'],
};

function run(args) {
  const cmd = process.execPath;
  const res = execFileSync(cmd, ['perf.mjs', ...args], { cwd: toolsDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return res;
}

for (const room of ROOMS) {
  for (const state of ['action', 'makeover']) {
    process.stdout.write(`[perf] ${room} ${state} … `);
    try {
      const r = run(['--room=' + room, '--state=' + state]);
      const line = r.split('\n').find((l) => l.includes('frames in'));
      console.log(line ? line.trim() : '(no line)');
      appendFileSync(out, `${room} ${state}: ${line ? line.trim() : r.trim()}\n`, 'utf8');
    } catch (e) {
      const msg = String(e.stdout || e.message || e).split('\n').slice(0, 4).join(' | ');
      console.log('FAILED', msg);
      appendFileSync(out, `${room} ${state}: FAILED ${msg}\n`, 'utf8');
    }
  }
}

for (const [room, states] of Object.entries(BOSS_STATES)) {
  for (const state of states) {
    process.stdout.write(`[perf] ${room} ${state} … `);
    try {
      const r = run(['--room=' + room, '--state=' + state]);
      const line = r.split('\n').find((l) => l.includes('frames in'));
      console.log(line ? line.trim() : '(no line)');
      appendFileSync(out, `${room} ${state}: ${line ? line.trim() : r.trim()}\n`, 'utf8');
    } catch (e) {
      const msg = String(e.stdout || e.message || e).split('\n').slice(0, 4).join(' | ');
      console.log('FAILED', msg);
      appendFileSync(out, `${room} ${state}: FAILED ${msg}\n`, 'utf8');
    }
  }
}

console.log('\nwrote', out);

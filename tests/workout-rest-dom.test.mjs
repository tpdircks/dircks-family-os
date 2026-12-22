import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json'
};

function chromeBin() {
  if (existsSync('/usr/local/bin/google-chrome')) return '/usr/local/bin/google-chrome';
  return 'google-chrome';
}

test('compact rest timer stays interactive and alerts once at zero', async () => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const path = join(root, decodeURIComponent(url.pathname).replace(/^\//, ''));
    if (!path.startsWith(root) || !existsSync(path)) {
      res.writeHead(404);
      res.end('missing');
      return;
    }
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(readFileSync(path));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const chrome = spawn(chromeBin(), [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--user-data-dir=/tmp/wo-rest-dom-chrome',
    '--window-size=390,844',
    '--virtual-time-budget=8000',
    '--dump-dom',
    `http://127.0.0.1:${port}/tests/workout-rest-fixture.html`
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  let err = '';
  chrome.stdout.on('data', (chunk) => { out += chunk; });
  chrome.stderr.on('data', (chunk) => { err += chunk; });
  const started = Date.now();
  while (!/id="dom-result">(PASS|FAIL)/.test(out) && Date.now() - started < 16000) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  chrome.kill('SIGKILL');
  server.close();
  const result = out.match(/id="dom-result">([^<]+)/);
  assert.equal(result?.[1], 'PASS', result?.[1] || err || out.slice(-800));
  const workoutSrc = readFileSync(join(root, 'workout.js'), 'utf8');
  assert.match(workoutSrc, /function playSetCheckBeep\(/);
  assert.equal(workoutSrc.includes('silent: true'), false);
  assert.match(workoutSrc, /silent: false/);
});

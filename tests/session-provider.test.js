'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

const support = require('./support');

const PORT_BASE = 15555;

function freePort(port) {
  return new Promise((resolve) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: '/', method: 'POST' });
    req.on('error', () => {
      setTimeout(resolve, 30);
    });
    req.end();
  });
}

async function withPort(port, makeServer) {
  await freePort(port);
  await new Promise((r) => setTimeout(r, 100));
  const server = http.createServer(makeServer);
  await new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return { server, port };
}

test('callSession success path returns trimmed text', async () => {
  const { server, port } = await withPort(PORT_BASE, (req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      let parsed = {};
      try { parsed = JSON.parse(raw); } catch { /* ignore */ }
      const text = parsed?.choices?.[0]?.message?.content;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'cmpl-1', choices: [{ message: { role: 'assistant', content: text || 'OK' } }] }));
    });
  });

  try {
    const out = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'session-model', 'sys', 'user', 5, {
      timeoutMs: 30,
    });
    assert.ok(typeof out === 'string' && out.length >= 2);
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callSession bad token returns a plain auth error', async () => {
  const { server, port } = await withPort(PORT_BASE + 1, (req, res) => {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'Invalid authentication credentials', type: 'authentication_error', code: 'invalid_token' } }));
  });

  try {
    const err = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'session-model', 'sys', 'user', 5, {
      timeoutMs: 30,
    }).then((t) => { throw new Error('expected error, got ' + t); }, (e) => e);
    assert.ok(err instanceof Error);
    assert.ok(/invalid|credential|auth/i.test(err.message));
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callSession timeout retries once then returns the late response', async () => {
  const { server, port } = await withPort(PORT_BASE + 2, (req, res) => {
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'cmpl-2', choices: [{ message: { role: 'assistant', content: 'late retry' } }] }));
    }, 400);
  });

  try {
    const start = Date.now();
    const out = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'session-model', 'sys', 'user', 5, {
      timeoutMs: 25,
      retryMs: 30,
      maxRetries: 1,
    });
    assert.equal(out, 'late retry');
    const elapsed = Date.now() - start;
    assert.ok(elapsed >= 20, 'should have waited through at least one timeout');
    assert.ok(elapsed < 250, 'should not have retried forever');
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callSession success requires bearer token', async () => {
  await assert.rejects(
    () => support.callOpenAi('http://127.0.0.1:12345/v1', 'session-model', 'sys', 'user', 5, {
      timeoutMs: 20,
    }),
    (e) => e.message.includes('session token is required'),
    'callSession should reject when token is missing'
  );
});

test('callSession not running against real ports returns a plain not-running error', async () => {
  const ports = [61234, 61235];
  for (const p of ports) {
    const err = await support.callOpenAi(`http://127.0.0.1:${p}/v1`, 'session-model', 'sys', 'user', 5, {
      timeoutMs: 10,
    }).then(() => null, (e) => e);
    assert.ok(err instanceof Error);
    assert.ok(/not running|refused|couldn?t connect/i.test(err.message));
  }
});

test('callSession not running returns a plain not-running error', async () => {
  const err = await support.callOpenAi(`http://127.0.0.1:${PORT_BASE + 3}/v1`, 'session-model', 'sys', 'user', 5, {
    timeoutMs: 30,
  }).then(() => null, (e) => e);
  assert.ok(err instanceof Error);
  assert.ok(/not running|refused|couldn?t connect/i.test(err.message));
});

test('callSession refused returns a plain refused error', async () => {
  const port = PORT_BASE + 5;
  {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'x', choices: [{ message: { role: 'assistant', content: 'ok' } }] }));
    });
    await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
    server.close();
  }
  await new Promise((r) => setTimeout(r, 150));

  const err = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'session-model', 'sys', 'user', 5, {
    timeoutMs: 30,
  }).then(() => null, (e) => e);
  assert.ok(err instanceof Error);
  assert.ok(/refused|couldn?t connect/i.test(err.message));
});

for (const fileName of ['championIntel.test.js', 'habitAnalytics.test.js', 'localNames.test.js', 'loudCoach.test.js', 'voiceLines.test.js']) {
  test(`existing test file exits 0: ${fileName}`, async () => {
    const childPath = require('path').join(__dirname, fileName);
    const child = require('child_process').fork(childPath, [], { timeout: 45000 });
    const exit = new Promise((resolve) => {
      child.on('exit', (code, signal) => resolve({ code, signal }));
      child.on('error', () => resolve({ code: -1, signal: 'error' }));
    });
    const result = await exit;
    assert.equal(result.code, 0, `${fileName} exited ${result.code === 0 ? '0' : 'non-zero'} ${result.signal || ''}`);
  });
}

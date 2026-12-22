'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

const support = require('./support');

const PORT_BASE = 15455;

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

test('callLocal success path returns trimmed text', async () => {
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
    const out = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'qwen3-4b', 'sys', 'user', 5);
    assert.ok(typeof out === 'string' && out.length >= 2);
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callLocal not running returns a plain not-running error', async () => {
  const err = await support.callOpenAi(`http://127.0.0.1:${PORT_BASE + 1}/v1`, 'qwen3-4b', 'sys', 'user', 5)
    .then(() => null, (e) => e);
  assert.ok(err instanceof Error);
  assert.ok(/not running|refused|couldn?t connect/i.test(err.message));
});

test('callLocal model missing returns a model-not-found error', async () => {
  const { server, port } = await withPort(PORT_BASE + 2, (req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      id: 'cmpl-2',
      object: 'error',
      error: { message: 'model "qwen3-4b" not found', type: 'invalid_request_error', code: 'model_not_found' },
    }));
  });

  try {
    const err = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'qwen3-4b', 'sys', 'user', 5)
      .then((t) => { throw new Error('expected error, got ' + t); }, (e) => e);
    assert.ok(err instanceof Error);
    assert.ok(/model.*not found|model_not_found/i.test(err.message));
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callLocal returns text when server answers fast', async () => {
  let callCount = 0;
  const { server, port } = await withPort(PORT_BASE + 3, (req, res) => {
    callCount++;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'cmpl-3', choices: [{ message: { role: 'assistant', content: 'fast ' + String(callCount) } }] }));
  });

  try {
    const out = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'qwen3-4b', 'sys', 'user', 5);
    assert.ok(typeof out === 'string');
    assert.equal(callCount, 1, 'succeeded on first attempt');
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callLocal timeout retries once then returns the late response', async () => {
  const { server, port } = await withPort(PORT_BASE + 4, (req, res) => {
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'cmpl-4', choices: [{ message: { role: 'assistant', content: 'late retry' } }] }));
    }, 400);
  });

  try {
    const start = Date.now();
    const out = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'qwen3-4b', 'sys', 'user', 5, {
      timeoutMs: 40,
      retryMs: 30,
      maxRetries: 1,
    });
    assert.equal(out, 'late retry');
    const elapsed = Date.now() - start;
    assert.ok(elapsed >= 30, 'should have waited through at least one timeout');
    assert.ok(elapsed < 300, 'should not have retried forever');
  } finally {
    server.close();
    await freePort(port);
  }
});

test('callLocal connection refused returns a refused error', async () => {
  const port = PORT_BASE + 6;
  {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'x', choices: [{ message: { role: 'assistant', content: 'ok' } }] }));
    });
    await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
    server.close();
  }
  await new Promise((r) => setTimeout(r, 150));

  const err = await support.callOpenAi(`http://127.0.0.1:${port}/v1`, 'qwen3-4b', 'sys', 'user', 5)
    .then(() => null, (e) => e);
  assert.ok(err instanceof Error);
  assert.ok(/refused|couldn?t connect/i.test(err.message));
});

for (const fileName of ['championIntel.test.js', 'habitAnalytics.test.js', 'localNames.test.js', 'loudCoach.test.js', 'voiceLines.test.js', '../mcp/tests/mcp-tools.test.js']) {
  test(`existing test file exits 0: ${fileName}`, async () => {
    const childPath = fileName.startsWith('../') ? require('path').resolve(__dirname, fileName) : require('path').join(__dirname, fileName);
    const child = require('child_process').fork(childPath, [], { timeout: 45000 });
    const exit = new Promise((resolve) => {
      child.on('exit', (code, signal) => resolve({ code, signal }));
      child.on('error', () => resolve({ code: -1, signal: 'error' }));
    });
    const result = await exit;
    assert.equal(result.code, 0, `${fileName} exited ${result.code === 0 ? '0' : 'non-zero'} ${result.signal || ''}`);
  });
}

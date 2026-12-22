'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const net = require('net');
const { start, TOOLS } = require('../index');
const mock = require('./mock-data');

TOOLS.get_live_state.handler = (params, cb) => cb(null, {
  me: { champion: mock.MOCK_LIVE_STATE.me.champion, position: mock.MOCK_LIVE_STATE.me.position,
    kills: mock.MOCK_LIVE_STATE.me.kills, deaths: mock.MOCK_LIVE_STATE.me.deaths,
    assists: mock.MOCK_LIVE_STATE.me.assists, cs: mock.MOCK_LIVE_STATE.me.cs, gold: mock.MOCK_LIVE_STATE.me.gold },
  gameTime: mock.MOCK_LIVE_STATE.gameTime,
  enemyTeam: mock.MOCK_LIVE_STATE.enemyTeam.map(e => ({ champion: e.champion, isDead: e.isDead, respawnTimer: e.respawnTimer })),
  drakes: mock.MOCK_LIVE_STATE.drakes,
  baron: mock.MOCK_LIVE_STATE.baron
});

TOOLS.get_timers.handler = (params, cb) => cb(null, {
  drake: { remaining: mock.MOCK_TIMERS.drake.remaining }, baron: { remaining: mock.MOCK_TIMERS.baron.remaining },
  respawns: mock.MOCK_TIMERS.respawns.map(r => ({ champion: r.champion, side: r.side, remaining: r.remaining }))
});

TOOLS.get_jungler.handler = (params, cb) => cb(null, {
  name: mock.MOCK_JUNGLER.name, lastSeenSide: mock.MOCK_JUNGLER.lastSeenSide, kda: mock.MOCK_JUNGLER.kda
});

TOOLS.get_post_game.handler = (params, cb) => cb(null, {
  matchId: mock.MOCK_POST_GAME.matchId, result: mock.MOCK_POST_GAME.result, cs: mock.MOCK_POST_GAME.cs
});

TOOLS.get_bif.handler = (params, cb) => cb(null, {
  me: { champion: mock.MOCK_BIF.me.champion, runes: mock.MOCK_BIF.me.runes },
  enemy: { champion: mock.MOCK_BIF.enemy.champion, abilities: mock.MOCK_BIF.enemy.abilities }
});

TOOLS.say.handler = (params, cb) => {
  if (!params || typeof params.text !== 'string') return cb(new Error('text is required'));
  if (params.text.length > 300) params.text = params.text.slice(0, 300);
  cb(null, { text: params.text, spoken: true });
};

function postJson(port, body) {
  return new Promise((resolve, reject) => {
    const raw = JSON.stringify(body);
    const req = http.request({ hostname: '127.0.0.1', port, path: '/', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(raw) } },
      res => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data || 'null') }));
      });
    req.on('error', reject);
    req.write(raw);
    req.end();
  });
}

function portUsed(port) {
  return new Promise(resolve => {
    const sock = net.connect({ host: '127.0.0.1', port });
    sock.on('connect', () => { sock.destroy(); resolve(true); });
    sock.on('error', () => resolve(false));
  });
}

function freePort(port) {
  return new Promise(resolve => {
    if (!portUsed(port)) return resolve();
    http.request({ hostname: '127.0.0.1', port, path: '/', method: 'POST' }).on('error', () => {
      setTimeout(resolve, 25);
    }).end();
  });
}

async function withPort(port) {
  await freePort(port);
  await new Promise(r => setTimeout(r, 300));
  return start({ port }).then(server => ({ server, port })).catch(e => {
    throw new Error('port ' + port + ' still bound: ' + e.message);
  });
}

test('tools/list returns all six tools', async () => {
  const { server, port } = await withPort(9988);
  try {
    const list = await postJson(port, { jsonrpc: '2.0', method: 'tools/list', id: 1 });
    assert.equal(list.status, 200);
    const names = list.body.result.tools.map(t => t.name).sort();
    const expected = ['get_bif','get_jungler','get_live_state','get_post_game','get_timers','say'].sort();
    assert.deepEqual(names, expected);
  } finally { server.close(); }
  await freePort(9988);
});

test('get_live_state returns compact json and no keys', async () => {
  const { server, port } = await withPort(9989);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'get_live_state' }, id: 2 });
    assert.equal(r.status, 200);
    const live = r.body.result;
    assert.equal(live.me.champion, 'Yasuo');
    assert.equal(live.gameTime, 600);
    assert.equal(live.drakes.ally, 1);
    assert.equal(live.drakes.enemy, 0);
    assert.ok(!Object.keys(live).includes('apiKey'));
    assert.ok(!Object.keys(live).includes('secret'));
  } finally { server.close(); }
  await freePort(9989);
});

test('get_timers returns objectives and respawns with remaining seconds', async () => {
  const { server, port } = await withPort(9990);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'get_timers' }, id: 3 });
    assert.equal(r.status, 200);
    assert.equal(r.body.result.drake.remaining, 300);
    assert.equal(r.body.result.baron.remaining, 600);
    assert.equal(r.body.result.respawns[0].remaining, 0);
  } finally { server.close(); }
  await freePort(9990);
});

test('get_jungler returns last seen and KDA', async () => {
  const { server, port } = await withPort(9991);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'get_jungler' }, id: 4 });
    assert.equal(r.status, 200);
    assert.equal(r.body.result.name, 'Rex');
    assert.equal(r.body.result.lastSeenSide, 'top');
    assert.equal(r.body.result.kda, '6/1/8');
  } finally { server.close(); }
  await freePort(9991);
});

test('get_post_game returns last match summary', async () => {
  const { server, port } = await withPort(9992);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'get_post_game' }, id: 5 });
    assert.equal(r.status, 200);
    assert.equal(r.body.result.matchId, 'm1');
    assert.equal(r.body.result.result, 'Win');
    assert.equal(r.body.result.cs, 200);
  } finally { server.close(); }
  await freePort(9992);
});

test('get_bif returns pre-game runes and ability order', async () => {
  const { server, port } = await withPort(9993);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'get_bif' }, id: 6 });
    assert.equal(r.status, 200);
    assert.equal(r.body.result.me.champion, 'Yasuo');
    assert.equal(r.body.result.me.runes, 'Press the Attack');
    assert.equal(r.body.result.enemy.champion, 'Zed');
    assert.deepEqual(r.body.result.enemy.abilities, ['Q','E','R']);
  } finally { server.close(); }
  await freePort(9993);
});

test('say returns text and spoken flag and caps length', async () => {
  const { server, port } = await withPort(9994);
  try {
    const short = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'say', text: 'Push mid' }, id: 7 });
    assert.equal(short.status, 200);
    assert.equal(short.body.result.text, 'Push mid');
    assert.equal(short.body.result.spoken, true);
    const long = 'a'.repeat(400);
    const truncated = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'say', text: long }, id: 8 });
    assert.equal(truncated.status, 200);
    assert.equal(truncated.body.result.text.length, 300);
  } finally { server.close(); }
  await freePort(9994);
});

test('say rejects empty text', async () => {
  const { server, port } = await withPort(9995);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'say', text: '' }, id: 9 });
    assert.equal(r.status, 200);
    assert.ok(r.body.error);
    assert.equal(r.body.error.message, 'text is required');
  } finally { server.close(); }
  await freePort(9995);
});

test('say rejects non-string text', async () => {
  const { server, port } = await withPort(9996);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'say', text: 123 }, id: 10 });
    assert.equal(r.status, 200);
    assert.ok(r.body.error);
  } finally { server.close(); }
  await freePort(9996);
});

test('unknown tool returns method not found', async () => {
  const { server, port } = await withPort(9997);
  try {
    const r = await postJson(port, { jsonrpc: '2.0', method: 'tools/call', params: { name: 'not_a_tool' }, id: 11 });
    assert.equal(r.status, 200);
    assert.ok(r.body.error);
    assert.equal(r.body.error.code, -32601);
  } finally { server.close(); }
  await freePort(9997);
});

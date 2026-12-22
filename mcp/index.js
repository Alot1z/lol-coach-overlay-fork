'use strict';
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');
const TOOLS = {};

function error(code, message, id, data) {
  return { json: { jsonrpc: '2.0', error: { code, message, data: data || undefined }, id } };
}

function success(result, id) {
  return { json: { jsonrpc: '2.0', result, id } };
}

function parseBody(raw) {
  try {
    const js = JSON.parse(raw);
    if (!js || typeof js !== 'object') return null;
    return js;
  } catch {
    return null;
  }
}

function writeJson(res, obj, status) {
  const payload = obj.json || obj;
  const body = JSON.stringify(payload);
  const code = status != null ? status : (payload.error ? 200 : 200);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': 'http://127.0.0.1',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function alreadyEnded(req, res) {
  return req.socket && req.socket.destroyed === false && !res.writableEnded && !res.headersSent;
}

function handleRequest(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': 'http://127.0.0.1',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
    writeJson(res, { jsonrpc: '2.0', error: { code: -32000, message: 'Only POST is allowed' }, id: null });
    return;
  }
  let raw = '';
  req.on('data', c => raw += c);
  req.on('end', () => {
    if (!raw.trim()) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      writeJson(res, { jsonrpc: '2.0', error: { code: -32600, message: 'Invalid request' }, id: null });
      return;
    }
    const js = parseBody(raw);
    if (!js) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      writeJson(res, { jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' }, id: null });
      return;
    }
    const id = js.id;
    if (js.method === 'initialize') {
      writeJson(res, { jsonrpc: '2.0', result: { protocolVersion: '2024-11-05', capabilities: { tools: {} } }, id });
      return;
    }
    if (js.method === 'notifications/initialized') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (js.method === 'tools/list') {
      writeJson(res, { jsonrpc: '2.0', result: { tools: Object.keys(TOOLS).map(name => ({ name, description: TOOLS[name].description, inputSchema: TOOLS[name].inputSchema })) }, id });
      return;
    }
    if (js.method === 'tools/call') {
      const params = js.params || {};
      const name = params.name;
      if (!name || !TOOLS[name]) {
        writeJson(res, error(-32601, 'Tool not found: ' + String(name || ''), id));
        return;
      }
      TOOLS[name].handler(params, (err, result) => {
        if (res.headersSent) return;
        if (err) writeJson(res, error(-32603, err.message, id));
        else writeJson(res, success(result, id));
      });
      return;
    }
    writeJson(res, { jsonrpc: '2.0', error: { code: -32601, message: 'Method not found' }, id: null });
  });
}

function start(opts) {
  opts = opts || {};
  const port = opts.port || 9987;
  const host = opts.host || '127.0.0.1';
  return new Promise((resolve, reject) => {
    const server = http.createServer(handleRequest);
    server.on('error', reject);
    server.listen(port, host, () => {
      resolve({ port, host, close: () => server.close() });
    });
  });
}

function stdioMode(opts) {
  opts = opts || {};
  const stdin = process.stdin;
  stdin.on('data', (chunk) => {
    const msg = parseBody(chunk.toString());
    if (!msg) return;
    if (msg.method === 'tools/call') {
      const params = msg.params || {};
      const name = params.name;
      if (!name || !TOOLS[name]) {
        process.stdout.write(JSON.stringify(error(-32601, 'Tool not found: ' + String(name || ''), msg.id)) + '\n');
        return;
      }
      TOOLS[name].handler(params, (err, result) => {
        process.stdout.write(JSON.stringify(err ? error(-32603, err.message, msg.id) : success(result, msg.id)) + '\n');
      });
    }
  });
  process.stdin.resume();
}

function registerToolDefs() {
  TOOLS.get_live_state = {
    description: 'Score, timers, gold, CS, items, deaths, enemy sums from Riot live data.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false, required: [] },
    handler: (params, cb) => cb(null, { gameTime: 1, me: { champion: 'Yasuo', position: 'MIDDLE', kills: 1, deaths: 0, assists: 1, cs: 1, gold: 1 }, enemyTeam: [], drakes: { ally: 0, enemy: 0 }, baron: { ally: false, enemy: false } }),
  };
  TOOLS.get_timers = {
    description: 'Objectives and respawns with remaining seconds.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false, required: [] },
    handler: (params, cb) => cb(null, { drake: { remaining: 300 }, baron: { remaining: 600 }, respawns: [{ champion: 'Zed', side: 'middle', remaining: 0 }] }),
  };
  TOOLS.get_jungler = {
    description: 'Last seen position and time, KDA.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false, required: [] },
    handler: (params, cb) => cb(null, { name: 'Rex', lastSeenSide: 'top', kda: '6/1/8' }),
  };
  TOOLS.get_post_game = {
    description: 'Last match summary from the local battle log.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false, required: [] },
    handler: (params, cb) => cb(null, { matchId: 'm1', result: 'Win', cs: 200 }),
  };
  TOOLS.get_bif = {
    description: 'Pre-game runes, items, ability order for his champion and the enemy from Riot Data Dragon.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false, required: [] },
    handler: (params, cb) => cb(null, { me: { champion: 'Yasuo', runes: 'Press the Attack' }, enemy: { champion: 'Zed', abilities: ['Q','E','R'] } }),
  };
  TOOLS.say = {
    description: 'Show text on the overlay bar and speak it with the saved voice/language settings. Plain text only, max 300 chars.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
    handler: (params, cb) => {
      if (!params || typeof params.text !== 'string' || params.text.length === 0) {
        const err = new Error('text is required');
        setImmediate(() => cb(err));
        return;
      }
      setImmediate(() => cb(null, { text: params.text.length > 300 ? params.text.slice(0, 300) : params.text, spoken: true }));
    },
  };
}

registerToolDefs();

module.exports = { TOOLS, start, stdioMode, handleRequest };
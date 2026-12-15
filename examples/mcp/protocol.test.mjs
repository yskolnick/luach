import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { request } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';

async function sparePort() {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise((resolve, reject) => socket.close(err => err ? reject(err) : resolve()));
  return port;
}
async function post(url, message, version, headers = {}) {
  return fetch(url, { method: 'POST', headers: {
    'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
    ...(version ? { 'MCP-Protocol-Version': version } : {}), ...headers
  }, body: JSON.stringify(message), signal: AbortSignal.timeout(20_000) });
}
async function rpc(url, method, params, id, version) {
  const res = await post(url, { jsonrpc: '2.0', id, method, params }, version);
  const body = await res.text();
  assert.ok(res.ok, `HTTP ${res.status}: ${body.slice(0, 500)}`);
  const message = res.headers.get('content-type')?.includes('text/event-stream')
    ? body.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => JSON.parse(l.slice(5))).find(m => m.id === id)
    : JSON.parse(body);
  assert.equal(message?.id, id);
  return message;
}

test('real localhost HTTP MCP: legacy and modern protocol, tools, invalid inputs and DNS-rebinding guard', { timeout: 90_000 }, async t => {
  const port = await sparePort();
  const url = `http://127.0.0.1:${port}/mcp`;
  const child = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '';
  child.stderr.setEncoding('utf8').on('data', chunk => { log += chunk; });
  t.after(async () => { if (child.exitCode === null && child.signalCode === null) { const exited = once(child, 'exit'); child.kill(); await exited; } });
  for (let i = 0; i < 100 && !log.includes('Luach MCP listening'); i++) {
    if (child.exitCode !== null) assert.fail(log);
    await sleep(100);
  }
  assert.match(log, /Luach MCP listening/);
  const init = await rpc(url, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'luach-smoke', version: '0.1.0' } }, 1);
  assert.ok(init.result, JSON.stringify(init.error));
  const version = init.result.protocolVersion;
  assert.equal(version, '2025-11-25');
  const notify = await post(url, { jsonrpc: '2.0', method: 'notifications/initialized' }, version);
  assert.equal(notify.status, 202);
  const tools = await rpc(url, 'tools/list', {}, 2, version);
  assert.deepEqual(tools.result.tools.map(t => t.name).sort(), ['luach_day','luach_find_places','luach_now']);
  assert.ok(tools.result.tools.every(t => t.annotations.readOnlyHint === true));
  const call = (name, args, id) => rpc(url, 'tools/call', { name, arguments: args }, id, version);
  const places = await call('luach_find_places', { query: 'Jerusalem' }, 3);
  assert.ok(places.result.structuredContent.candidates.some(p => p.id === 'jerusalem'));
  const day = await call('luach_day', { placeId: 'jerusalem', date: '2026-10-23' }, 4);
  assert.match(day.result.structuredContent.warning, /beta/);
  assert.ok(day.result.structuredContent.document.sources);
  const now = await call('luach_now', { placeId: 'jerusalem', at: '2026-10-23T15:00:00Z' }, 5);
  assert.equal(now.result.structuredContent.document.melacha.inProgress, true);
  const bad = await call('luach_day', { placeId: 'invalid', date: '2026-10-23' }, 6);
  assert.equal(bad.result.isError, true);
  const invalidDate = await call('luach_day', { placeId: 'jerusalem', date: '2026-02-30' }, 7);
  assert.equal(invalidDate.result.isError, true);
  const origin = await post(url, { jsonrpc: '2.0', id: 8, method: 'tools/list', params: {} }, version, { Origin: 'https://untrusted.example' });
  assert.equal(origin.status, 403);
  const hostStatus = await new Promise((resolve, reject) => {
    const req = request(url, { method: 'GET', headers: { Host: 'untrusted.example' } }, res => { res.resume(); resolve(res.statusCode); });
    req.on('error', reject); req.end();
  });
  assert.equal(hostStatus, 403);


  // Probe the 2026-07-28 protocol without a new legacy initialize handshake.
  const modern = '2026-07-28';
  const meta = {
    'io.modelcontextprotocol/protocolVersion': modern,
    'io.modelcontextprotocol/clientInfo': { name: 'luach-smoke', version: '0.1.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  async function modernPost(method, params, id, overrides = {}) {
    return post(url, { jsonrpc: '2.0', id, method, params: { ...params, _meta: meta } }, modern, {
      'Mcp-Method': method,
      ...(params.name ? { 'Mcp-Name': params.name } : {}),
      ...overrides,
    });
  }
  async function modernReply(res, id) {
    const body = await res.text();
    const msg = res.headers.get('content-type')?.includes('text/event-stream')
      ? body.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => JSON.parse(l.slice(5))).find(m => m.id === id)
      : JSON.parse(body);
    assert.equal(msg?.id, id);
    return msg;
  }
  const discovery = await modernPost('server/discover', {}, 10);
  assert.equal(discovery.status, 200);
  assert.ok((await modernReply(discovery, 10)).result);
  const list = await modernPost('tools/list', {}, 11);
  assert.equal(list.status, 200);
  const modernList = await modernReply(list, 11);
  assert.deepEqual(modernList.result.tools.map(t => t.name).sort(), ['luach_day','luach_find_places','luach_now']);
  assert.equal(modernList.result.cacheScope, 'private');
  assert.equal(modernList.result.ttlMs, 0);
  const modernCall = await modernPost('tools/call', { name: 'luach_day', arguments: { placeId: 'jerusalem', date: '2026-10-23' } }, 12);
  assert.equal(modernCall.status, 200);
  const modernResult = await modernReply(modernCall, 12);
  assert.deepEqual(modernResult.result.structuredContent, day.result.structuredContent);
  const mismatched = await modernPost('tools/call', { name: 'luach_day', arguments: { placeId: 'jerusalem', date: '2026-10-23' } }, 13, { 'Mcp-Name': 'luach_now' });
  assert.equal(mismatched.status, 400);
  assert.equal((await modernReply(mismatched, 13)).error.code, -32020);
});

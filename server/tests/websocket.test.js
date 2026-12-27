import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { WebSocket } from 'ws';
import { Simulator } from '../simulator/simulator.js';
import { createHub } from '../websocket/hub.js';
import { memoryStore } from './helpers.js';

const store = memoryStore();
let server, hub, sim, url;

before(async () => {
  server = createServer();
  hub = createHub(server, { store });
  sim = new Simulator({ store, publish: (b) => hub.publishBall(b) });
  server.listen(0);
  await once(server, 'listening');
  url = `ws://localhost:${server.address().port}/ws`;
});

after(async () => {
  await hub.close();
  server.close();
});

const generate = async (n) => { for (let i = 0; i < n; i++) await sim.tick(); };

function connect(since) {
  const ws = new WebSocket(`${url}?matchId=demo&since=${since}`);
  const seqs = [];
  ws.on('message', (data) => {
    const msg = JSON.parse(data);
    assert.equal(msg.type, 'ball');
    assert.equal(msg.seq, msg.ball.seq);
    seqs.push(msg.seq);
  });
  return { ws, seqs };
}

const until = async (check) => {
  for (let i = 0; i < 400; i++) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  assert.fail('timed out');
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('every client gets live balls, and a reconnect replays what was missed', async () => {
  await generate(20);
  const a = connect(20);
  const b = connect(20);
  await until(() => hub.size('demo') === 2);
  await generate(1);
  await until(() => a.seqs.length === 1 && b.seqs.length === 1);

  a.ws.close();
  await until(() => hub.size('demo') === 1);
  await generate(4);
  const again = connect(21);
  await until(() => again.seqs.length === 4);
  await generate(1);
  await until(() => again.seqs.length === 5);
  assert.deepEqual(again.seqs, range(22, 26));
  assert.deepEqual(b.seqs, range(21, 26));
  again.ws.close();
  b.ws.close();
  await until(() => hub.size('demo') === 0);
});

test('balls created while a replay query is running are neither lost nor duplicated', async () => {
  await generate(450); // more than two replay batches
  const realSince = store.since;
  let calls = 0;
  store.since = async (...args) => {
    const rows = await realSince(...args);
    calls += 1;
    await generate(3); // published mid-replay, after this query already read its rows
    return rows;
  };
  const c = connect(0);
  await until(() => c.seqs.at(-1) === store.balls.length && calls >= 3);
  store.since = realSince;
  await generate(2);
  await until(() => c.seqs.at(-1) === store.balls.length);
  assert.deepEqual(c.seqs, range(1, store.balls.length));
  c.ws.close();
});

test('invalid connections are closed', async () => {
  for (const [query, code] of [['matchId=nope', 4004], ['matchId=demo&since=-1', 4000]]) {
    const [actual] = await once(new WebSocket(`${url}?${query}`), 'close');
    assert.equal(actual, code);
  }
});

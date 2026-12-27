// Runs without a database: repositories are in memory and the user lookup is stubbed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../app.js';
import User from '../models/User.js';
import { predictionService } from '../services/predictionService.js';
import { nextBall, pointsFor } from '../utils/scoring.js';
import { memoryStore } from './helpers.js';

const jwtSecret = 'x'.repeat(40);
User.findById = async (id) => ({ id, name: `Fan ${id}`, role: 'fan' });
const bearer = (id) => ({ Authorization: `Bearer ${jwt.sign({ sub: id }, jwtSecret)}` });
const match = { matchId: 'demo', team1: 'India', team2: 'Australia' };

function setup() {
  const store = memoryStore();
  const rows = [];
  const repo = {
    insert: async (doc) => {
      const same = (r) => r.userId === doc.userId && r.innings === doc.innings && r.over === doc.over;
      if (rows.some(same)) throw Object.assign(new Error('dup'), { code: 11000 });
      const row = { _id: rows.length + 1, points: null, ...doc };
      rows.push(row);
      return row;
    },
    remove: async (id) => rows.splice(rows.findIndex((r) => r._id === id), 1),
    pendingOvers: async () => rows.filter((r) => r.points === null).map(({ innings, over }) => ({ innings, over })),
    award: async (m, t, bucket, points) =>
      rows.filter((r) => r.innings === t.innings && r.over === t.over && r.bucket === bucket && r.points === null)
        .forEach((r) => (r.points = points)),
  };
  const bowl = (n, batRuns = 1) => {
    for (let i = 0; i < n; i++) store.balls.push(nextBall(match, store.balls.at(-1), { batRuns }));
  };
  const chats = [];
  const sent = [];
  const chatRepo = {
    insert: async (doc) => {
      const row = { _id: chats.length + 1, createdAt: new Date(), ...doc };
      chats.push(row);
      return row;
    },
    recent: async () => chats,
  };
  const predictions = predictionService({ store, repo });
  const app = createApp({ jwtSecret }, { store, predictions, chatRepo, broadcast: (m, msg) => sent.push(msg) });
  return { store, repo, rows, bowl, predictions, app, chats, sent };
}

test('points: exact 10, adjacent 3, otherwise 0', () => {
  assert.deepEqual([pointsFor('0-5', 5), pointsFor('6-10', 5), pointsFor('11+', 5)], [10, 3, 0]);
  assert.deepEqual([pointsFor('6-10', 6), pointsFor('6-10', 10), pointsFor('11+', 11)], [10, 10, 10]);
});

test('duplicate and late predictions are rejected', async () => {
  const { app, bowl, rows } = setup();
  bowl(2);
  const post = (over) =>
    request(app).post('/api/matches/demo/predictions').set(bearer('a')).send({ innings: 1, over, bucket: '6-10' });
  await post(1).expect(201);
  await post(1).expect(409);
  await post(0).expect(409); // already in progress
  await post(5).expect(400); // not the next over
  bowl(5);
  await post(1).expect(409);
  assert.equal(rows.length, 1);
});

test('a prediction is undone if the over starts while it is being saved', async () => {
  const { repo, rows, bowl, predictions } = setup();
  bowl(6);
  const insert = repo.insert;
  repo.insert = async (doc) => {
    const saved = await insert(doc);
    bowl(1); // the first ball of the over lands here
    return saved;
  };
  await assert.rejects(predictions.submit('demo', 'a', { innings: 1, over: 1, bucket: '0-5' }), { status: 409 });
  assert.equal(rows.length, 0);
});

test('an over is scored once, only after it completes', async () => {
  const { rows, bowl, predictions } = setup();
  bowl(1);
  for (const [user, bucket] of [['a', '6-10'], ['b', '0-5'], ['c', '11+']]) {
    await predictions.submit('demo', user, { innings: 1, over: 1, bucket });
  }
  bowl(10); // over 1 has five legal balls
  assert.equal(await predictions.settle('demo'), 0);
  bowl(1); // six singles = 6 runs
  await Promise.all([predictions.settle('demo'), predictions.settle('demo')]);
  assert.deepEqual(rows.map((r) => r.points), [10, 3, 3]);
  assert.equal(await predictions.settle('demo'), 0);
});

test('chat: auth, moderation and a 5-per-10-seconds limit per user', async () => {
  const { app, chats, sent } = setup();
  const say = (user, text) => request(app).post('/api/matches/demo/chat').set(bearer(user)).send({ text });
  await request(app).post('/api/matches/demo/chat').send({ text: 'hi' }).expect(401);
  await say('mod', 'you IDIOT').expect(422);
  assert.equal(chats.length + sent.length, 0);
  for (let i = 0; i < 5; i++) await say('a', 'India needs another six!').expect(201);
  await say('a', 'one more').expect(429);
  await say('b', 'my turn').expect(201);
  assert.equal(chats.length, 6);
  assert.equal(sent[0].type, 'chat');
});

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import Ball from '../models/Ball.js';
import User from '../models/User.js';
import { seedAdmin } from '../services/authService.js';
import { ballStore } from '../services/ballStore.js';
import { ensureDemoMatch } from '../services/matchService.js';
import { Simulator } from '../simulator/simulator.js';

let mongo, app, simulator;

before(async () => {
  if (!process.env.TEST_MONGODB_URI) mongo = await MongoMemoryServer.create();
  await connectDB(process.env.TEST_MONGODB_URI || mongo.getUri());
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Ball.init()]);
  await ensureDemoMatch();
  await ensureDemoMatch();
  simulator = new Simulator({ store: ballStore, publish: () => {}, intervalMs: 60000 });
  app = createApp({ jwtSecret: 'x'.repeat(40), clientUrl: 'http://localhost:5173' }, { simulator });
});

after(async () => {
  simulator?.stop();
  await mongoose.disconnect();
  await mongo?.stop();
});

test('lists one demo match and returns persisted balls in order', async () => {
  for (let i = 0; i < 3; i++) await simulator.tick();
  const { body } = await request(app).get('/api/matches').expect(200);
  assert.equal(body.matches.length, 1);
  assert.equal(body.matches[0].score.lastSeq, 3);
  const res = await request(app).get('/api/matches/demo/balls?since=1').expect(200);
  assert.deepEqual(res.body.balls.map((b) => b.seq), [2, 3]);
  await request(app).get('/api/matches/demo/balls?since=abc').expect(400);
  await request(app).get('/api/matches/nope/balls').expect(404);
});

test('only an admin can control the simulator', async () => {
  const token = async (path, body) => (await request(app).post(`/api/auth/${path}`).send(body)).body.token;
  const fan = await token('signup', { name: 'Fan', email: 'f@example.com', password: 'password123' });
  await seedAdmin({ adminEmail: 'admin@example.com', adminPassword: 'a-long-admin-password' });
  const admin = await token('login', { email: 'admin@example.com', password: 'a-long-admin-password' });
  const post = (t) => request(app).post('/api/matches/demo/simulate').set('Authorization', `Bearer ${t}`);

  await request(app).post('/api/matches/demo/simulate').expect(401);
  await post(fan).expect(403);
  assert.equal((await post(admin).expect(200)).body.changed, true);
  assert.equal((await post(admin).expect(200)).body.changed, false);
});

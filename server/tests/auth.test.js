import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import User from '../models/User.js';
import { seedAdmin } from '../services/authService.js';

const jwtSecret = 'test-secret-that-is-at-least-32-characters';
const fan = { name: 'Harshita', email: 'fan@example.com', password: 'password123' };
let mongo, app;

before(async () => {
  // TEST_MONGODB_URI lets you point tests at a throwaway database instead.
  if (!process.env.TEST_MONGODB_URI) mongo = await MongoMemoryServer.create();
  await connectDB(process.env.TEST_MONGODB_URI || mongo.getUri());
  await mongoose.connection.dropDatabase();
  await User.init();
  app = createApp({ jwtSecret, clientUrl: 'http://localhost:5173' });
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test('health works without authentication', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('signup ignores a requested admin role and hashes the password', async () => {
  const res = await request(app).post('/api/auth/signup').send({ ...fan, role: 'admin' }).expect(201);
  assert.equal(res.body.user.role, 'fan');
  assert.equal(res.body.user.passwordHash, undefined);
  const stored = await User.findOne({ email: fan.email }).select('+passwordHash');
  assert.notEqual(stored.passwordHash, fan.password);
});

test('duplicate email is rejected', async () => {
  await request(app).post('/api/auth/signup').send({ ...fan, email: 'FAN@example.com' }).expect(409);
});

test('login succeeds, and bad or injected credentials fail', async () => {
  const res = await request(app).post('/api/auth/login').send(fan).expect(200);
  assert.ok(res.body.token);
  await request(app).post('/api/auth/login').send({ ...fan, password: 'wrong-password' }).expect(401);
  await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: 'x' }).expect(400);
});

test('missing, forged and expired tokens are rejected', async () => {
  await request(app).get('/api/auth/me').expect(401);
  for (const token of [
    'garbage',
    jwt.sign({ sub: 'x' }, 'a-different-secret'),
    jwt.sign({ sub: 'x', exp: 1 }, jwtSecret),
  ]) {
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
  }
});

test('admin guard returns 403 to fans and allows the seeded admin', async () => {
  const creds = { adminEmail: 'admin@example.com', adminPassword: 'a-long-admin-password' };
  assert.equal(await seedAdmin(creds), true);
  assert.equal(await seedAdmin(creds), false);

  const run = async (login) => {
    const { body } = await request(app).post('/api/auth/login').send(login).expect(200);
    const req = { headers: { authorization: `Bearer ${body.token}` } };
    await requireAuth(jwtSecret)(req, {}, () => {});
    requireRole('admin')(req, {}, () => {});
  };
  await assert.rejects(run(fan), { status: 403 });
  await run({ email: creds.adminEmail, password: creds.adminPassword });
});

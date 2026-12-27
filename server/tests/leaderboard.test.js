import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Prediction from '../models/Prediction.js';
import User from '../models/User.js';
import { ballStore } from '../services/ballStore.js';
import { predictionRepo } from '../services/predictionRepo.js';
import { predictionService } from '../services/predictionService.js';

let mongo;

before(async () => {
  if (!process.env.TEST_MONGODB_URI) mongo = await MongoMemoryServer.create();
  await connectDB(process.env.TEST_MONGODB_URI || mongo.getUri());
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Prediction.init()]);
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test('the unique index stops simultaneous duplicates and the leaderboard ranks by points', async () => {
  const [a, b] = await User.create(
    ['Asha', 'Bela'].map((name) => ({ name, email: `${name}@example.com`, passwordHash: 'x' }))
  );
  const service = predictionService({ store: ballStore, repo: predictionRepo });
  const submit = (user, bucket) => service.submit('demo', user.id, { innings: 1, over: 0, bucket });

  const results = await Promise.allSettled([submit(a, '0-5'), submit(a, '0-5'), submit(a, '0-5')]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  await submit(b, '6-10');
  await predictionRepo.award('demo', { innings: 1, over: 0 }, '6-10', 10);
  await predictionRepo.award('demo', { innings: 1, over: 0 }, '0-5', 3);

  const board = await service.leaderboard('demo');
  assert.deepEqual(
    board.map((r) => [r.rank, r.name, r.totalPoints, r.correctPredictions, r.predictions]),
    [[1, 'Bela', 10, 1, 1], [2, 'Asha', 3, 0, 1]]
  );
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Simulator } from '../simulator/simulator.js';
import { nextBall, scoreboard } from '../utils/scoring.js';
import { memoryStore } from './helpers.js';

const match = { matchId: 'demo', team1: 'India', team2: 'Australia' };
const play = (outcomes) => outcomes.reduce((list, o) => [...list, nextBall(match, list.at(-1), o)], []);
const dot = { batRuns: 0 };

test('wides and no-balls add runs but not legal balls', () => {
  const balls = play([{ batRuns: 0, extraType: 'wide' }, { batRuns: 4, extraType: 'noball' }, dot]);
  assert.deepEqual(balls.map((b) => [b.over, b.ball, b.score.legalBalls]), [[0, 1, 0], [0, 1, 0], [0, 1, 1]]);
  assert.equal(balls.at(-1).score.runs, 6);
});

test('an over is six legal balls', () => {
  const balls = play([...Array(6).fill(dot), dot]);
  assert.deepEqual([balls[5].over, balls[5].ball, balls[6].over, balls[6].ball], [0, 6, 1, 1]);
  assert.equal(scoreboard(balls[5]).overs, '1.0');
  assert.notEqual(balls[6].batter, balls[5].batter); // strike changes at the end of an over
});

test('a new innings starts after 10 wickets or 20 overs', () => {
  const allOut = play(Array(11).fill({ batRuns: 0, isWicket: true }));
  assert.deepEqual([allOut[9].innings, allOut[10].innings, allOut[10].battingTeam], [1, 2, 'Australia']);
  assert.equal(allOut[10].score.wickets, 1);
  const full = play(Array(121).fill(dot));
  assert.deepEqual([full[119].innings, full[120].innings, full[120].over, full[120].seq], [1, 2, 0, 121]);
});

test('simulator sequences rise, survive a restart and never double-loop', async () => {
  const store = memoryStore();
  const published = [];
  const make = () => new Simulator({ store, publish: (b) => published.push(b.seq), intervalMs: 5 });

  const first = make();
  await Promise.all([first.tick(), first.tick(), first.tick()]);
  assert.equal(store.balls.length, 1);
  await make().tick();

  const sim = make();
  assert.equal(sim.start(), true);
  assert.equal(sim.start(), false);
  await new Promise((r) => setTimeout(r, 60));
  sim.stop();
  await sim.inFlight;
  assert.ok(published.length > 3);
  assert.deepEqual(published, published.map((_, i) => i + 1));
});

test('nothing is published when saving fails', async () => {
  const store = memoryStore();
  store.insert = async () => { throw new Error('db down'); };
  const sim = new Simulator({ store, publish: () => assert.fail('published an unsaved ball') });
  await assert.rejects(sim.tick(), /db down/);
});

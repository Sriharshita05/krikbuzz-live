import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { loadEnv } from './config/env.js';
import './models/Ball.js';
import './models/ChatMessage.js';
import './models/Prediction.js';
import { seedAdmin } from './services/authService.js';
import { commentaryService } from './services/commentaryService.js';
import { createGemini } from './services/gemini.js';
import { ballStore } from './services/ballStore.js';
import { ensureDemoMatch } from './services/matchService.js';
import { predictionRepo } from './services/predictionRepo.js';
import { predictionService } from './services/predictionService.js';
import { Simulator } from './simulator/simulator.js';
import { isOverComplete } from './utils/scoring.js';
import { createHub } from './websocket/hub.js';

async function start() {
  const config = loadEnv();
  await connectDB(config.mongoUri);
  await ensureDemoMatch();
  if (await seedAdmin(config)) console.log('Admin account created');

  // HTTP and WebSocket share one server and port.
  let hub;
  const broadcast = (matchId, message) => hub.broadcast(matchId, message);
  const predictions = predictionService({ store: ballStore, repo: predictionRepo, broadcast });
  // Not awaited: scoring must never delay the next ball.
  const settle = (matchId) =>
    predictions.settle(matchId).catch((err) => console.error('Scoring failed:', err.message));
  const generate = createGemini(config);
  if (!generate) console.warn('GEMINI_API_KEY is not set: using fallback commentary and rule-based answers');
  const addCommentary = commentaryService({ generate, store: ballStore, broadcast });
  const simulator = new Simulator({
    store: ballStore,
    publish: (ball) => {
      hub.publishBall(ball);
      addCommentary(ball); // not awaited
      if (isOverComplete(ball)) settle(ball.matchId);
    },
  });
  const server = createServer(createApp(config, { simulator, predictions, broadcast, generate }));
  hub = createHub(server, { store: ballStore });
  await settle('demo'); // score anything left over from before a restart

  server.listen(config.port, () => {
    console.log(`API listening on port ${config.port}`);
    simulator.start();
  });
}

start().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});

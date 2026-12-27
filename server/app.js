import cors from 'cors';
import express from 'express';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRoutes } from './routes/authRoutes.js';
import { fanRoutes } from './routes/fanRoutes.js';
import { matchRoutes } from './routes/matchRoutes.js';
import { askService } from './services/askService.js';
import { ballStore } from './services/ballStore.js';
import { chatRepo as defaultChatRepo } from './services/chatRepo.js';
import { createModerator } from './services/moderationService.js';
import { predictionRepo } from './services/predictionRepo.js';
import { predictionService } from './services/predictionService.js';

// The app is built separately from server.js so tests can use it without opening a port.
export function createApp(config, deps = {}) {
  const {
    store = ballStore,
    simulator,
    chatRepo = defaultChatRepo,
    generate = null,
    isAbusive = createModerator(generate),
    ask = askService({ store, generate }),
    broadcast = () => {},
    predictions = predictionService({ store, repo: predictionRepo, broadcast }),
  } = deps;
  const app = express();
  app.set('trust proxy', 1); // Render sits behind one proxy; needed for per-client rate limits
  app.use(cors({ origin: config.clientUrl }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(config));
  app.use('/api/matches', matchRoutes({ ...config, store, simulator }));
  app.use('/api/matches', fanRoutes({ ...config, store, predictions, chatRepo, isAbusive, broadcast, ask }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { askController } from '../controllers/askController.js';
import { chatController } from '../controllers/chatController.js';
import { predictionController } from '../controllers/predictionController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireMatch } from '../middleware/requireMatch.js';

export function fanRoutes({ jwtSecret, store, predictions, chatRepo, isAbusive, broadcast, ask }) {
  const router = Router();
  const auth = requireAuth(jwtSecret);
  const match = requireMatch(store);
  const prediction = predictionController(predictions);
  const chat = chatController({ repo: chatRepo, isAbusive, broadcast });
  // Per user, not per IP, so fans on the same network don't share a limit.
  const chatLimiter = rateLimit({
    windowMs: 10 * 1000,
    limit: 5,
    keyGenerator: (req) => req.user.id,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Slow down: 5 messages per 10 seconds' },
  });

  // Open to visitors, so limited per IP to protect the AI quota.
  const askLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many questions, try again in a minute' },
  });

  router.post('/:id/ask', askLimiter, match, askController(ask));
  router.post('/:id/predictions', auth, match, prediction.create);
  router.get('/:id/predictions/me', auth, match, prediction.mine);
  router.get('/:id/leaderboard', match, prediction.leaderboard);
  router.get('/:id/chat', match, chat.list);
  router.post('/:id/chat', auth, chatLimiter, match, chat.create);
  return router;
}

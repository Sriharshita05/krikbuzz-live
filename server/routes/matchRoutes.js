import { Router } from 'express';
import { matchController } from '../controllers/matchController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export function matchRoutes({ jwtSecret, store, simulator }) {
  const router = Router();
  const controller = matchController({ store, simulator });

  router.get('/', controller.list);
  router.get('/:id', controller.get);
  router.get('/:id/balls', controller.balls);
  router.post('/:id/simulate', requireAuth(jwtSecret), requireRole('admin'), controller.simulate);
  return router;
}

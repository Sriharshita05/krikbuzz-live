import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authController } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateLogin, validateSignup } from '../middleware/validate.js';

export function authRoutes({ jwtSecret }) {
  const router = Router();
  const controller = authController(jwtSecret);
  // Slows down password guessing.
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts, try again later' },
  });

  router.post('/signup', limiter, validateSignup, controller.signup);
  router.post('/login', limiter, validateLogin, controller.login);
  router.get('/me', requireAuth(jwtSecret), controller.me);
  return router;
}

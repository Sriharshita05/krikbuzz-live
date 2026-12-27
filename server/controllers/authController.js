import * as authService from '../services/authService.js';
import { toPublicUser } from '../services/authService.js';

export const authController = (secret) => ({
  signup: async (req, res) => res.status(201).json(await authService.signup(req.body, secret)),
  login: async (req, res) => res.json(await authService.login(req.body, secret)),
  me: (req, res) => res.json({ user: toPublicUser(req.user) }),
});

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

export const requireAuth = (secret) => async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  // Role comes from the database, so role changes and deletions apply immediately.
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  req.user = user;
  next();
};

export const requireRole = (role) => (req, res, next) => {
  if (req.user?.role !== role) throw new HttpError(403, 'Forbidden');
  next();
};

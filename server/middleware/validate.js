import { HttpError } from '../utils/HttpError.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Type checks also block operator injection such as { "email": { "$ne": null } }.
function credentials(body = {}) {
  const { email, password } = body;
  if (typeof email !== 'string' || !EMAIL.test(email.trim())) throw new HttpError(400, 'A valid email is required');
  if (typeof password !== 'string' || !password) throw new HttpError(400, 'Password is required');
  return { email: email.trim().toLowerCase(), password };
}

export function validateLogin(req, res, next) {
  req.body = credentials(req.body);
  next();
}

export function validateSignup(req, res, next) {
  const data = credentials(req.body);
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 50) throw new HttpError(400, 'Name must be 1-50 characters');
  // bcrypt only reads the first 72 bytes.
  if (data.password.length < 8 || Buffer.byteLength(data.password) > 72) {
    throw new HttpError(400, 'Password must be 8-72 characters');
  }
  req.body = { ...data, name };
  next();
}

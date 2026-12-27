import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

const ROUNDS = 12;
// Compared against when the email is unknown, so response time doesn't reveal who has an account.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', ROUNDS);

export const toPublicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

const signToken = (user, secret) =>
  jwt.sign({ sub: user.id }, secret, { algorithm: 'HS256', expiresIn: '7d' });

export async function signup({ name, email, password }, secret) {
  const passwordHash = await bcrypt.hash(password, ROUNDS);
  try {
    // Fields are picked explicitly: a "role" sent by the client is never read.
    const user = await User.create({ name, email, passwordHash, role: 'fan' });
    return { token: signToken(user, secret), user: toPublicUser(user) };
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'Email is already registered');
    throw err;
  }
}

export async function login({ email, password }, secret) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Invalid email or password');
  return { token: signToken(user, secret), user: toPublicUser(user) };
}

export async function seedAdmin({ adminEmail, adminPassword }) {
  if (!adminEmail || !adminPassword) return false;
  if (adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');

  const email = adminEmail.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    // Never silently promote an account that someone else may have signed up with.
    if (existing.role !== 'admin') console.warn('ADMIN_EMAIL belongs to a fan account; admin not seeded');
    return false;
  }
  const passwordHash = await bcrypt.hash(adminPassword, ROUNDS);
  await User.create({ name: 'Admin', email, passwordHash, role: 'admin' });
  return true;
}

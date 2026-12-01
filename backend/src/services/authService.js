import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getEnvironment } from '../config/environment.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function signAccessToken(userId) {
  return jwt.sign({}, getEnvironment().jwtSecret, { subject: String(userId), expiresIn: '15m' });
}

async function createRefreshToken(userId) {
  const token = randomBytes(48).toString('base64url');
  await Session.create({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });
  return token;
}

export async function register(input) {
  const username = input.username.trim();
  const user = await User.create({
    username,
    usernameNormalized: username.toLowerCase(),
    displayName: input.displayName.trim(),
    displayNameNormalized: input.displayName.trim().toLowerCase(),
    passwordHash: await bcrypt.hash(input.password, 12),
    bio: input.bio,
    avatar: input.avatar,
  });

  const refreshToken = await createRefreshToken(user.id);
  return { user, accessToken: signAccessToken(user.id), refreshToken };
}

export async function login(input) {
  const user = await User.findOne({ usernameNormalized: input.username.trim().toLowerCase() })
    .select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'The username or password is incorrect.');
  }

  const refreshToken = await createRefreshToken(user.id);
  return { user, accessToken: signAccessToken(user.id), refreshToken };
}

export async function rotateRefreshToken(token) {
  if (!token) return null;

  const session = await Session.findOneAndDelete({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;

  const refreshToken = await createRefreshToken(session.userId);
  return { accessToken: signAccessToken(session.userId), refreshToken };
}

export async function revokeRefreshToken(token) {
  if (!token) return;
  await Session.deleteOne({ tokenHash: hashToken(token) });
}

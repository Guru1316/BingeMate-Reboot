import { getEnvironment } from '../config/environment.js';
import { getBootstrap } from '../services/bootstrapService.js';
import * as authService from '../services/authService.js';

function cookieOptions(path, maxAge) {
  const { nodeEnv } = getEnvironment();
  return {
    httpOnly: true,
    secure: nodeEnv === 'production',
    sameSite: 'lax',
    path,
    maxAge,
  };
}

function setAuthCookies(res, tokens) {
  res.cookie('accessToken', tokens.accessToken, cookieOptions('/api/v1', 15 * 60 * 1000));
  res.cookie('refreshToken', tokens.refreshToken, cookieOptions('/api/v1/auth', 30 * 24 * 60 * 60 * 1000));
}

function clearAuthCookies(res) {
  const access = cookieOptions('/api/v1');
  const refresh = cookieOptions('/api/v1/auth');
  delete access.maxAge;
  delete refresh.maxAge;
  res.clearCookie('accessToken', access);
  res.clearCookie('refreshToken', refresh);
}

export async function signup(req, res) {
  const result = await authService.register(req.validated.body);
  setAuthCookies(res, result);
  return res.status(201).json({ data: { user: result.user.toJSON() } });
}

export async function login(req, res) {
  const result = await authService.login(req.validated.body);
  setAuthCookies(res, result);
  return res.json({ data: { user: result.user.toJSON() } });
}

export async function logout(req, res) {
  await authService.revokeRefreshToken(req.cookies?.refreshToken);
  clearAuthCookies(res);
  return res.json({ data: { loggedOut: true } });
}

export async function refresh(req, res) {
  const tokens = await authService.rotateRefreshToken(req.cookies?.refreshToken);
  if (!tokens) {
    clearAuthCookies(res);
    return res.status(401).json({ error: { code: 'SESSION_EXPIRED', message: 'Your session has expired. Sign in again.' } });
  }
  setAuthCookies(res, tokens);
  return res.json({ data: { refreshed: true } });
}

export async function me(req, res) {
  return res.json({ data: await getBootstrap(req.userId) });
}

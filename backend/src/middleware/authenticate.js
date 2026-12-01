import jwt from 'jsonwebtoken';
import { getEnvironment } from '../config/environment.js';

export function authenticate(req, res, next) {
  const token = req.cookies?.accessToken;
  if (!token) {
    return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } });
  }

  try {
    const { sub } = jwt.verify(token, getEnvironment().jwtSecret);
    req.userId = sub;
    return next();
  } catch {
    return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Your session has expired. Sign in again.' } });
  }
}

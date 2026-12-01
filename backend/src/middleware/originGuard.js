const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function createOriginGuard(allowedOrigins) {
  const origins = new Set(allowedOrigins);
  return (req, res, next) => {
    const origin = req.get('origin');
    if (MUTATING_METHODS.has(req.method) && origin && !origins.has(origin)) {
      return res.status(403).json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This request origin is not allowed.' } });
    }
    return next();
  };
}

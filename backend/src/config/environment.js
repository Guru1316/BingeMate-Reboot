import 'dotenv/config';

function parsePort(value) {
  const port = Number(value || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port number.');
  }
  return port;
}

export function getEnvironment() {
  const { MONGODB_URI, JWT_SECRET } = process.env;

  if (!MONGODB_URI || MONGODB_URI.includes('<') || MONGODB_URI.includes('>')) {
    throw new Error('Set MONGODB_URI in backend/.env to your MongoDB Atlas connection string.');
  }
  if (!JWT_SECRET || JWT_SECRET.length < 32 || JWT_SECRET.startsWith('replace-this')) {
    throw new Error('Set JWT_SECRET in backend/.env to a private random value of at least 32 characters.');
  }

  return {
    port: parsePort(process.env.PORT),
    mongodbUri: MONGODB_URI,
    jwtSecret: JWT_SECRET,
    nodeEnv: process.env.NODE_ENV || 'development',
    clientOrigins: (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}

import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnvironment } from './config/environment.js';

let server;

async function shutdown(signal) {
  console.log(`${signal} received; closing BingeMate API.`);
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  await disconnectDatabase();
}

try {
  const environment = getEnvironment();
  await connectDatabase(environment.mongodbUri);
  server = app.listen(environment.port, () => {
    console.log(`BingeMate API listening on port ${environment.port}.`);
  });
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
} catch (error) {
  console.error('Unable to start BingeMate API:', error.message);
  await disconnectDatabase();
  process.exitCode = 1;
}

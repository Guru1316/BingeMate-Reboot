import mongoose from 'mongoose';

let connectionPromise;

export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required. Add your MongoDB Atlas URI to backend/.env.');
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(uri).catch((error) => {
      connectionPromise = undefined;
      throw error;
    });
  }

  await connectionPromise;
  return mongoose.connection;
}

export async function disconnectDatabase() {
  connectionPromise = undefined;
  await mongoose.disconnect();
}

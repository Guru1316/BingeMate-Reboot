import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createOriginGuard } from './middleware/originGuard.js';
import authRoutes from './routes/authRoutes.js';
import diaryRoutes from './routes/diaryRoutes.js';
import libraryRoutes from './routes/libraryRoutes.js';
import listRoutes from './routes/listRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import socialRoutes from './routes/socialRoutes.js';
import userRoutes from './routes/userRoutes.js';

const allowedOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
  credentials: true,
}));
app.use(createOriginGuard(allowedOrigins));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/v1/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const database = states[mongoose.connection.readyState] || 'unknown';
  return res.status(database === 'connected' ? 200 : 503).json({
    data: { status: database === 'connected' ? 'ok' : 'starting', database },
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/library', libraryRoutes);
app.use('/api/v1/diary', diaryRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/lists', listRoutes);
app.use('/api/v1/social', socialRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import auth from './routes/auth.js';
import users from './routes/users.js';
import tasks from './routes/tasks.js';
import documents from './routes/documents.js';
import messages from './routes/messages.js';
import ai from './routes/ai.js';
import { notifications, stats } from './routes/misc.js';
import { errorHandler } from './middleware/index.js';

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
  app.use(express.json({ limit: '1mb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }), auth);
  app.use('/api/users', users);
  app.use('/api/tasks', tasks);
  app.use('/api/documents', documents);
  app.use('/api/messages', messages);
  app.use('/api/notifications', notifications);
  app.use('/api/stats', stats);
  app.use('/api/ai', ai);
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api', (req, res) => res.status(404).json({ message: 'Route inconnue' }));
  app.use(errorHandler);
  return app;
}

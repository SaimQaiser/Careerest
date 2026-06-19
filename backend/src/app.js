import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import careerRoutes from './routes/careerRoutes.js';
import roleRoutes from './routes/roleRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import authRoutes from './routes/authRoutes.js';
import onboardingRoutes from './routes/onboardingRoutes.js';
import assessmentRoutes from './routes/assessmentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import prescreenRoutes from './routes/prescreenRoutes.js';
import { requireAdmin, requireAuth } from './middleware/auth.js';

dotenv.config();

const app = express();

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(cors({ origin: corsOrigins }));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'career-simulator-api' }));

// API routes
app.use('/auth', authRoutes);
app.use('/onboarding', onboardingRoutes);
app.use('/assessment', assessmentRoutes);
app.use('/careers', careerRoutes);
app.use('/roles', roleRoutes);
app.use('/simulation', simulationRoutes);
app.use('/admin', requireAdmin, adminRoutes);
app.use('/prescreen', requireAuth, prescreenRoutes);
app.use('/', progressRoutes); // /user-progress and /dashboard

// 404
app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

// Centralized error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('API error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;

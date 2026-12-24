require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const multer = require('multer');

const { auth } = require('./middleware/auth');
const authRoutes = require('./routes/authRoutes');
const scanRoutes = require('./routes/scanRoutes');
const applianceRoutes = require('./routes/applianceRoutes');
const solarRoutes = require('./routes/solarRoutes');
const agentRoutes = require('./routes/agentRoutes');
const billRoutes = require('./routes/billRoutes');
const loadshedRoutes = require('./routes/loadshedRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
app.set('trust proxy', 1);

// Security Headers (Helmet) & Cookie Parser
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cookieParser());

// CORS configured for local Vite dev, CLIENT_URL, and Vercel preview origins with credentials (HttpOnly cookies)
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 250,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please wait a few minutes.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter);

// Healthcheck
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'MeterMind PK API',
    timestamp: new Date().toISOString(),
  });
});

// Public Auth & Healthcheck Routes
app.use('/api/auth', authRoutes);

// Protected API Routes
app.use('/api/scan', auth, scanRoutes);
app.use('/api/appliances', auth, applianceRoutes);
app.use('/api/solar', auth, solarRoutes);
app.use('/api/agent', auth, agentRoutes);
app.use('/api/bills', auth, billRoutes);
app.use('/api/loadshedding', auth, loadshedRoutes);
app.use('/api/notifications', auth, notificationRoutes);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// Centralized Error Handler (never leak stack traces)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5MB limit.'
        : 'File upload error.';
    return res.status(400).json({ error: message });
  }

  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    error: err.message || 'Internal server error.',
  });
});

const PORT = process.env.PORT || 5000;

// Start HTTP server only when not running inside Vercel serverless runtime
if (process.env.VERCEL !== '1' && require.main === module) {
  app.listen(PORT, () => {
    console.log(`MeterMind PK API listening on http://localhost:${PORT}`);
  });
}

module.exports = app;

import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'path';
import { apiRouter } from './backend/routes.ts';
import type { AuthenticatedRequest } from './backend/security.ts';

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);

  // Security headers compatible with Vite dev and embedded preview iframe
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Scoped CORS (no wildcard with credentials)
  const appUrl = process.env.APP_URL?.trim();
  const allowedOrigins = new Set<string>(
    [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      ...(appUrl ? [appUrl.replace(/\/$/, '')] : []),
    ]
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  // Rate limiting on API routes
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again shortly.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again later.' },
  });

  app.use(
    express.json({
      limit: '1mb',
      verify(req, _res, buf) {
        (req as AuthenticatedRequest).rawBody = buf.toString('utf-8');
      },
    })
  );

  app.use('/api/auth', authLimiter);
  app.use('/api/admin/login', authLimiter);
  app.use('/api/admin/bootstrap', authLimiter);
  app.use('/api', apiLimiter, apiRouter);
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NAGAR & COMPANY server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});

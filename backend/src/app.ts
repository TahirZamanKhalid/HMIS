import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { logger } from './config/database';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './modules/auth/auth.routes';
import facilitiesRoutes from './modules/facilities/facilities.routes';
import patientsRoutes from './modules/patients/patients.routes';
import opdRoutes from './modules/opd/opd.routes';
import ipdRoutes from './modules/ipd/ipd.routes';
import pharmacyRoutes from './modules/pharmacy/pharmacy.routes';
import laboratoryRoutes from './modules/laboratory/laboratory.routes';
import billingRoutes from './modules/billing/billing.routes';
import insuranceRoutes from './modules/insurance/insurance.routes';
import reportsRoutes from './modules/reports/reports.routes';
import fhirRoutes from './modules/fhir/fhir.routes';

const createApp = (): Application => {
  const app = express();

  // ─── Security Middleware ──────────────────────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
    })
  );

  // ─── CORS ────────────────────────────────────────────────────────────────────
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Facility-ID'],
    })
  );

  // ─── Rate Limiting ────────────────────────────────────────────────────────────
  const limiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests, please try again later',
    },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: {
      success: false,
      message: 'Too many login attempts, please try again later',
    },
  });

  app.use(limiter);

  // ─── Body Parsing ─────────────────────────────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // ─── Compression ─────────────────────────────────────────────────────────────
  app.use(compression());

  // ─── Logging ─────────────────────────────────────────────────────────────────
  const morganFormat = env.NODE_ENV === 'development' ? 'dev' : 'combined';
  app.use(
    morgan(morganFormat, {
      stream: {
        write: (message: string) => logger.http(message.trim()),
      },
    })
  );

  // ─── Health Check ─────────────────────────────────────────────────────────────
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      version: '1.0.0',
    });
  });

  // ─── API Routes ───────────────────────────────────────────────────────────────
  const apiPrefix = env.API_PREFIX;

  app.use(`${apiPrefix}/auth`, authLimiter, authRoutes);
  app.use(`${apiPrefix}/facilities`, facilitiesRoutes);
  app.use(`${apiPrefix}/patients`, patientsRoutes);
  app.use(`${apiPrefix}/opd`, opdRoutes);
  app.use(`${apiPrefix}/ipd`, ipdRoutes);
  app.use(`${apiPrefix}/pharmacy`, pharmacyRoutes);
  app.use(`${apiPrefix}/lab`, laboratoryRoutes);
  app.use(`${apiPrefix}/billing`, billingRoutes);
  app.use(`${apiPrefix}/insurance`, insuranceRoutes);
  app.use(`${apiPrefix}/reports`, reportsRoutes);
  app.use(`${apiPrefix}/fhir`, fhirRoutes);

  // ─── 404 Handler ─────────────────────────────────────────────────────────────
  app.use(notFoundHandler);

  // ─── Global Error Handler ────────────────────────────────────────────────────
  app.use(errorHandler);

  return app;
};

export default createApp;

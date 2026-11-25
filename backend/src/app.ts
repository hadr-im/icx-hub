import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './swagger';
import routes from './Presentation/routes';
import { apiRateLimiter } from './Presentation/middlewares/rateLimiters';
import { configureGoogleStrategy } from './Infrastructure/oauth/GoogleStrategy';

dotenv.config();

// Passport strategies are registered before any route is mounted.
configureGoogleStrategy();

const app = express();

// Rate limiting and secure cookies need the real client IP and protocol,
// which on a managed host arrive via X-Forwarded-* rather than the socket.
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: process.env['FRONTEND_URL'] ?? 'http://localhost:5173',
    credentials: true, // httpOnly refresh cookie across origins
  }),
);
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize()); // stateless: no session

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// The limiter sits in front of every route, including ones added later.
// Stricter per-endpoint limits live in the route files.
app.use('/api', apiRateLimiter, routes);

export default app;

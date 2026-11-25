import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './swagger';
import routes from './Presentation/routes';

dotenv.config();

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

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api', routes);

export default app;

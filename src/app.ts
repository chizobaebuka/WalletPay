import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import v1Routes from './api/v1/routes';
import { globalErrorHandler } from './api/v1/middlewares/error.middleware';
import { apiLimiter } from './api/v1/middlewares/rate-limit.middleware';
import { swaggerSpec } from './config/swagger';
import config from './config/env';

const app = express();

// Middlewares
app.use(helmet());
app.use(cors({ origin: config.cors.origin === '*' ? '*' : config.cors.origin.split(',').map(o => o.trim()) }));
app.use(express.json());

// Rate limiting (Redis-backed — see rate-limit.middleware.ts for why)
app.use(apiLimiter);

// API Docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api/v1', v1Routes);

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'UP', timestamp: new Date() });
});

// Error Handling
app.use(globalErrorHandler);

export default app;

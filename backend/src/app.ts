import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFound } from './middlewares/errorHandler';
import { router } from './routes';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

app.use('/api', router);

// These two must come after the routes.
app.use(notFound);
app.use(errorHandler);

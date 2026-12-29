import express, { type Express } from 'express';
import { errorHandler } from './middleware/error-handler';
import { authRoutes, healthRoutes, userRoutes } from './modules';

export const createApp = (): Express => {
  const app = express();

  app.use(express.json());

  app.use('/health', healthRoutes);
  app.use('/auth', authRoutes);
  app.use('/me', userRoutes);

  app.get('/', (_req, res) => {
    res.send({ message: 'Hello API' });
  });

  app.use(errorHandler);

  return app;
};

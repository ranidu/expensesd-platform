import express from 'express';
import { errorHandler } from './middleware/error-handler';
import { authRoutes, healthRoutes } from './modules';

export const createApp = () => {
  const app = express();

  app.use(express.json());

  app.use('/health', healthRoutes);
  app.use('/auth', authRoutes);

  app.get('/', (_req, res) => {
    res.send({ message: 'Hello API' });
  });

  app.use(errorHandler);

  return app;
};

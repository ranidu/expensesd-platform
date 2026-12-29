import type { Request, Response } from 'express';
import { describeError } from '../../utils/describe-error';
import { pingDatabase } from './health.repository';

export const getHealth = async (_req: Request, res: Response) => {
  try {
    await pingDatabase();
    res.send({ status: 'ok', message: 'Database is healthy' });
  } catch (error) {
    console.error('Database health check failed:', describeError(error));
    res
      .status(503)
      .send({ status: 'error', message: 'Database is not healthy' });
  }
};

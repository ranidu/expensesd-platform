import type { ErrorRequestHandler } from 'express';
import { AppError, type AppErrorCode } from '../errors/app-error';
import { describeError } from '../utils/describe-error';

const statusByCode: Record<AppErrorCode, number> = {
  EMAIL_TAKEN: 409,
  INVALID_CREDENTIALS: 401,
  UNAUTHORIZED: 401,
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof AppError) {
    res.status(statusByCode[error.code]).json({ error: error.message });
    return;
  }
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON' });
    return;
  }
  // The body parser marks its own errors with a type and a 4xx status.
  if (error?.type && error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ error: 'Invalid request body' });
    return;
  }
  console.error('Unexpected error:', describeError(error));
  res.status(500).json({ error: 'Internal server error' });
};

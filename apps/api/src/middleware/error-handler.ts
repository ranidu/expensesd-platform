import type { ErrorRequestHandler } from 'express';
import { AppError, type AppErrorCode } from '../errors/app-error';

const statusByCode: Record<AppErrorCode, number> = {
  EMAIL_TAKEN: 400,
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
  // Only the stack: a Postgres error can quote row values in other fields.
  console.error(
    'Unexpected error:',
    error instanceof Error ? error.stack : String(error),
  );
  res.status(500).json({ error: 'Internal server error' });
};

export type AppErrorCode = 'EMAIL_TAKEN'| 'INVALID_CREDENTIALS';

export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

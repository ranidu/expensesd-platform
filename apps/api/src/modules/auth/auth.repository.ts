import { pool } from '@expensesd-platform/db';
import { AppError } from '../../errors/app-error';
import type { RegisterUserInput } from './auth.schema';
import type { UserCredentials, UserResponse } from './auth.types';

type NewUser = Omit<RegisterUserInput, 'password'> & { password_hash: string };

const isEmailTakenError = (error: unknown) =>
  error instanceof Error &&
  'code' in error &&
  error.code === '23505' &&
  'constraint' in error &&
  error.constraint === 'users_email_active_key';

export const create = async (user: NewUser): Promise<UserResponse> => {
  try {
    const { rows } = await pool.query<UserResponse>(
      `INSERT INTO users (first_name, last_name, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, first_name, last_name, email, created_at, updated_at`,
      [user.first_name, user.last_name, user.email, user.password_hash],
    );
    return rows[0];
  } catch (error) {
    if (isEmailTakenError(error)) {
      throw new AppError('EMAIL_TAKEN', 'User already exists');
    }
    throw error;
  }
};

export const findByEmail = async (
  email: string,
): Promise<UserCredentials | undefined> => {
  const { rows } = await pool.query<UserCredentials>(
    'SELECT id, email, first_name, password_hash FROM users WHERE lower(email) = lower($1) AND deleted_at IS NULL',
    [email],
  );
  return rows[0];
};

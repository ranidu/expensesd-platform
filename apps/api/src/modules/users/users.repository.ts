import { pool } from '@expensesd-platform/db';
import type { UserProfile } from './users.types';

export const findById = async (
  id: string,
): Promise<UserProfile | undefined> => {
  const { rows } = await pool.query<UserProfile>(
    'SELECT id, first_name, last_name, email, created_at, updated_at, deleted_at FROM users WHERE id = $1 AND deleted_at IS NULL',
    [id],
  );
  return rows[0];
};

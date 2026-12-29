import { pool } from '@expensesd-platform/db';

export const pingDatabase = async () => {
  await pool.query('SELECT 1');
};

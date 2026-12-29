import { pool } from '@expensesd-platform/db';
import type { UpdateProfileInput } from './users.schema';
import type { UserProfile } from './users.types';

const profileColumns =
  'id, first_name, last_name, email, created_at, updated_at, deleted_at';
// Column names can't be passed as $1, so they only ever come from this list.
// `satisfies` fails the build if the schema gains a field that is missing here.
const editableColumns = Object.keys({
  first_name: true,
  last_name: true,
} satisfies Record<keyof UpdateProfileInput, true>) as Array<
  keyof UpdateProfileInput
>;

export const findById = async (
  id: string,
): Promise<UserProfile | undefined> => {
  const { rows } = await pool.query<UserProfile>(
    `SELECT ${profileColumns} FROM users WHERE id = $1 AND deleted_at IS NULL`,
    [id],
  );
  return rows[0];
};

export const updateById = async (
  id: string,
  changes: UpdateProfileInput,
): Promise<UserProfile | undefined> => {
  const columns = editableColumns.filter(
    (column) => changes[column] !== undefined,
  );
  const assignments = columns.map((column, i) => `${column} = $${i + 1}`);

  const { rows } = await pool.query<UserProfile>(
    `UPDATE users SET ${[...assignments, 'updated_at = now()'].join(', ')}
     WHERE id = $${columns.length + 1} AND deleted_at IS NULL
     RETURNING ${profileColumns}`,
    [...columns.map((column) => changes[column]), id],
  );
  return rows[0];
};

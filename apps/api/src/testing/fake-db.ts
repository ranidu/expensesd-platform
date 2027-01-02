// Stands in for Postgres in tests. It honours the soft-delete filter only when
// the query asks for it, so a query that forgets it fails a test.
export type FakeUser = {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export const users: FakeUser[] = [];

const selectedColumns = (sql: string) =>
  /(?:SELECT|RETURNING)\s+([\s\S]+?)(?:\s+FROM\b|$)/i
    .exec(sql)?.[1]
    .split(',')
    .map((column) => column.trim()) ?? [];

const pick = (user: FakeUser, columns: string[]) =>
  Object.fromEntries(
    columns.map((column) => [column, user[column as keyof FakeUser]]),
  );

const update = (sql: string, values: string[]) => {
  const id = values[Number(/WHERE id = \$(\d+)/.exec(sql)?.[1]) - 1];
  const user = users.find(
    (candidate) =>
      candidate.id === id &&
      !(sql.includes('deleted_at IS NULL') && candidate.deleted_at),
  );
  if (!user) return { rows: [] };

  for (const [, column, position] of sql.matchAll(/(\w+) = \$(\d+)/g)) {
    if (column !== 'id') {
      Object.assign(user, { [column]: values[Number(position) - 1] });
    }
  }
  if (sql.includes('updated_at = now()')) {
    user.updated_at = '2026-02-01T00:00:00.000Z';
  }
  return { rows: [pick(user, selectedColumns(sql))] };
};

export const query = async (sql: string, values: string[] = []) => {
  if (sql.startsWith('UPDATE users')) return update(sql, values);

  if (sql.startsWith('INSERT INTO users')) {
    const [first_name, last_name, email, password_hash] = values;
    const user: FakeUser = {
      id: crypto.randomUUID(),
      first_name,
      last_name: last_name ?? null,
      email,
      password_hash,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
      deleted_at: null,
    };
    users.push(user);
    return { rows: [pick(user, selectedColumns(sql))] };
  }

  const matches = users.filter((user) => {
    if (sql.includes('deleted_at IS NULL') && user.deleted_at) return false;
    if (sql.includes('lower(email)')) {
      return user.email.toLowerCase() === values[0].toLowerCase();
    }
    if (sql.includes('id = $1')) return user.id === values[0];
    throw new Error(`The fake database does not know this query: ${sql}`);
  });
  return { rows: matches.map((user) => pick(user, selectedColumns(sql))) };
};

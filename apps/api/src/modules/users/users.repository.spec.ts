import { updateById } from './users.repository';

const query = vi.hoisted(() => vi.fn());

vi.mock('@expensesd-platform/db', () => ({ pool: { query } }));

describe('updateById', () => {
  it('never takes a column name from its input', async () => {
    query.mockResolvedValue({ rows: [] });
    const changes = {
      first_name: 'Alex',
      'password_hash = $1, email': 'x',
    };

    await updateById('user-1', changes);

    const [sql, values] = query.mock.calls[0];
    expect(sql).not.toContain('password_hash');
    const assigned = sql.slice(sql.indexOf('SET'), sql.indexOf('WHERE')).trim();
    // Exactly these: created_at and every other column stay as they were.
    expect(assigned).toBe('SET first_name = $1, updated_at = now()');
    expect(sql).toContain('WHERE id = $2 AND deleted_at IS NULL');
    expect(values).toEqual(['Alex', 'user-1']);
  });
});

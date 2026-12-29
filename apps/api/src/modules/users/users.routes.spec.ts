import { decodeJwt } from 'jose';
import { query, users } from '../../testing/fake-db';
import { startServer } from '../../testing/test-server';

vi.mock('@expensesd-platform/db', () => ({ pool: { query } }));

let server: Awaited<ReturnType<typeof startServer>>;
let token: string;

beforeEach(async () => {
  users.length = 0;
  server = await startServer();
  const { body } = await server.request('POST', '/auth/register', {
    body: {
      first_name: 'Sam',
      last_name: 'Lee',
      email: 'sam@example.test',
      password: 'test-only-password',
    },
  });
  token = body.user.token;
});

afterEach(() => server.close());

describe('login token', () => {
  it('carries only the user id and lasts one day', () => {
    const { sub, iat = 0, exp = 0, ...rest } = decodeJwt(token);

    expect(sub).toBe(users[0].id);
    expect(exp - iat).toBe(86_400);
    expect(rest).toEqual({});
  });
});

describe('GET /me', () => {
  it('returns everything about the user except the password hash', async () => {
    const { status, body } = await server.request('GET', '/me', { token });

    expect(status).toBe(200);
    expect(body.user).toEqual({
      id: users[0].id,
      first_name: 'Sam',
      last_name: 'Lee',
      email: 'sam@example.test',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
      deleted_at: null,
    });
  });
});

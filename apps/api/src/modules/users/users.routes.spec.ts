import { decodeJwt, SignJWT } from 'jose';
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

const sign = ({
  alg = 'HS256',
  secret = process.env['JWT_SECRET'],
  expiresAt = '1h' as string | number,
  subject = users[0].id,
} = {}) =>
  new SignJWT()
    .setProtectedHeader({ alg })
    .setSubject(subject)
    .setExpirationTime(expiresAt)
    .sign(new TextEncoder().encode(secret));

describe('GET /me refuses', () => {
  const unauthorized = { status: 401, body: { error: 'Not logged in' } };

  it.each([
    ['a missing token', async () => undefined],
    ['a changed token', async () => `${token.slice(0, -4)}AAAA`],
    ['an expired token', () => sign({ expiresAt: 1 })],
    ['another secret', () => sign({ secret: 'x'.repeat(40) })],
    ['another algorithm', () => sign({ alg: 'HS512', secret: 'y'.repeat(64) })],
  ])('%s', async (_case, makeToken) => {
    const response = await server.request('GET', '/me', {
      token: await makeToken(),
    });

    expect(response).toEqual(unauthorized);
  });

  it('a token of a user who has since been deleted', async () => {
    users[0].deleted_at = '2026-01-02T00:00:00.000Z';

    expect(await server.request('GET', '/me', { token })).toEqual(unauthorized);
  });
});

describe('POST /auth/logout', () => {
  it('returns 204 for a logged-in user', async () => {
    const { status, body } = await server.request('POST', '/auth/logout', {
      token,
    });

    expect(status).toBe(204);
    expect(body).toBeNull();
  });

  it('returns 401 without a token', async () => {
    const { status } = await server.request('POST', '/auth/logout');

    expect(status).toBe(401);
  });
});

import { inspect } from 'node:util';
import bcrypt from 'bcrypt';
import { decodeJwt } from 'jose';
import * as db from '../../testing/fake-db';
import { users } from '../../testing/fake-db';
import { startServer } from '../../testing/test-server';

vi.mock('@expensesd-platform/db', () => ({
  pool: {
    query: (sql: string, values?: string[]) => db.query(sql, values),
  },
}));

const sam = {
  first_name: 'Sam',
  email: 'sam@example.test',
  password: 'test-only-password',
};

let server: Awaited<ReturnType<typeof startServer>>;

beforeEach(async () => {
  users.length = 0;
  server = await startServer();
});

afterEach(() => {
  server.close();
  vi.restoreAllMocks();
});

const register = (body: unknown = sam) =>
  server.request('POST', '/auth/register', { body });
const login = (body: unknown) =>
  server.request('POST', '/auth/login', { body });

describe('POST /auth/register', () => {
  it('creates the user and returns no password or hash', async () => {
    const { status, body } = await register();

    expect(status).toBe(201);
    expect(body.user).toMatchObject({ first_name: 'Sam', email: sam.email });
    expect(JSON.stringify(body)).not.toContain(users[0].password_hash);
    expect(users[0].password_hash).not.toBe(sam.password);
  });

  it.each([
    ['first_name', 'a'.repeat(51)],
    ['last_name', 'a'.repeat(51)],
    ['first_name', 'a\u0000b'],
    ['last_name', 'a\u0000b'],
  ])('refuses an unusable %s', async (field, value) => {
    const { status, body } = await register({ ...sam, [field]: value });

    expect(status).toBe(400);
    expect(body.fields).toHaveProperty(field);
    expect(users).toHaveLength(0);
  });

  it('refuses an email that differs only in case', async () => {
    await register();

    const { status } = await register({ ...sam, email: 'SAM@Example.test' });

    expect(status).toBe(409);
    expect(users).toHaveLength(1);
  });
});

describe('request body', () => {
  it('that is too large gets 413, not 500', async () => {
    const response = await login({ email: 'a'.repeat(200_000) });

    expect(response).toEqual({
      status: 413,
      body: { error: 'Invalid request body' },
    });
  });
});

describe('POST /auth/login', () => {
  beforeEach(() => register());

  it('logs in with the email in a different case', async () => {
    const { status, body } = await login({
      email: 'SAM@Example.test',
      password: sam.password,
    });

    expect(status).toBe(200);
    expect(body.user.token).toEqual(expect.any(String));
    expect(body.user).not.toHaveProperty('password_hash');
  });

  it('answers a wrong password and an unknown email the same way', async () => {
    const wrong = await login({ email: sam.email, password: 'not-it-at-all' });
    const unknown = await login({
      email: 'nobody@example.test',
      password: sam.password,
    });

    expect(wrong.status).toBe(401);
    expect(unknown).toEqual(wrong);
  });

  it('checks a password even when the email is unknown', async () => {
    const compare = vi.spyOn(bcrypt, 'compare');

    await login({ email: 'nobody@example.test', password: sam.password });

    expect(compare).toHaveBeenCalledOnce();
  });

  it('refuses a soft-deleted user', async () => {
    users[0].deleted_at = '2026-01-02T00:00:00.000Z';

    const { status } = await login({
      email: sam.email,
      password: sam.password,
    });

    expect(status).toBe(401);
  });

  it('returns 400 for a missing password', async () => {
    const { status, body } = await login({ email: sam.email });

    expect(status).toBe(400);
    expect(body.fields).toHaveProperty('password');
  });
});

describe('login token', () => {
  it('carries only the user id and lasts one day', async () => {
    const { body } = await register();

    const { sub, iat = 0, exp = 0, ...rest } = decodeJwt(body.user.token);

    expect(sub).toBe(users[0].id);
    expect(exp - iat).toBe(86_400);
    expect(rest).toEqual({});
  });
});

describe('POST /auth/logout', () => {
  it('returns 204 for a logged-in user', async () => {
    const { body } = await register();

    const response = await server.request('POST', '/auth/logout', {
      token: body.user.token,
    });

    expect(response).toEqual({ status: 204, body: null });
  });

  it('returns 401 without a token', async () => {
    const { status } = await server.request('POST', '/auth/logout');

    expect(status).toBe(401);
  });
});

describe('when the database fails', () => {
  const loggedDuring = async (action: () => Promise<unknown>) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await action();
    return log.mock.calls.flat().map((value) => inspect(value));
  };

  it('logs no hash, even when Postgres quotes the failing row', async () => {
    let hash = '';
    const query = db.query;
    vi.spyOn(db, 'query').mockImplementation(async (sql, values) => {
      if (!sql.startsWith('INSERT')) return query(sql, values);
      hash = values?.[3] ?? '';
      throw Object.assign(new Error('insert failed'), {
        detail: `Failing row contains (${hash}).`,
      });
    });

    const logged = (await loggedDuring(() => register())).join(' ');

    expect(hash).toMatch(/^\$2/);
    expect(logged).toContain('insert failed');
    expect(logged).not.toContain(hash);
  });

  it('logs no token', async () => {
    const { body } = await register();
    vi.spyOn(db, 'query').mockRejectedValue(new Error('connection lost'));

    const logged = (
      await loggedDuring(() =>
        server.request('GET', '/me', { token: body.user.token }),
      )
    ).join(' ');

    expect(logged).toContain('connection lost');
    expect(logged).not.toContain(body.user.token);
  });
});

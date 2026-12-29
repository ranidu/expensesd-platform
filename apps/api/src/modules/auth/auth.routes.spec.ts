import bcrypt from 'bcrypt';
import { query, users } from '../../testing/fake-db';
import { startServer } from '../../testing/test-server';

vi.mock('@expensesd-platform/db', () => ({ pool: { query } }));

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

  it('refuses an email that differs only in case', async () => {
    await register();

    const { status } = await register({ ...sam, email: 'SAM@Example.test' });

    expect(status).toBe(400);
    expect(users).toHaveLength(1);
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

  it('logs neither the hash nor the token when the database fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { body } = await login({ email: sam.email, password: sam.password });
    const hash = users[0].password_hash;
    users.length = 0;
    vi.spyOn(bcrypt, 'compare').mockRejectedValueOnce(new Error('boom'));

    const failed = await login({ email: sam.email, password: sam.password });

    expect(failed).toEqual({
      status: 500,
      body: { error: 'Internal server error' },
    });
    const logged = log.mock.calls.flat().map(String).join(' ');
    expect(logged).not.toContain(hash);
    expect(logged).not.toContain(body.user.token);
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

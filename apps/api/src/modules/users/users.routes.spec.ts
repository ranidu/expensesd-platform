import { SignJWT } from 'jose';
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
    ['another algorithm', () => sign({ alg: 'HS384' })],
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

describe('PATCH /me', () => {
  const patch = (body: unknown, as: string | undefined = token) =>
    server.request('PATCH', '/me', { body, token: as });

  it('changes only the first name', async () => {
    const { status, body } = await patch({ first_name: '  Alex ' });

    expect(status).toBe(200);
    expect(body.user).toEqual({
      id: users[0].id,
      first_name: 'Alex',
      last_name: 'Lee',
      email: 'sam@example.test',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-02-01T00:00:00.000Z',
      deleted_at: null,
    });
    expect(users[0]).toMatchObject({ first_name: 'Alex', last_name: 'Lee' });
  });

  it('clears the last name with null', async () => {
    const { body } = await patch({ last_name: null });

    expect(body.user).toMatchObject({ first_name: 'Sam', last_name: null });
    expect(users[0]).toMatchObject({ first_name: 'Sam', last_name: null });
  });

  it('changes both names', async () => {
    const { body } = await patch({ first_name: 'Alex', last_name: 'Kim' });

    expect(body.user).toMatchObject({ first_name: 'Alex', last_name: 'Kim' });
    expect(users[0]).toMatchObject({ first_name: 'Alex', last_name: 'Kim' });
  });

  it.each([
    ['an empty body', {}],
    ['an empty first name', { first_name: '  ' }],
    ['a null first name', { first_name: null }],
    ['an empty last name', { last_name: '' }],
    ['a first name over 50 characters', { first_name: 'a'.repeat(51) }],
    ['a last name over 50 characters', { last_name: 'a'.repeat(51) }],
    ['a name with a NUL character', { first_name: 'a\u0000b' }],
    ['an email', { email: 'new@example.test' }],
    ['a password hash', { first_name: 'Alex', password_hash: 'x' }],
    ["another user's id", { first_name: 'Alex', id: 'someone-else' }],
    ['a list', [{ first_name: 'Alex' }]],
  ])('returns 400 for %s and changes nothing', async (_case, body) => {
    const before = { ...users[0] };

    const response = await patch(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid input');
    expect(users[0]).toEqual(before);
  });

  it('accepts names of 50 characters', async () => {
    const { status } = await patch({
      first_name: 'a'.repeat(50),
      last_name: 'b'.repeat(50),
    });

    expect(status).toBe(200);
  });

  it('says why an empty body was refused', async () => {
    const { body } = await patch({});

    expect(body.messages).toEqual(['Send at least one field to change']);
  });

  it('returns 401 without a token', async () => {
    const { status } = await server.request('PATCH', '/me', {
      body: { first_name: 'Alex' },
    });

    expect(status).toBe(401);
  });

  it('returns 401 for a deleted user and changes nothing', async () => {
    users[0].deleted_at = '2026-01-02T00:00:00.000Z';

    const { status } = await patch({ first_name: 'Alex' });

    expect(status).toBe(401);
    expect(users[0].first_name).toBe('Sam');
  });

  it("can't change another user by sending their id", async () => {
    users.push({ ...users[0], id: 'other', email: 'other@example.test' });

    const { status } = await patch({ first_name: 'Alex', id: 'other' });

    expect(status).toBe(400);
    expect(users.map((user) => user.first_name)).toEqual(['Sam', 'Sam']);
  });

  it('changes only the logged-in user', async () => {
    users.push({ ...users[0], id: 'other', email: 'other@example.test' });

    await patch({ first_name: 'Alex' });

    expect(users.map((user) => user.first_name)).toEqual(['Alex', 'Sam']);
  });
});

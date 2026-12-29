import { startServer } from '../../testing/test-server';

const query = vi.hoisted(() => vi.fn());

vi.mock('@expensesd-platform/db', () => ({ pool: { query } }));

let server: Awaited<ReturnType<typeof startServer>>;

beforeEach(async () => {
  server = await startServer();
});

afterEach(() => {
  server.close();
  vi.restoreAllMocks();
});

describe('GET /health', () => {
  it('returns 200 when the database answers', async () => {
    query.mockResolvedValue({ rows: [] });

    const { status, body } = await server.request('GET', '/health');

    expect(status).toBe(200);
    expect(body.status).toBe('ok');
  });

  it('returns 503 when it does not', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    // Node reports a refused multi-address connection with no message.
    query.mockRejectedValue(
      Object.assign(new AggregateError([], ''), { code: 'ECONNREFUSED' }),
    );

    const { status, body } = await server.request('GET', '/health');

    expect(status).toBe(503);
    expect(body.status).toBe('error');
    expect(log.mock.calls.flat().join(' ')).toContain('ECONNREFUSED');
  });
});

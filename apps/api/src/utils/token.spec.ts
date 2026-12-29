afterEach(() => vi.unstubAllEnvs());

const load = async (secret: string) => {
  vi.resetModules();
  vi.stubEnv('JWT_SECRET', secret);
  return import('./token.js');
};

describe('JWT_SECRET', () => {
  it('stops the app when missing', async () => {
    await expect(load('')).rejects.toThrow('JWT_SECRET is not set');
  });

  it('stops the app when shorter than 32 bytes', async () => {
    await expect(load('x'.repeat(31))).rejects.toThrow('at least 32 bytes');
  });

  it('is accepted from 32 bytes', async () => {
    await expect(load('x'.repeat(32))).resolves.toHaveProperty('signToken');
  });
});

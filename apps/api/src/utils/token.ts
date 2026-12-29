import { createSecretKey } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';

const secret = process.env['JWT_SECRET'];

if (!secret) {
  throw new Error(
    'JWT_SECRET is not set. Add it to the .env file in the repo root.',
  );
}

const secretKey = createSecretKey(secret, 'utf-8');

export const signToken = (userId: string) =>
  new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(secretKey);

export const verifyToken = async (
  token: string,
): Promise<string | undefined> => {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ['HS256'],
      requiredClaims: ['sub', 'exp'],
    });
    return payload.sub;
  } catch {
    return undefined;
  }
};

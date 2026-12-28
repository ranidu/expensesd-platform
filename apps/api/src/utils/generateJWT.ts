import { createSecretKey } from 'crypto'
import { SignJWT, type JWTPayload } from 'jose'

export interface JwtPayload {
  id: string
  email: string
  username: string
}

export type ExtJWTPayload = JWTPayload & JwtPayload

const secret = process.env['JWT_SECRET'];

if (!secret) {
  throw new Error('JWT_SECRET is not set. Add it to the .env file in the repo root.');
}

const secretKey = createSecretKey(secret, 'utf-8');

export const generateToken = (payload: ExtJWTPayload) => {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secretKey)
}
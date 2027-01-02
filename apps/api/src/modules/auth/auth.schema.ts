import { z } from 'zod';
import { nameSchema } from '../../utils/name-schema';

// bcrypt ignores everything after the first 72 bytes.
const fitsInBcrypt = (password: string) =>
  Buffer.byteLength(password, 'utf8') <= 72;
const tooLong = { message: 'Password is too long (72 bytes at most)' };

export const registerUserSchema = z.object({
  first_name: nameSchema('First name', 'First name is required'),
  last_name: nameSchema('Last name', 'Last name is required').optional(),
  email: z.email({ message: 'Invalid email address' }),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters long' })
    .refine(fitsInBcrypt, tooLong),
});

export const loginUserSchema = z.object({
  email: z.email({ message: 'Invalid email address' }),
  password: z
    .string({ message: 'Password is required' })
    .min(1, { message: 'Password is required' })
    .refine(fitsInBcrypt, tooLong),
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;

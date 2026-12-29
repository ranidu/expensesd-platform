import { z } from 'zod';

export const nameSchema = (label: string, emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, { message: emptyMessage })
    .max(50, { message: `${label} can't be longer than 50 characters` })
    // Postgres can't store a NUL character in text.
    .refine((value) => !value.includes('\0'), {
      message: `${label} has a character that isn't allowed`,
    });

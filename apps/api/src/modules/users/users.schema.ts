import { z } from 'zod';
import { nameSchema } from '../../utils/name-schema';

const name = (label: string) => nameSchema(label, `${label} can't be empty`);

export const updateProfileSchema = z
  .strictObject({
    first_name: name('First name').optional(),
    last_name: name('Last name').nullable().optional(),
  })
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'Send at least one field to change',
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

import type { Response } from 'express';
import { z } from 'zod';

export const sendInvalidInput = (res: Response, error: z.ZodError) => {
  const { formErrors, fieldErrors } = z.flattenError(error);
  res.status(400).json({
    error: 'Invalid input',
    // Problems with the body as a whole, such as an unknown field.
    ...(formErrors.length ? { messages: formErrors } : {}),
    fields: fieldErrors,
  });
};

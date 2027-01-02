import type { Request, Response } from 'express';
import { sendInvalidInput } from '../../utils/send-invalid-input';
import { updateProfileSchema } from './users.schema';
import { getProfile, updateProfile } from './users.service';

export const getMe = async (_req: Request, res: Response) => {
  const user = await getProfile(res.locals['userId']);
  res.json({ user });
};

export const patchMe = async (req: Request, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    sendInvalidInput(res, parsed.error);
    return;
  }

  const user = await updateProfile(res.locals['userId'], parsed.data);
  res.json({ message: 'Profile updated', user });
};

import type { Request, Response } from 'express';
import { getProfile } from './users.service';

export const getMe = async (_req: Request, res: Response) => {
  const user = await getProfile(res.locals['userId']);
  res.json({ user });
};

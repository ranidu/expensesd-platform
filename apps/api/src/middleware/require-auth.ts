import type { RequestHandler } from 'express';
import { notLoggedIn } from '../errors/app-error';
import { verifyToken } from '../utils/token';

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1];
  const userId = token ? await verifyToken(token) : undefined;

  if (!userId) {
    throw notLoggedIn();
  }

  res.locals['userId'] = userId;
  next();
};

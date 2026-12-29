import type { Request, Response } from 'express';
import { sendInvalidInput } from '../../utils/send-invalid-input';
import { loginUserSchema, registerUserSchema } from './auth.schema';
import { loginUser, registerUser } from './auth.service';
import type { UserResponse } from './auth.types';

type RegisterResponse = {
  error?: string;
  message?: string;
  user?: UserResponse;
};

export const postUserRegister = async (
  req: Request,
  res: Response<RegisterResponse>,
) => {
  const parsed = registerUserSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    sendInvalidInput(res, parsed.error);
    return;
  }

  const user = await registerUser(parsed.data);
  res.status(201).json({ message: 'User created successfully', user });
};

export const userLogout = (_req: Request, res: Response) => {
  res.status(204).end();
};

export const userLogin = async (req: Request, res: Response) => {
  const parsed = loginUserSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    sendInvalidInput(res, parsed.error);
    return;
  }

  const user = await loginUser(parsed.data.email, parsed.data.password);
  res.json({ message: 'Login successful', user });
};

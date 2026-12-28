import { AppError } from '../../errors/app-error';
import { generateToken } from '../../utils/generateJWT';
import { comparePassword, hashPassword } from '../../utils/passwordUtils';
import { create, findByEmail } from './auth.repository';
import type { RegisterUserInput } from './auth.schema';
import type { LoginUser, UserResponse } from './auth.types';

export const registerUser = async ({
  password,
  ...input
}: RegisterUserInput): Promise<UserResponse> => {
  const email = input.email.toLowerCase();

  if (await findByEmail(email)) {
    throw new AppError('EMAIL_TAKEN', 'User already exists');
  }

  const password_hash = await hashPassword(password);
  const user = await create({ ...input, email, password_hash });
  const token = await generateToken({
    id: user.id,
    email,
    username: user.first_name,
  });

  return { ...user, token };
};

export const loginUser = async (
  email: string,
  password: string,
): Promise<LoginUser> => {
  const user = await findByEmail(email.toLowerCase());
  if (!user || !(await comparePassword(password, user.password_hash))) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const { id, first_name } = user;
  const token = await generateToken({
    id,
    email: user.email,
    username: first_name,
  });

  return { id, email: user.email, first_name, token };
};

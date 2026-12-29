import { AppError } from '../../errors/app-error';
import { signToken } from '../../utils/token';
import { comparePassword, hashPassword } from '../../utils/passwordUtils';
import { create, findByEmail } from './auth.repository';
import type { RegisterUserInput } from './auth.schema';
import type { LoginUser, UserResponse } from './auth.types';

// Compared against when no user matches, so both failures take as long.
const dummyHash = hashPassword('no-user-has-this-password');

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
  return { ...user, token: await signToken(user.id) };
};

export const loginUser = async (
  email: string,
  password: string,
): Promise<LoginUser> => {
  const user = await findByEmail(email.toLowerCase());
  const matches = await comparePassword(
    password,
    user?.password_hash ?? (await dummyHash),
  );
  if (!user || !matches) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const { id, first_name } = user;
  return { id, email: user.email, first_name, token: await signToken(id) };
};

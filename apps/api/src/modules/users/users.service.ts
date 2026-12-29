import { AppError } from '../../errors/app-error';
import { findById } from './users.repository';

export const getProfile = async (userId: string) => {
  const user = await findById(userId);

  if (!user) {
    throw new AppError('UNAUTHORIZED', 'Not logged in');
  }

  return user;
};

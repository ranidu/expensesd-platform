import { notLoggedIn } from '../../errors/app-error';
import { findById } from './users.repository';

export const getProfile = async (userId: string) => {
  const user = await findById(userId);

  if (!user) {
    throw notLoggedIn();
  }

  return user;
};

import { notLoggedIn } from '../../errors/app-error';
import { findById, updateById } from './users.repository';
import type { UpdateProfileInput } from './users.schema';

export const getProfile = async (userId: string) => {
  const user = await findById(userId);

  if (!user) {
    throw notLoggedIn();
  }

  return user;
};

export const updateProfile = async (
  userId: string,
  changes: UpdateProfileInput,
) => {
  const user = await updateById(userId, changes);

  if (!user) {
    throw notLoggedIn();
  }

  return user;
};

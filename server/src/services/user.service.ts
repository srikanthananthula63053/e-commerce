import * as userRepository from '../repositories/user.repository';
import * as refreshTokenRepository from '../repositories/refreshToken.repository';
import { AppError } from '../utils/AppError';
import { toPublicUser } from '../utils/publicUser';

export function listUsers(search?: string) {
  return userRepository.findAllPublic(search);
}

export async function setUserActive(
  actingAdminId: string,
  targetUserId: string,
  isActive: boolean,
) {
  if (actingAdminId === targetUserId && !isActive) {
    throw new AppError(400, 'CANNOT_DISABLE_SELF', 'You cannot disable your own account');
  }

  const target = await userRepository.findById(targetUserId);
  if (!target) {
    throw new AppError(404, 'USER_NOT_FOUND', 'No user with that id');
  }

  const updated = await userRepository.setActive(targetUserId, isActive);

  if (!isActive) {
    // Disabling an account should end their active sessions immediately, not just
    // block future logins.
    await refreshTokenRepository.revokeAllForUser(targetUserId);
  }

  return toPublicUser(updated);
}

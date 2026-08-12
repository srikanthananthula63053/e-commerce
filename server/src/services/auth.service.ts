import bcrypt from 'bcryptjs';
import { AppError } from '../utils/AppError';
import { toPublicUser, type PublicUser } from '../utils/publicUser';
import { generateOpaqueToken, hashToken, signAccessToken } from '../utils/tokens';
import { REFRESH_TOKEN_TTL_MS, PASSWORD_RESET_TTL_MS } from '../config/constants';
import { logger } from '../config/logger';
import * as userRepository from '../repositories/user.repository';
import * as refreshTokenRepository from '../repositories/refreshToken.repository';
import * as passwordResetTokenRepository from '../repositories/passwordResetToken.repository';
import type { RegisterInput, LoginInput, ResetPasswordInput } from '../validators/auth.validators';

const BCRYPT_COST = 12;

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

async function issueRefreshToken(userId: string): Promise<string> {
  const token = generateOpaqueToken();
  await refreshTokenRepository.create({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });
  return token;
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await userRepository.findByEmail(input.email);
  if (existing) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account with that email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
  const user = await userRepository.create({
    email: input.email,
    passwordHash,
    name: input.name,
  });

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({ sub: user.id, role: user.role }),
    issueRefreshToken(user.id),
  ]);

  return { user: toPublicUser(user), accessToken, refreshToken };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await userRepository.findByEmail(input.email);
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been disabled');
  }

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({ sub: user.id, role: user.role }),
    issueRefreshToken(user.id),
  ]);

  return { user: toPublicUser(user), accessToken, refreshToken };
}

export async function refresh(rawRefreshToken: string): Promise<AuthResult> {
  const tokenHash = hashToken(rawRefreshToken);
  const record = await refreshTokenRepository.findByTokenHash(tokenHash);

  if (!record) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is not recognized');
  }

  if (record.revokedAt) {
    // A revoked token being presented again is a strong signal of token theft/replay.
    // Nuke every session for this user as a defensive measure.
    await refreshTokenRepository.revokeAllForUser(record.userId);
    logger.warn({ userId: record.userId }, 'Refresh token reuse detected — all sessions revoked');
    throw new AppError(
      401,
      'REFRESH_TOKEN_REUSE_DETECTED',
      'This session is no longer valid. Please log in again.',
    );
  }

  if (record.expiresAt.getTime() < Date.now()) {
    throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh token has expired');
  }

  const user = await userRepository.findById(record.userId);
  if (!user) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is not recognized');
  }

  if (!user.isActive) {
    // Account was disabled after this session started — kill every outstanding
    // session for them now instead of waiting for each one to individually refresh.
    await refreshTokenRepository.revokeAllForUser(user.id);
    throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been disabled');
  }

  // Rotate: revoke the used token and issue a new one.
  await refreshTokenRepository.revoke(record.id);

  const [accessToken, newRefreshToken] = await Promise.all([
    signAccessToken({ sub: user.id, role: user.role }),
    issueRefreshToken(user.id),
  ]);

  return { user: toPublicUser(user), accessToken, refreshToken: newRefreshToken };
}

export async function logout(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;

  const record = await refreshTokenRepository.findByTokenHash(hashToken(rawRefreshToken));
  if (record && !record.revokedAt) {
    await refreshTokenRepository.revoke(record.id);
  }
}

export async function me(userId: string): Promise<PublicUser> {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }
  return toPublicUser(user);
}

const GENERIC_RESET_MESSAGE = 'If an account with that email exists, a reset link has been sent.';

export async function forgotPassword(email: string): Promise<{ message: string }> {
  const user = await userRepository.findByEmail(email);

  if (user) {
    const token = generateOpaqueToken();
    await passwordResetTokenRepository.create({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    });

    // No email service is configured yet — log the token so it's usable in local dev.
    // The API response never reveals whether the account exists, regardless.
    logger.info({ email: user.email, token }, 'Password reset token generated (dev-only log)');
  }

  return { message: GENERIC_RESET_MESSAGE };
}

export async function resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
  const tokenHash = hashToken(input.token);
  const record = await passwordResetTokenRepository.findByTokenHash(tokenHash);

  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
  await userRepository.updatePasswordHash(record.userId, passwordHash);
  await passwordResetTokenRepository.markUsed(record.id);
  // Force re-login everywhere — a password reset should invalidate existing sessions.
  await refreshTokenRepository.revokeAllForUser(record.userId);

  return { message: 'Password has been reset. Please log in again.' };
}

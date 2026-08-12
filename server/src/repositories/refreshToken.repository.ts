import { prisma } from '../config/prisma';
import type { RefreshTokenModel } from '../generated/prisma/models';

export interface CreateRefreshTokenInput {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export function create(data: CreateRefreshTokenInput): Promise<RefreshTokenModel> {
  return prisma.refreshToken.create({ data });
}

export function findByTokenHash(tokenHash: string): Promise<RefreshTokenModel | null> {
  return prisma.refreshToken.findUnique({ where: { tokenHash } });
}

export function revoke(id: string): Promise<RefreshTokenModel> {
  return prisma.refreshToken.update({ where: { id }, data: { revokedAt: new Date() } });
}

export function revokeAllForUser(userId: string): Promise<{ count: number }> {
  return prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

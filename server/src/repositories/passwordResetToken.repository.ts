import { prisma } from '../config/prisma';
import type { PasswordResetTokenModel } from '../generated/prisma/models';

export interface CreatePasswordResetTokenInput {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export function create(data: CreatePasswordResetTokenInput): Promise<PasswordResetTokenModel> {
  return prisma.passwordResetToken.create({ data });
}

export function findByTokenHash(tokenHash: string): Promise<PasswordResetTokenModel | null> {
  return prisma.passwordResetToken.findUnique({ where: { tokenHash } });
}

export function markUsed(id: string): Promise<PasswordResetTokenModel> {
  return prisma.passwordResetToken.update({ where: { id }, data: { usedAt: new Date() } });
}

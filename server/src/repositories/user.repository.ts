import { prisma } from '../config/prisma';
import type { UserModel } from '../generated/prisma/models';
import type { Role } from '../generated/prisma/enums';

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  name: string;
  role?: Role;
}

export function findByEmail(email: string): Promise<UserModel | null> {
  return prisma.user.findUnique({ where: { email } });
}

export function findById(id: string): Promise<UserModel | null> {
  return prisma.user.findUnique({ where: { id } });
}

export function create(data: CreateUserInput): Promise<UserModel> {
  return prisma.user.create({ data });
}

export function updatePasswordHash(id: string, passwordHash: string): Promise<UserModel> {
  return prisma.user.update({ where: { id }, data: { passwordHash } });
}

export function setActive(id: string, isActive: boolean): Promise<UserModel> {
  return prisma.user.update({ where: { id }, data: { isActive } });
}

const publicSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export function findAllPublic(search?: string) {
  return prisma.user.findMany({
    where: search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { name: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : undefined,
    select: publicSelect,
    orderBy: { createdAt: 'desc' },
  });
}

export function countCustomers(): Promise<number> {
  return prisma.user.count({ where: { role: 'CUSTOMER' } });
}

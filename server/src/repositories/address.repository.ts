import { prisma } from '../config/prisma';
import type { AddressModel } from '../generated/prisma/models';

export function findByUser(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
}

export function findById(id: string): Promise<AddressModel | null> {
  return prisma.address.findUnique({ where: { id } });
}

export interface AddressData {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export async function create(userId: string, data: AddressData): Promise<AddressModel> {
  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }
    return tx.address.create({ data: { ...data, userId } });
  });
}

export async function update(
  userId: string,
  id: string,
  data: Partial<AddressData>,
): Promise<AddressModel> {
  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }
    return tx.address.update({ where: { id }, data });
  });
}

export function remove(id: string): Promise<AddressModel> {
  return prisma.address.delete({ where: { id } });
}

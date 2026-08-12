import { prisma } from '../config/prisma';
import type { PaymentModel } from '../generated/prisma/models';
import type { PaymentStatus } from '../generated/prisma/enums';

export function findByOrderId(orderId: string): Promise<PaymentModel | null> {
  return prisma.payment.findUnique({ where: { orderId } });
}

export interface CreatePaymentData {
  orderId: string;
  provider: string;
  providerRef: string;
  status: PaymentStatus;
  amount: number;
}

export function create(data: CreatePaymentData): Promise<PaymentModel> {
  return prisma.payment.create({ data });
}

export function updateStatusAndRef(
  id: string,
  status: PaymentStatus,
  providerRef?: string,
): Promise<PaymentModel> {
  return prisma.payment.update({
    where: { id },
    data: { status, ...(providerRef ? { providerRef } : {}) },
  });
}

import { Prisma } from '../generated/prisma/client';
import { prisma } from '../config/prisma';

const REVENUE_STATUSES = Prisma.sql`('PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED')`;
const LOW_STOCK_THRESHOLD = 10;

export async function getTotalRevenue(): Promise<number> {
  const result = await prisma.order.aggregate({
    where: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } },
    _sum: { total: true },
  });
  return Number(result._sum.total ?? 0);
}

export function countOrders(): Promise<number> {
  return prisma.order.count();
}

export function countCustomers(): Promise<number> {
  return prisma.user.count({ where: { role: 'CUSTOMER' } });
}

export function findLowStockProducts(limit = 10) {
  return prisma.product.findMany({
    where: { isActive: true, stock: { lt: LOW_STOCK_THRESHOLD } },
    orderBy: { stock: 'asc' },
    take: limit,
    select: { id: true, name: true, slug: true, stock: true, sku: true },
  });
}

export function findRecentOrders(limit = 5) {
  return prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export interface SalesByDay {
  date: string;
  revenue: number;
}

export async function getSalesByDay(days = 30): Promise<SalesByDay[]> {
  const rows = await prisma.$queryRaw<{ date: string; revenue: string }[]>(Prisma.sql`
    SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS date,
           SUM("total")::text AS revenue
    FROM "Order"
    WHERE "status" IN ${REVENUE_STATUSES}
      AND "createdAt" >= now() - (${days} || ' days')::interval
    GROUP BY 1
    ORDER BY 1
  `);
  return rows.map((r) => ({ date: r.date, revenue: Number(r.revenue) }));
}

export interface TopProduct {
  productName: string;
  unitsSold: number;
  revenue: number;
}

export async function getTopProducts(limit = 5): Promise<TopProduct[]> {
  const rows = await prisma.$queryRaw<
    { productName: string; unitsSold: bigint; revenue: string }[]
  >(
    Prisma.sql`
      SELECT oi."productName" AS "productName",
             SUM(oi."quantity")::bigint AS "unitsSold",
             SUM(oi."unitPrice" * oi."quantity")::text AS revenue
      FROM "OrderItem" oi
      JOIN "Order" o ON o.id = oi."orderId"
      WHERE o.status IN ${REVENUE_STATUSES}
      GROUP BY oi."productName"
      ORDER BY SUM(oi."unitPrice" * oi."quantity") DESC
      LIMIT ${limit}
    `,
  );
  return rows.map((r) => ({
    productName: r.productName,
    unitsSold: Number(r.unitsSold),
    revenue: Number(r.revenue),
  }));
}

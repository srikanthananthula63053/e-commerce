import { api } from '../../lib/axios';

export interface StatsSummary {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  lowStockProducts: { id: string; name: string; slug: string; stock: number; sku: string }[];
  recentOrders: {
    id: string;
    status: string;
    total: string;
    createdAt: string;
    user: { id: string; name: string; email: string };
  }[];
  salesByDay: { date: string; revenue: number }[];
  topProducts: { productName: string; unitsSold: number; revenue: number }[];
}

export async function getStatsSummary(): Promise<StatsSummary> {
  const res = await api.get<{ success: true; data: StatsSummary }>('/admin/stats/summary');
  return res.data.data;
}

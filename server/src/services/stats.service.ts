import * as statsRepository from '../repositories/stats.repository';

export async function getSummary() {
  const [
    totalRevenue,
    totalOrders,
    totalCustomers,
    lowStockProducts,
    recentOrders,
    salesByDay,
    topProducts,
  ] = await Promise.all([
    statsRepository.getTotalRevenue(),
    statsRepository.countOrders(),
    statsRepository.countCustomers(),
    statsRepository.findLowStockProducts(),
    statsRepository.findRecentOrders(),
    statsRepository.getSalesByDay(30),
    statsRepository.getTopProducts(5),
  ]);

  return {
    totalRevenue,
    totalOrders,
    totalCustomers,
    lowStockProducts,
    recentOrders,
    salesByDay,
    topProducts,
  };
}

import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { useStatsSummary } from '../../features/admin/useStats';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { usePageTitle } from '../../hooks/usePageTitle';

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </Card>
  );
}

export function AdminDashboardPage() {
  usePageTitle('Admin Dashboard');
  const { data: stats, isLoading } = useStatsSummary();

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Revenue" value={`$${stats.totalRevenue.toFixed(2)}`} />
        <StatCard label="Orders" value={String(stats.totalOrders)} />
        <StatCard label="Customers" value={String(stats.totalCustomers)} />
        <StatCard label="Low stock" value={String(stats.lowStockProducts.length)} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Sales, last 30 days</h2>
          {stats.salesByDay.length === 0 ? (
            <p className="text-sm text-slate-500">No sales yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={stats.salesByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `$${Number(v).toFixed(2)}`} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0f172a"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Top products by revenue</h2>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-slate-500">No sales yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.topProducts} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="productName"
                  tick={{ fontSize: 11 }}
                  width={110}
                  tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 16)}…` : v)}
                />
                <Tooltip formatter={(v) => `$${Number(v).toFixed(2)}`} />
                <Bar dataKey="revenue" fill="#0f172a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Low stock</h2>
          {stats.lowStockProducts.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing below the stock threshold.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {stats.lowStockProducts.map((p) => (
                <li key={p.id} className="flex justify-between py-2">
                  <Link to={`/products/${p.slug}`} className="text-slate-900 hover:underline">
                    {p.name}
                  </Link>
                  <span className="text-red-600">{p.stock} left</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Recent orders</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {stats.recentOrders.map((o) => (
              <li key={o.id} className="flex justify-between py-2">
                <div>
                  <p className="text-slate-900">{o.user.name}</p>
                  <p className="text-xs text-slate-500">{o.status}</p>
                </div>
                <span className="text-slate-900">${Number(o.total).toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

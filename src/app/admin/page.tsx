import { prisma } from "../../lib/prisma";
import StatusUpdateButton from "../../components/StatusUpdateButton";
import DeleteOrderButton from "../../components/DeleteOrderButton";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import { DollarSign, PackageOpen, TrendingUp } from "lucide-react";
import { NEEDS_SHIPPING, REVENUE_STATUSES } from "../../lib/orders";

export default async function AdminDashboard() {
  // Stats cover ALL orders (the table below still shows the latest 10)
  const [orders, revenue, totalOrders, pendingOrders] = await Promise.all([
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 10
    }),
    // Revenue = money actually received (PAID / Shipped / Delivered); unpaid and failed orders excluded
    prisma.order.aggregate({ _sum: { totalAmount: true }, where: { status: { in: REVENUE_STATUSES } } }),
    prisma.order.count(),
    // Orders waiting to be shipped (paid, plus legacy "Processing")
    prisma.order.count({ where: { status: { in: NEEDS_SHIPPING } } }),
  ]);

  const totalRevenue = revenue._sum.totalAmount ?? 0;

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      <div>
        <h2 className="text-4xl font-black uppercase italic tracking-tighter text-foreground">System Overview</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-ink-950 border border-foreground/10 p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="font-mono text-[10px] text-ink-500 uppercase tracking-widest">Gross Revenue</p>
            <DollarSign className="w-5 h-5 text-accent-ink" />
          </div>
          <h3 className="text-3xl font-mono font-bold text-foreground">₹{totalRevenue.toLocaleString()}</h3>
        </div>
        <div className="bg-ink-950 border border-foreground/10 p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="font-mono text-[10px] text-ink-500 uppercase tracking-widest">Total Deployments</p>
            <TrendingUp className="w-5 h-5 text-blue-500" />
          </div>
          <h3 className="text-3xl font-mono font-bold text-foreground">{totalOrders}</h3>
        </div>
        <div className="bg-ink-950 border border-foreground/10 p-6">
          <div className="flex justify-between items-start mb-4">
            <p className="font-mono text-[10px] text-ink-500 uppercase tracking-widest">Awaiting Action</p>
            <PackageOpen className="w-5 h-5 text-orange-500" />
          </div>
          <h3 className="text-3xl font-mono font-bold text-foreground">{pendingOrders}</h3>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-black uppercase tracking-widest text-foreground mb-4 border-b border-foreground/10 pb-4">Recent Logistics Stream</h3>
        <div className="bg-ink-950 border border-foreground/10 overflow-x-auto">
          <table className="w-full text-left text-sm font-mono whitespace-nowrap">
            <thead className="bg-void text-ink-500 border-b border-foreground/10 text-[10px] uppercase tracking-widest">
              <tr>
                <th className="p-4">Order Ref</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Value</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/5">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-foreground/[0.03] transition-colors group">
                  <td className="p-4 text-ink-500 text-[10px]">{order.id.substring(0, 8)}...</td>
                  <td className="p-4 text-foreground uppercase text-xs font-bold">{order.customerName}</td>
                  <td className="p-4 text-accent-ink font-bold">₹{order.totalAmount.toFixed(2)}</td>
                  <td className="p-4">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="p-4 flex items-center justify-end gap-3 opacity-50 group-hover:opacity-100">
                    <StatusUpdateButton orderId={order.id} currentStatus={order.status} />
                    <DeleteOrderButton orderId={order.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
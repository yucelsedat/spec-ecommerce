import Link from "next/link";
import type { AdminOrderSummaryDTO } from "@/services/order.service";
import { Badge } from "@/components/ui/Badge";

interface AdminOrderTableProps {
  orders: AdminOrderSummaryDTO[];
}

export function AdminOrderTable({ orders }: AdminOrderTableProps) {
  function getStatusBadge(status: string) {
    if (status === "DELIVERED") return <Badge label={status} variant="success" />;
    if (status === "CANCELLED") return <Badge label={status} variant="error" />;
    if (status === "PLACED") return <Badge label={status} variant="neutral" />;
    // SHIPPED — brand inline (brand is not a Badge variant)
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-brand-100 text-brand-700">
        {status}
      </span>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 py-16 text-center text-neutral-500">
        <p>No orders yet.</p>
        <p className="mt-1 text-sm">Place a test order via the storefront to see it here.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-neutral-200">
        <thead className="bg-neutral-50">
          <tr>
            {["Order ID", "Customer", "Items", "Total", "Status", "Date"].map((h) => (
              <th
                key={h}
                className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-neutral-500"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 bg-white">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-neutral-50">
              <td className="px-6 py-4 text-sm font-medium text-brand-600">
                <Link href={`/admin/orders/${order.id}`}>
                  {order.id.slice(0, 8)}…
                </Link>
              </td>
              <td className="px-6 py-4 text-sm text-neutral-700">{order.userEmail}</td>
              <td className="px-6 py-4 text-sm text-neutral-700">{order.itemCount}</td>
              <td className="px-6 py-4 text-sm text-neutral-700">${order.totalAmount}</td>
              <td className="px-6 py-4">
                {getStatusBadge(order.status)}
              </td>
              <td className="px-6 py-4 text-sm text-neutral-500">
                {new Date(order.placedAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

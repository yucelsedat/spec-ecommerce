import Link from "next/link";
import type { OrderSummaryDTO } from "@/lib/validation/order.schemas";

interface OrderHistoryProps {
  orders: OrderSummaryDTO[];
}

export function OrderHistory({ orders }: OrderHistoryProps) {
  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 py-16 text-center text-gray-500">
        <p className="text-lg font-medium">No orders yet</p>
        <p className="mt-1 text-sm">
          <Link href="/" className="text-blue-600 hover:underline">
            Browse products
          </Link>{" "}
          to place your first order.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Order
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Date
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Items
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Total
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Status
            </th>
            <th className="relative px-6 py-3">
              <span className="sr-only">View</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 text-xs font-mono text-gray-600">
                {order.id.slice(0, 8)}…
              </td>
              <td className="px-6 py-4 text-sm text-gray-700">
                {new Date(order.placedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </td>
              <td className="px-6 py-4 text-sm text-gray-700">{order.itemCount}</td>
              <td className="px-6 py-4 text-sm font-medium text-gray-900">
                ${order.totalAmount}
              </td>
              <td className="px-6 py-4">
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                  {order.status}
                </span>
              </td>
              <td className="px-6 py-4 text-right">
                <Link
                  href={`/orders/${order.id}`}
                  className="text-sm font-medium text-blue-600 hover:text-blue-800"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

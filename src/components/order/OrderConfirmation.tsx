import Link from "next/link";
import type { OrderConfirmationDTO } from "@/lib/validation/order.schemas";

interface OrderConfirmationProps {
  order: OrderConfirmationDTO;
}

export function OrderConfirmation({ order }: OrderConfirmationProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      {/* Header */}
      <div className="border-b border-gray-200 px-6 py-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Order Confirmed</h2>
            <p className="mt-1 text-sm text-gray-500">
              Reference:{" "}
              <span className="font-mono text-gray-800">{order.id}</span>
            </p>
          </div>
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
            {order.status}
          </span>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          Placed on{" "}
          {new Date(order.placedAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>

      {/* Items */}
      <div className="divide-y divide-gray-100 px-6">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center justify-between py-4">
            <div>
              <p className="text-sm font-medium text-gray-900">{item.snapshotName}</p>
              <p className="text-xs text-gray-500">
                ${item.snapshotPrice} × {item.quantity}
              </p>
            </div>
            <span className="text-sm font-medium text-gray-900">${item.subtotal}</span>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="border-t border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <span className="text-base font-medium text-gray-900">Total</span>
          <span className="text-xl font-bold text-gray-900">${order.totalAmount}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-gray-200 px-6 py-4 flex gap-3">
        <Link
          href="/orders"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          View all orders
        </Link>
        <Link
          href="/"
          className="text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

import { notFound, redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getOrderByIdAdmin, OrderNotFoundError } from "@/services/order.service";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({ params }: PageProps) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user || session.user.role !== "ADMIN") redirect("/auth/login");

  const { id } = await params;

  let order;
  try {
    order = await getOrderByIdAdmin(id);
  } catch (err) {
    if (err instanceof OrderNotFoundError) notFound();
    throw err;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Order Detail</h1>
        <p className="mt-1 text-sm text-gray-500">{order.id}</p>
      </div>

      {/* Status update */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
          Update Status
        </h2>
        <OrderStatusForm orderId={order.id} currentStatus={order.status} />
      </div>

      {/* Order items */}
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-sm font-semibold text-gray-900">
            Items — Total: ${order.totalAmount}
          </h2>
        </div>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {["Product", "Unit Price", "Qty", "Subtotal"].map((h) => (
                <th
                  key={h}
                  className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{item.snapshotName}</td>
                <td className="px-6 py-4 text-sm text-gray-700">${item.snapshotPrice}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{item.quantity}</td>
                <td className="px-6 py-4 text-sm text-gray-700">${item.subtotal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getAllOrders } from "@/services/order.service";
import { AdminOrderTable } from "@/components/admin/AdminOrderTable";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user || session.user.role !== "ADMIN") redirect("/auth/login");

  const orders = await getAllOrders();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
      <AdminOrderTable orders={orders} />
    </div>
  );
}

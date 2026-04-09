import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { redirect } from "next/navigation";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getOrdersByUser } from "@/services/order.service";
import { OrderHistory } from "@/components/order/OrderHistory";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) redirect("/auth/login?redirect=/orders");

  const orders = await getOrdersByUser(session.user.id);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">My Orders</h1>
      <OrderHistory orders={orders} />
    </div>
  );
}

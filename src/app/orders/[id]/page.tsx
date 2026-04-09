import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { redirect, notFound } from "next/navigation";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getOrderById, OrderNotFoundError } from "@/services/order.service";
import { OrderConfirmation } from "@/components/order/OrderConfirmation";
import { CancelOrderButton } from "@/components/order/CancelOrderButton";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params }: PageProps) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) redirect("/auth/login");

  const { id } = await params;

  let order;
  try {
    order = await getOrderById(session.user.id, id);
  } catch (err) {
    if (err instanceof OrderNotFoundError) notFound();
    throw err;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <OrderConfirmation order={order} />
      {order.status === "PLACED" && (
        <div className="mt-4">
          <CancelOrderButton orderId={order.id} />
        </div>
      )}
    </div>
  );
}

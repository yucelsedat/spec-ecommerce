import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { z } from "zod";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getOrderById, cancelOrder, OrderNotFoundError, OrderNotCancellableError } from "@/services/order.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const CancelOrderSchema = z.object({ status: z.literal("CANCELLED") });

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body: unknown = await request.json();
  const parsed = CancelOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const order = await cancelOrder(session.user.id, id);
    return NextResponse.json(order);
  } catch (err) {
    if (err instanceof OrderNotFoundError) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (err instanceof OrderNotCancellableError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const order = await getOrderById(session.user.id, id);
    return NextResponse.json(order);
  } catch (err) {
    if (err instanceof OrderNotFoundError) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    throw err;
  }
}

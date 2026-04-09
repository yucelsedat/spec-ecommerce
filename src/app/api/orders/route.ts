import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import {
  placeOrder,
  getOrdersByUser,
  EmptyCartError,
  InsufficientStockError,
} from "@/services/order.service";

export async function GET() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await getOrdersByUser(session.user.id);
  return NextResponse.json(orders);
}

export async function POST() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const order = await placeOrder(session.user.id);
    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof EmptyCartError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof InsufficientStockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}

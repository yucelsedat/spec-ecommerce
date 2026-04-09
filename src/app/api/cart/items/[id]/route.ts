import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { UpdateCartItemSchema } from "@/lib/validation/cart.schemas";
import { removeItem, updateItemQuantity, CartItemNotFoundError, OutOfStockError } from "@/services/cart.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body: unknown = await request.json();
  const parsed = UpdateCartItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const cart = await updateItemQuantity(session.user.id, id, parsed.data.quantity);
    return NextResponse.json(cart);
  } catch (err) {
    if (err instanceof CartItemNotFoundError) {
      return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
    }
    if (err instanceof OutOfStockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const cart = await removeItem(session.user.id, id);
    return NextResponse.json(cart);
  } catch (err) {
    if (err instanceof CartItemNotFoundError) {
      return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
    }
    throw err;
  }
}

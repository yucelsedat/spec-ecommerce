import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { AddCartItemSchema } from "@/lib/validation/cart.schemas";
import { addItem, OutOfStockError, ProductNotFoundError } from "@/services/cart.service";

export async function POST(request: NextRequest) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json();
  const result = AddCartItemSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ errors: result.error.flatten() }, { status: 400 });
  }

  try {
    const cart = await addItem(session.user.id, result.data);
    return NextResponse.json(cart, { status: 201 });
  } catch (err) {
    if (err instanceof ProductNotFoundError) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (err instanceof OutOfStockError) {
      return NextResponse.json({ error: (err as Error).message }, { status: 400 });
    }
    throw err;
  }
}

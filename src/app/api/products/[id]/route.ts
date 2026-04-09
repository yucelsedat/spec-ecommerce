import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { UpdateProductSchema } from "@/lib/validation/product.schemas";
import {
  getById,
  update,
  softDelete,
  ProductNotFoundError,
  ForbiddenError,
} from "@/services/product.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/products/:id — public
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  try {
    const product = await getById(id);
    return NextResponse.json(product);
  } catch (err) {
    if (err instanceof ProductNotFoundError) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    throw err;
  }
}

// PUT /api/products/:id — admin only
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);

  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body: unknown = await request.json();
  const result = UpdateProductSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { errors: result.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const product = await update(session.user.role, id, result.data);
    return NextResponse.json(product);
  } catch (err) {
    if (err instanceof ProductNotFoundError) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    throw err;
  }
}

// DELETE /api/products/:id — admin only
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);

  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await softDelete(session.user.role, id);
    return NextResponse.json({ message: "Product deleted" });
  } catch (err) {
    if (err instanceof ProductNotFoundError) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    throw err;
  }
}

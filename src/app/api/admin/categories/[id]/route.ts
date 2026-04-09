import { NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { UpdateCategorySchema } from "@/lib/validation/category.schemas";
import * as categoryService from "@/services/category.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;

  try {
    const category = await categoryService.getById(id);
    return NextResponse.json(category);
  } catch (e) {
    if (e instanceof categoryService.CategoryNotFoundError) {
      return NextResponse.json({ error: e.message }, { status: 404 });
    }
    throw e;
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  const { id } = await params;

  const session = await getIronSession<AppSession>(
    await cookies(),
    sessionOptions
  );

  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body: unknown = await request.json();
  const parsed = UpdateCategorySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const category = await categoryService.update(session.user.role, id, parsed.data);
    return NextResponse.json(category);
  } catch (e) {
    if (e instanceof categoryService.CategoryNotFoundError) {
      return NextResponse.json({ error: e.message }, { status: 404 });
    }
    if (e instanceof categoryService.CategorySlugConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params;

  const session = await getIronSession<AppSession>(
    await cookies(),
    sessionOptions
  );

  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await categoryService.hardDelete(session.user.role, id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof categoryService.CategoryNotFoundError) {
      return NextResponse.json({ error: e.message }, { status: 404 });
    }
    throw e;
  }
}

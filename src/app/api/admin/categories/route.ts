import { NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { CreateCategorySchema } from "@/lib/validation/category.schemas";
import * as categoryService from "@/services/category.service";

export async function GET() {
  const categories = await categoryService.listAll();
  return NextResponse.json(categories);
}

export async function POST(request: Request) {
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
  const parsed = CreateCategorySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const category = await categoryService.create(session.user.role, parsed.data);
    return NextResponse.json(category, { status: 201 });
  } catch (e) {
    if (e instanceof categoryService.CategorySlugConflictError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }
}

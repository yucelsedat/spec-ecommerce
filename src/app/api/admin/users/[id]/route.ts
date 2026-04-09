import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { UserRoleUpdateSchema } from "@/lib/validation/admin.schemas";
import {
  updateUserRole,
  UserNotFoundError,
  SelfRoleChangeError,
} from "@/services/user.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);

  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body: unknown = await request.json();
  const result = UserRoleUpdateSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ errors: result.error.flatten() }, { status: 400 });
  }

  try {
    const user = await updateUserRole(session.user.id, id, result.data.role);
    return NextResponse.json(user);
  } catch (err) {
    if (err instanceof SelfRoleChangeError) {
      return NextResponse.json({ error: "Cannot change your own role" }, { status: 400 });
    }
    if (err instanceof UserNotFoundError) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    throw err;
  }
}

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { ChangePasswordSchema } from "@/lib/validation/user.schemas";
import { changePassword, WrongCurrentPasswordError, SamePasswordError } from "@/services/user.service";

export async function PATCH(request: NextRequest) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json();
  const parsed = ChangePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await changePassword(session.user.id, parsed.data);
    return NextResponse.json({ message: "Password updated successfully" });
  } catch (err) {
    if (err instanceof WrongCurrentPasswordError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof SamePasswordError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
}

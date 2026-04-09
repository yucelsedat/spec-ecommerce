import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { UpdateProfileSchema } from "@/lib/validation/user.schemas";
import { getMe, updateProfile, UserNotFoundError } from "@/services/user.service";

export async function GET() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const profile = await getMe(session.user.id);
    return NextResponse.json(profile);
  } catch (err) {
    if (err instanceof UserNotFoundError) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    throw err;
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  if (!session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json();
  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const profile = await updateProfile(session.user.id, parsed.data);
  return NextResponse.json(profile);
}

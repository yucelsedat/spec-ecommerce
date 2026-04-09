import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { RegisterSchema } from "@/lib/validation/auth.schemas";
import { register, EmailAlreadyTakenError } from "@/services/auth.service";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { checkRateLimit, getRateLimitHeaders, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  if (!checkRateLimit(ip, "auth:register", 5, 60_000)) {
    const headers = getRateLimitHeaders(ip, "auth:register", 5, 60_000);
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers }
    );
  }

  const body: unknown = await request.json();
  const result = RegisterSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ errors: result.error.flatten() }, { status: 400 });
  }

  try {
    const user = await register(result.data);
    const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
    session.user = { id: user.id, email: user.email, role: user.role as "CUSTOMER" | "ADMIN" };
    await session.save();

    return NextResponse.json({ id: user.id, email: user.email, role: user.role }, { status: 201 });
  } catch (err) {
    if (err instanceof EmailAlreadyTakenError) {
      return NextResponse.json(
        { errors: { fieldErrors: { email: ["This email is already registered"] } } },
        { status: 409 }
      );
    }
    throw err;
  }
}

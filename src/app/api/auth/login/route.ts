import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { LoginSchema } from "@/lib/validation/auth.schemas";
import { login, InvalidCredentialsError } from "@/services/auth.service";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { checkRateLimit, getRateLimitHeaders, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  if (!checkRateLimit(ip, "auth:login", 10, 60_000)) {
    const headers = getRateLimitHeaders(ip, "auth:login", 10, 60_000);
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers }
    );
  }

  const body: unknown = await request.json();
  const result = LoginSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ errors: result.error.flatten() }, { status: 400 });
  }

  try {
    const user = await login(result.data);
    const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
    session.user = { id: user.id, email: user.email, role: user.role as "CUSTOMER" | "ADMIN" };
    await session.save();

    return NextResponse.json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    if (err instanceof InvalidCredentialsError) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }
    throw err;
  }
}

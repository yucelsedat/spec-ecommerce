import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { search } from "@/services/search.service";
import { checkRateLimit, getRateLimitHeaders, getClientIp } from "@/lib/rate-limit";

const querySchema = z.string().min(1);

export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  if (!checkRateLimit(ip, "search", 30, 60_000)) {
    const headers = getRateLimitHeaders(ip, "search", 30, 60_000);
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers }
    );
  }

  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q");

  const parsed = querySchema.safeParse(q);
  if (!parsed.success) {
    return NextResponse.json({ error: "Query param 'q' is required" }, { status: 400 });
  }

  const results = await search(parsed.data);
  return NextResponse.json(results);
}

import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";

// Routes that require any authenticated user
const PROTECTED_ROUTES = ["/cart", "/checkout", "/orders", "/profile", "/settings"];

// Routes that require ADMIN role
const ADMIN_ROUTES = ["/admin"];

// API mutation methods that require ADMIN for product routes
const ADMIN_API_PRODUCT_METHODS = ["POST", "PUT", "DELETE"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { method } = request;

  // ── Nonce + Content-Security-Policy ───────────────────────────────────────
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    isDev
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
      : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const session = await getIronSession<AppSession>(
    request,
    NextResponse.next({ request: { headers: requestHeaders } }),
    sessionOptions
  );
  const user = session.user;

  // Build the base response with nonce header forwarded to the app
  function makeResponse(base: NextResponse): NextResponse {
    base.headers.set("Content-Security-Policy", csp);
    return base;
  }

  // ── Admin page routes ──────────────────────────────────────────────────────
  if (ADMIN_ROUTES.some((r) => pathname.startsWith(r))) {
    if (!user) {
      return makeResponse(NextResponse.redirect(new URL("/auth/login", request.url)));
    }
    if (user.role !== "ADMIN") {
      return makeResponse(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    }
  }

  // ── Protected customer routes ──────────────────────────────────────────────
  if (PROTECTED_ROUTES.some((r) => pathname.startsWith(r))) {
    if (!user) {
      return makeResponse(NextResponse.redirect(new URL("/auth/login", request.url)));
    }
  }

  // ── Protected API routes ───────────────────────────────────────────────────
  if (pathname.startsWith("/api/cart") || pathname.startsWith("/api/orders")) {
    if (!user) {
      return makeResponse(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
    }
  }

  // ── Admin-only API product mutations (POST/PUT/DELETE on /api/products) ───
  if (
    pathname.startsWith("/api/products") &&
    ADMIN_API_PRODUCT_METHODS.includes(method)
  ) {
    if (!user) {
      return makeResponse(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
    }
    if (user.role !== "ADMIN") {
      return makeResponse(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    }
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)",
  ],
};

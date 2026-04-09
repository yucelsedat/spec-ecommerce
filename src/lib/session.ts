import { SessionOptions } from "iron-session";

const secret = process.env.SESSION_SECRET;
if (!secret) {
  throw new Error("SESSION_SECRET environment variable is required");
}
if (secret.length < 32) {
  throw new Error("SESSION_SECRET must be at least 32 characters");
}

export interface SessionUser {
  id: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

export interface AppSession {
  user?: SessionUser;
}

export const sessionOptions: SessionOptions = {
  password: secret,
  cookieName: process.env.SESSION_COOKIE_NAME ?? "ecommerce-session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  },
};

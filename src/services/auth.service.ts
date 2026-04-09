import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { RegisterInput, LoginInput } from "@/lib/validation/auth.schemas";

export interface SafeUser {
  id: string;
  email: string;
  role: string;
}

export class EmailAlreadyTakenError extends Error {
  constructor(email: string) {
    super(`Email already in use: ${email}`);
    this.name = "EmailAlreadyTakenError";
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password");
    this.name = "InvalidCredentialsError";
  }
}

export async function register(data: RegisterInput): Promise<SafeUser> {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new EmailAlreadyTakenError(data.email);

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: { email: data.email, passwordHash },
    select: { id: true, email: true, role: true },
  });

  return user;
}

export async function login(data: LoginInput): Promise<SafeUser> {
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user) throw new InvalidCredentialsError();

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) throw new InvalidCredentialsError();

  return { id: user.id, email: user.email, role: user.role };
}

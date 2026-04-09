import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { UpdateProfileInput, ChangePasswordInput } from "@/lib/validation/user.schemas";

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface UserProfileDTO {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  createdAt: string;
}

export interface AdminUserDTO {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  orderCount: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedUsersDTO {
  users: AdminUserDTO[];
  meta: PaginationMeta;
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export class UserNotFoundError extends Error {
  constructor() {
    super("User not found");
    this.name = "UserNotFoundError";
  }
}

export class WrongCurrentPasswordError extends Error {
  constructor() {
    super("Current password is incorrect");
    this.name = "WrongCurrentPasswordError";
  }
}

export class SamePasswordError extends Error {
  constructor() {
    super("New password must differ from current password");
    this.name = "SamePasswordError";
  }
}

export class SelfRoleChangeError extends Error {
  constructor() {
    super("Cannot change your own role");
    this.name = "SelfRoleChangeError";
  }
}

// ─── getMe ────────────────────────────────────────────────────────────────────

export async function getMe(userId: string): Promise<UserProfileDTO> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true },
  });
  if (!user) throw new UserNotFoundError();
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

// ─── updateProfile ────────────────────────────────────────────────────────────

export async function updateProfile(userId: string, data: UpdateProfileInput): Promise<UserProfileDTO> {
  const firstName = data.firstName !== undefined
    ? (data.firstName?.trim() || null)
    : undefined;
  const lastName = data.lastName !== undefined
    ? (data.lastName?.trim() || null)
    : undefined;

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(firstName !== undefined && { firstName }),
      ...(lastName !== undefined && { lastName }),
    },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true },
  });

  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

// ─── changePassword ───────────────────────────────────────────────────────────

export async function changePassword(userId: string, data: ChangePasswordInput): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new UserNotFoundError();

  const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!valid) throw new WrongCurrentPasswordError();

  if (data.currentPassword === data.newPassword) throw new SamePasswordError();

  const passwordHash = await bcrypt.hash(data.newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

// ─── getAllUsers ──────────────────────────────────────────────────────────────

export async function getAllUsers(
  page: number = 1,
  limit: number = 20
): Promise<PaginatedUsersDTO> {
  const clampedPage = Math.max(1, page);
  const clampedLimit = Math.min(100, Math.max(1, limit));
  const skip = (clampedPage - 1) * clampedLimit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      skip,
      take: clampedLimit,
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.count(),
  ]);

  return {
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt.toISOString(),
      orderCount: u._count.orders,
    })),
    meta: {
      total,
      page: clampedPage,
      limit: clampedLimit,
      totalPages: Math.ceil(total / clampedLimit),
    },
  };
}

// ─── updateUserRole ───────────────────────────────────────────────────────────

export async function updateUserRole(
  requestingUserId: string,
  targetUserId: string,
  role: string
): Promise<AdminUserDTO> {
  if (requestingUserId === targetUserId) throw new SelfRoleChangeError();

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
  });
  if (!existing) throw new UserNotFoundError();

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { role },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
  });

  return {
    id: updated.id,
    email: updated.email,
    role: updated.role,
    createdAt: updated.createdAt.toISOString(),
    orderCount: updated._count.orders,
  };
}

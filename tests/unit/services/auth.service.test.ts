import * as authService from "@/services/auth.service";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

jest.mock("bcryptjs", () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── US1: register ────────────────────────────────────────────────────────────

describe("authService.register", () => {
  it("creates a new user and returns safe user (no passwordHash)", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (mockBcrypt.hash as jest.Mock).mockResolvedValue("hashed-pw");
    (mockPrisma.user.create as jest.Mock).mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      role: "CUSTOMER",
    });

    const result = await authService.register({
      email: "test@example.com",
      password: "password123",
    });

    expect(result).toEqual({ id: "user-1", email: "test@example.com", role: "CUSTOMER" });
    expect(result).not.toHaveProperty("passwordHash");
    expect(mockBcrypt.hash).toHaveBeenCalledWith("password123", 12);
  });

  it("throws EmailAlreadyTakenError when email is already registered", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "existing",
      email: "taken@example.com",
    });

    await expect(
      authService.register({ email: "taken@example.com", password: "password123" })
    ).rejects.toThrow(authService.EmailAlreadyTakenError);
  });
});

// ─── US1: login ───────────────────────────────────────────────────────────────

describe("authService.login", () => {
  it("returns safe user on valid credentials", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      role: "CUSTOMER",
      passwordHash: "hashed-pw",
    });
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await authService.login({
      email: "test@example.com",
      password: "password123",
    });

    expect(result).toEqual({ id: "user-1", email: "test@example.com", role: "CUSTOMER" });
    expect(result).not.toHaveProperty("passwordHash");
  });

  it("throws InvalidCredentialsError when user does not exist", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      authService.login({ email: "nobody@example.com", password: "anything" })
    ).rejects.toThrow(authService.InvalidCredentialsError);
  });

  it("throws InvalidCredentialsError when password is wrong", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      role: "CUSTOMER",
      passwordHash: "hashed-pw",
    });
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      authService.login({ email: "test@example.com", password: "wrong-password" })
    ).rejects.toThrow(authService.InvalidCredentialsError);
  });

  it("uses a generic error message (does not reveal which field was wrong)", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      authService.login({ email: "x@example.com", password: "pw" })
    ).rejects.toThrow("Invalid email or password");
  });
});

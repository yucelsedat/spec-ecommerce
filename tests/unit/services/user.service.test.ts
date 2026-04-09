import * as userService from "@/services/user.service";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock("bcryptjs", () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

beforeEach(() => {
  jest.clearAllMocks();
});

const fakeUser = {
  id: "user-1",
  email: "test@example.com",
  firstName: "Ali",
  lastName: "Yılmaz",
  role: "CUSTOMER",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  passwordHash: "hashed-pw",
};

// ─── getMe ────────────────────────────────────────────────────────────────────

describe("userService.getMe", () => {
  it("returns UserProfileDTO when user exists", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(fakeUser);

    const result = await userService.getMe("user-1");

    expect(result).toEqual({
      id: "user-1",
      email: "test@example.com",
      firstName: "Ali",
      lastName: "Yılmaz",
      role: "CUSTOMER",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(result).not.toHaveProperty("passwordHash");
  });

  it("returns null firstName/lastName when not set", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...fakeUser,
      firstName: null,
      lastName: null,
    });

    const result = await userService.getMe("user-1");
    expect(result.firstName).toBeNull();
    expect(result.lastName).toBeNull();
  });

  it("throws UserNotFoundError when user does not exist", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(userService.getMe("nonexistent")).rejects.toThrow(
      userService.UserNotFoundError
    );
  });
});

// ─── updateProfile ────────────────────────────────────────────────────────────

describe("userService.updateProfile", () => {
  it("updates firstName and lastName and returns DTO", async () => {
    (mockPrisma.user.update as jest.Mock).mockResolvedValue({
      ...fakeUser,
      firstName: "Mehmet",
      lastName: "Demir",
    });

    const result = await userService.updateProfile("user-1", {
      firstName: "Mehmet",
      lastName: "Demir",
    });

    expect(result.firstName).toBe("Mehmet");
    expect(result.lastName).toBe("Demir");
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user-1" },
      })
    );
  });

  it("trims whitespace and stores null for blank string", async () => {
    (mockPrisma.user.update as jest.Mock).mockResolvedValue({
      ...fakeUser,
      firstName: null,
      lastName: null,
    });

    await userService.updateProfile("user-1", { firstName: "   ", lastName: "" });

    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ firstName: null, lastName: null }),
      })
    );
  });
});

// ─── changePassword ───────────────────────────────────────────────────────────

describe("userService.changePassword", () => {
  it("updates password hash on success", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(fakeUser);
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);
    (mockBcrypt.hash as jest.Mock).mockResolvedValue("new-hashed-pw");
    (mockPrisma.user.update as jest.Mock).mockResolvedValue(fakeUser);

    await userService.changePassword("user-1", {
      currentPassword: "old-pw",
      newPassword: "new-pw-123",
      confirmPassword: "new-pw-123",
    });

    expect(mockBcrypt.hash).toHaveBeenCalledWith("new-pw-123", 12);
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { passwordHash: "new-hashed-pw" },
      })
    );
  });

  it("throws WrongCurrentPasswordError when current password is incorrect", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(fakeUser);
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      userService.changePassword("user-1", {
        currentPassword: "wrong-pw",
        newPassword: "new-pw-123",
        confirmPassword: "new-pw-123",
      })
    ).rejects.toThrow(userService.WrongCurrentPasswordError);

    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it("throws SamePasswordError when new password equals current", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(fakeUser);
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);

    await expect(
      userService.changePassword("user-1", {
        currentPassword: "same-pw",
        newPassword: "same-pw",
        confirmPassword: "same-pw",
      })
    ).rejects.toThrow(userService.SamePasswordError);

    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it("throws UserNotFoundError when user does not exist", async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      userService.changePassword("nonexistent", {
        currentPassword: "pw",
        newPassword: "new-pw-123",
        confirmPassword: "new-pw-123",
      })
    ).rejects.toThrow(userService.UserNotFoundError);
  });
});

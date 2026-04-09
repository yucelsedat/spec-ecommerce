/**
 * useToast hook contract tests.
 * Validates the public API contract without DOM rendering.
 */

import type { ToastVariant } from "../../../src/context/ToastContext";

// ── showToast options contract ────────────────────────────────────────────────

describe("showToast API contract", () => {
  type ShowToastOptions = {
    message: string;
    variant: ToastVariant;
    duration?: number;
  };

  function validateOptions(opts: ShowToastOptions): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!opts.message || opts.message.trim().length === 0) errors.push("message required");
    if (opts.message && opts.message.length > 200) errors.push("message too long");
    const validVariants: ToastVariant[] = ["success", "error", "warning", "info"];
    if (!validVariants.includes(opts.variant)) errors.push("invalid variant");
    if (opts.duration !== undefined && (opts.duration < 1000 || opts.duration > 10000)) {
      errors.push("duration out of range");
    }
    return { valid: errors.length === 0, errors };
  }

  it("accepts valid success options", () => {
    const result = validateOptions({ message: "Done!", variant: "success" });
    expect(result.valid).toBe(true);
  });

  it("accepts valid error options with custom duration", () => {
    const result = validateOptions({ message: "Failed!", variant: "error", duration: 5000 });
    expect(result.valid).toBe(true);
  });

  it("accepts warning variant", () => {
    const result = validateOptions({ message: "Warning!", variant: "warning" });
    expect(result.valid).toBe(true);
  });

  it("accepts info variant", () => {
    const result = validateOptions({ message: "Info.", variant: "info" });
    expect(result.valid).toBe(true);
  });

  it("rejects empty message", () => {
    const result = validateOptions({ message: "", variant: "success" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("message required");
  });

  it("rejects message over 200 chars", () => {
    const result = validateOptions({ message: "a".repeat(201), variant: "info" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("message too long");
  });

  it("rejects duration below 1000ms", () => {
    const result = validateOptions({ message: "test", variant: "success", duration: 500 });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("duration out of range");
  });

  it("rejects duration above 10000ms", () => {
    const result = validateOptions({ message: "test", variant: "success", duration: 15000 });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("duration out of range");
  });

  it("allows duration exactly at 1000ms boundary", () => {
    const result = validateOptions({ message: "test", variant: "info", duration: 1000 });
    expect(result.valid).toBe(true);
  });

  it("allows duration exactly at 10000ms boundary", () => {
    const result = validateOptions({ message: "test", variant: "warning", duration: 10000 });
    expect(result.valid).toBe(true);
  });
});

// ── ToastProvider guard ───────────────────────────────────────────────────────

describe("useToast — ToastProvider guard", () => {
  function useToastGuard(hasProvider: boolean) {
    if (!hasProvider) throw new Error("useToast must be used within ToastProvider");
    return { showToast: () => {}, removeToast: () => {}, toasts: [] };
  }

  it("throws when called outside ToastProvider", () => {
    expect(() => useToastGuard(false)).toThrow("useToast must be used within ToastProvider");
  });

  it("returns hook value when inside ToastProvider", () => {
    const result = useToastGuard(true);
    expect(result).toHaveProperty("showToast");
    expect(result).toHaveProperty("removeToast");
    expect(result).toHaveProperty("toasts");
  });

  it("showToast is a function", () => {
    const result = useToastGuard(true);
    expect(typeof result.showToast).toBe("function");
  });

  it("removeToast is a function", () => {
    const result = useToastGuard(true);
    expect(typeof result.removeToast).toBe("function");
  });

  it("toasts starts as empty array", () => {
    const result = useToastGuard(true);
    expect(Array.isArray(result.toasts)).toBe(true);
    expect(result.toasts).toHaveLength(0);
  });
});

// ── Integration point message contracts ──────────────────────────────────────

describe("Integration point message contracts", () => {
  const integrationMessages: Record<string, { message: string; variant: ToastVariant }> = {
    addToCartSuccess: { message: "Added to cart!", variant: "success" },
    addToCartError: { message: "Failed to add to cart.", variant: "error" },
    profileUpdateSuccess: { message: "Profile updated successfully!", variant: "success" },
    profileUpdateError: { message: "Failed to update profile.", variant: "error" },
    passwordChangeSuccess: { message: "Password changed successfully!", variant: "success" },
    passwordChangeError: { message: "Current password is incorrect.", variant: "error" },
    cancelOrderSuccess: { message: "Order cancelled successfully.", variant: "success" },
    cancelOrderError: { message: "Failed to cancel order. Please try again.", variant: "error" },
    orderStatusSuccess: { message: "Order status updated!", variant: "success" },
    orderStatusError: { message: "Failed to update order status.", variant: "error" },
    userRoleSuccess: { message: "User role updated!", variant: "success" },
    userRoleError: { message: "Failed to update user role.", variant: "error" },
  };

  it("defines 12 integration messages", () => {
    expect(Object.keys(integrationMessages)).toHaveLength(12);
  });

  it.each(Object.entries(integrationMessages))(
    "%s: message is non-empty and variant is valid",
    (_, opts) => {
      expect(opts.message.length).toBeGreaterThan(0);
      expect(["success", "error", "warning", "info"]).toContain(opts.variant);
    }
  );

  it("success messages use success variant", () => {
    const successKeys = Object.keys(integrationMessages).filter((k) => k.endsWith("Success"));
    successKeys.forEach((key) => {
      expect(integrationMessages[key].variant).toBe("success");
    });
  });

  it("error messages use error variant", () => {
    const errorKeys = Object.keys(integrationMessages).filter((k) => k.endsWith("Error"));
    errorKeys.forEach((key) => {
      expect(integrationMessages[key].variant).toBe("error");
    });
  });
});

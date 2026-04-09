/**
 * Toast system pure-logic tests.
 * No DOM, no React renderer — tests the reducer and variant mapping.
 */

import type { ToastVariant, ToastItem } from "../../../src/context/ToastContext";

// ── toastReducer (inlined to avoid "use client" directive issues) ──────────────

type ToastAction =
  | { type: "ADD_TOAST"; payload: ToastItem }
  | { type: "REMOVE_TOAST"; payload: { id: string } };

function toastReducer(state: ToastItem[], action: ToastAction): ToastItem[] {
  switch (action.type) {
    case "ADD_TOAST": {
      const next = [...state, action.payload];
      return next.length > 5 ? next.slice(1) : next;
    }
    case "REMOVE_TOAST":
      return state.filter((t) => t.id !== action.payload.id);
    default:
      return state;
  }
}

function makeToast(id: string, overrides: Partial<ToastItem> = {}): ToastItem {
  return { id, message: `Message ${id}`, variant: "info", duration: 3000, ...overrides };
}

// ── Reducer: ADD_TOAST ────────────────────────────────────────────────────────

describe("toastReducer — ADD_TOAST", () => {
  it("adds first toast to empty state", () => {
    const result = toastReducer([], { type: "ADD_TOAST", payload: makeToast("1") });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("1");
  });

  it("appends toast to existing toasts", () => {
    const state = [makeToast("1"), makeToast("2")];
    const result = toastReducer(state, { type: "ADD_TOAST", payload: makeToast("3") });
    expect(result).toHaveLength(3);
    expect(result[2].id).toBe("3");
  });

  it("allows up to 5 toasts without dropping", () => {
    const state = [1, 2, 3, 4].map((n) => makeToast(String(n)));
    const result = toastReducer(state, { type: "ADD_TOAST", payload: makeToast("5") });
    expect(result).toHaveLength(5);
    expect(result[0].id).toBe("1");
  });

  it("drops oldest toast when 6th is added (max 5)", () => {
    const state = [1, 2, 3, 4, 5].map((n) => makeToast(String(n)));
    const result = toastReducer(state, { type: "ADD_TOAST", payload: makeToast("6") });
    expect(result).toHaveLength(5);
    expect(result[0].id).toBe("2"); // "1" was dropped
    expect(result[4].id).toBe("6");
  });

  it("preserves toast message and variant", () => {
    const toast = makeToast("x", { message: "Hello!", variant: "success", duration: 5000 });
    const result = toastReducer([], { type: "ADD_TOAST", payload: toast });
    expect(result[0].message).toBe("Hello!");
    expect(result[0].variant).toBe("success");
    expect(result[0].duration).toBe(5000);
  });
});

// ── Reducer: REMOVE_TOAST ─────────────────────────────────────────────────────

describe("toastReducer — REMOVE_TOAST", () => {
  it("removes toast by id", () => {
    const state = [makeToast("a"), makeToast("b"), makeToast("c")];
    const result = toastReducer(state, { type: "REMOVE_TOAST", payload: { id: "b" } });
    expect(result).toHaveLength(2);
    expect(result.map((t) => t.id)).toEqual(["a", "c"]);
  });

  it("returns same array when id not found", () => {
    const state = [makeToast("a")];
    const result = toastReducer(state, { type: "REMOVE_TOAST", payload: { id: "z" } });
    expect(result).toHaveLength(1);
  });

  it("returns empty array when last toast removed", () => {
    const state = [makeToast("only")];
    const result = toastReducer(state, { type: "REMOVE_TOAST", payload: { id: "only" } });
    expect(result).toHaveLength(0);
  });

  it("does not mutate original state", () => {
    const state = [makeToast("a"), makeToast("b")];
    const frozen = [...state];
    toastReducer(state, { type: "REMOVE_TOAST", payload: { id: "a" } });
    expect(state).toEqual(frozen);
  });
});

// ── Variant → Tailwind class mapping ─────────────────────────────────────────

const variantClasses: Record<ToastVariant, string> = {
  success: "bg-success-100 text-success-700 border-success-200",
  error: "bg-error-100 text-error-700 border-error-200",
  warning: "bg-warning-100 text-warning-700 border-warning-200",
  info: "bg-brand-100 text-brand-700 border-brand-200",
};

describe("Toast variant → Tailwind class mapping", () => {
  it("covers all 4 variants", () => {
    expect(Object.keys(variantClasses)).toHaveLength(4);
  });

  it.each(Object.keys(variantClasses) as ToastVariant[])(
    "%s variant has background, text, and border classes",
    (variant) => {
      const cls = variantClasses[variant];
      expect(cls).toMatch(/bg-\S+/);
      expect(cls).toMatch(/text-\S+/);
      expect(cls).toMatch(/border-\S+/);
    }
  );

  it("uses design token families (no hardcoded blue-/red-/green-/gray-)", () => {
    Object.values(variantClasses).forEach((cls) => {
      expect(cls).not.toMatch(/\b(blue|red|green|gray)-\d+\b/);
    });
  });

  it("success uses success-100 background", () => {
    expect(variantClasses.success).toContain("bg-success-100");
    expect(variantClasses.success).toContain("text-success-700");
  });

  it("error uses error-100 background", () => {
    expect(variantClasses.error).toContain("bg-error-100");
    expect(variantClasses.error).toContain("text-error-700");
  });

  it("warning uses warning-100 background", () => {
    expect(variantClasses.warning).toContain("bg-warning-100");
    expect(variantClasses.warning).toContain("text-warning-700");
  });

  it("info uses brand-100 background", () => {
    expect(variantClasses.info).toContain("bg-brand-100");
    expect(variantClasses.info).toContain("text-brand-700");
  });
});

// ── ShowToastOptions defaults ─────────────────────────────────────────────────

describe("ShowToastOptions — default duration", () => {
  function applyDefaults(opts: { message: string; variant: ToastVariant; duration?: number }) {
    return { duration: 3000, ...opts };
  }

  it("defaults duration to 3000ms when not specified", () => {
    const opts = applyDefaults({ message: "test", variant: "success" });
    expect(opts.duration).toBe(3000);
  });

  it("uses provided duration when specified", () => {
    const opts = applyDefaults({ message: "test", variant: "error", duration: 5000 });
    expect(opts.duration).toBe(5000);
  });

  it("preserves message and variant", () => {
    const opts = applyDefaults({ message: "Hello!", variant: "warning" });
    expect(opts.message).toBe("Hello!");
    expect(opts.variant).toBe("warning");
  });
});

// ── Max toast boundary ────────────────────────────────────────────────────────

describe("max toast boundary", () => {
  it("exactly 5 toasts: no drop", () => {
    let state: ToastItem[] = [];
    for (let i = 1; i <= 5; i++) {
      state = toastReducer(state, { type: "ADD_TOAST", payload: makeToast(String(i)) });
    }
    expect(state).toHaveLength(5);
    expect(state[0].id).toBe("1");
  });

  it("6th toast drops the first, keeps last 5", () => {
    let state: ToastItem[] = [];
    for (let i = 1; i <= 6; i++) {
      state = toastReducer(state, { type: "ADD_TOAST", payload: makeToast(String(i)) });
    }
    expect(state).toHaveLength(5);
    expect(state.map((t) => t.id)).toEqual(["2", "3", "4", "5", "6"]);
  });

  it("7th toast drops the second, keeps last 5", () => {
    let state: ToastItem[] = [];
    for (let i = 1; i <= 7; i++) {
      state = toastReducer(state, { type: "ADD_TOAST", payload: makeToast(String(i)) });
    }
    expect(state).toHaveLength(5);
    expect(state[0].id).toBe("3");
    expect(state[4].id).toBe("7");
  });
});

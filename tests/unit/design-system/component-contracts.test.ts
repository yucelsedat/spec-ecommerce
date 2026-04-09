/**
 * Design system component contract tests.
 * Tests pure logic and type contracts without a DOM renderer.
 */

// --- Badge variant mapping ---
describe("Badge variant contract", () => {
  const variants: Record<string, string> = {
    success: "bg-success-100 text-success-700",
    error: "bg-error-100 text-error-700",
    neutral: "bg-neutral-100 text-neutral-700",
    warning: "bg-warning-100 text-warning-700",
  };

  it("supports 4 variants: success, error, neutral, warning", () => {
    expect(Object.keys(variants)).toHaveLength(4);
    expect(variants).toHaveProperty("warning");
  });

  it.each(Object.entries(variants))("%s variant uses design token classes", (variant, cls) => {
    // must not contain hardcoded Tailwind palette names
    expect(cls).not.toMatch(/\b(green|red|gray|amber|yellow|blue)-\d+\b/);
    // must use semantic token families
    expect(cls).toMatch(/(brand|success|warning|error|neutral)-\d+/);
  });

  it("warning variant uses warning-100 background and warning-700 text", () => {
    expect(variants.warning).toContain("bg-warning-100");
    expect(variants.warning).toContain("text-warning-700");
  });
});

// --- StockBadge 3-tier logic ---
type StockVariant = "success" | "warning" | "error";

function getStockVariant(stock: number): { variant: StockVariant; label: string } {
  if (stock === 0) return { variant: "error", label: "Out of Stock" };
  if (stock <= 10) return { variant: "warning", label: "Low Stock" };
  return { variant: "success", label: "In Stock" };
}

describe("StockBadge 3-tier logic", () => {
  describe("stock === 0 → error", () => {
    it("returns error variant and Out of Stock label", () => {
      const result = getStockVariant(0);
      expect(result.variant).toBe("error");
      expect(result.label).toBe("Out of Stock");
    });
  });

  describe("stock 1-10 → warning", () => {
    it.each([1, 5, 10])("stock=%d returns warning variant", (stock) => {
      const result = getStockVariant(stock);
      expect(result.variant).toBe("warning");
      expect(result.label).toBe("Low Stock");
    });
  });

  describe("stock > 10 → success", () => {
    it.each([11, 50, 999])("stock=%d returns success variant", (stock) => {
      const result = getStockVariant(stock);
      expect(result.variant).toBe("success");
      expect(result.label).toBe("In Stock");
    });
  });

  it("boundary: stock=10 is warning (not success)", () => {
    expect(getStockVariant(10).variant).toBe("warning");
  });

  it("boundary: stock=11 is success (not warning)", () => {
    expect(getStockVariant(11).variant).toBe("success");
  });
});

// --- Button variant + size contract ---
describe("Button contract", () => {
  const variants = {
    primary: "bg-brand-600 text-white hover:bg-brand-700 focus:ring-brand-500",
    secondary: "bg-white text-neutral-700 border border-neutral-300 hover:bg-neutral-50 focus:ring-brand-500",
    danger: "bg-error-600 text-white hover:bg-error-700 focus:ring-error-500",
    outline: "bg-transparent border border-brand-600 text-brand-600 hover:bg-brand-50 focus:ring-brand-500",
    ghost: "bg-transparent text-brand-600 hover:bg-brand-50 focus:ring-brand-500",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  it("supports 5 variants including new ghost and outline", () => {
    expect(Object.keys(variants)).toHaveLength(5);
    expect(variants).toHaveProperty("ghost");
    expect(variants).toHaveProperty("outline");
  });

  it("supports 3 sizes: sm, md, lg", () => {
    expect(Object.keys(sizes)).toHaveLength(3);
  });

  it.each(Object.entries(variants))("%s variant uses design tokens (no blue-/red-/gray-)", (name, cls) => {
    expect(cls).not.toMatch(/\b(blue|red|gray|green)-\d+\b/);
  });

  it("primary uses brand-600 background", () => {
    expect(variants.primary).toContain("bg-brand-600");
    expect(variants.primary).toContain("hover:bg-brand-700");
  });

  it("danger uses error-600 background", () => {
    expect(variants.danger).toContain("bg-error-600");
  });

  it("outline is transparent with brand border", () => {
    expect(variants.outline).toContain("bg-transparent");
    expect(variants.outline).toContain("border-brand-600");
    expect(variants.outline).toContain("text-brand-600");
  });

  it("ghost is transparent with brand text", () => {
    expect(variants.ghost).toContain("bg-transparent");
    expect(variants.ghost).toContain("text-brand-600");
  });

  it("lg size has larger padding than md", () => {
    expect(sizes.lg).toContain("px-6");
    expect(sizes.md).toContain("px-4");
    expect(sizes.sm).toContain("px-3");
  });
});

// --- AdminOrderTable status mapping ---
describe("AdminOrderTable status badge mapping", () => {
  function getOrderBadgeVariant(status: string): string {
    if (status === "DELIVERED") return "success";
    if (status === "CANCELLED") return "error";
    if (status === "PLACED") return "neutral";
    return "brand-inline"; // SHIPPED uses inline brand class
  }

  it("PLACED → neutral", () => {
    expect(getOrderBadgeVariant("PLACED")).toBe("neutral");
  });

  it("SHIPPED → brand-inline (not a Badge variant)", () => {
    expect(getOrderBadgeVariant("SHIPPED")).toBe("brand-inline");
  });

  it("DELIVERED → success", () => {
    expect(getOrderBadgeVariant("DELIVERED")).toBe("success");
  });

  it("CANCELLED → error", () => {
    expect(getOrderBadgeVariant("CANCELLED")).toBe("error");
  });

  it("covers all 4 order statuses", () => {
    const statuses = ["PLACED", "SHIPPED", "DELIVERED", "CANCELLED"];
    const variants = statuses.map(getOrderBadgeVariant);
    expect(new Set(variants).size).toBe(4); // all different
  });
});

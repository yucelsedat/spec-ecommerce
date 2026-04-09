import config from "../../../tailwind.config";

const colors = (config.theme?.extend as Record<string, unknown>)?.colors as Record<
  string,
  Record<string, string>
>;

describe("tailwind color tokens", () => {
  describe("token families exist", () => {
    it.each(["brand", "success", "warning", "error", "neutral"])(
      "has %s family",
      (family) => {
        expect(colors[family]).toBeDefined();
        expect(typeof colors[family]).toBe("object");
      }
    );
  });

  describe("brand scale", () => {
    it.each(["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"])(
      "has brand-%s",
      (shade) => {
        expect(colors.brand[shade]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    );

    it("has brand-600 as primary action color", () => {
      expect(colors.brand["600"]).toBe("#4f46e5");
    });

    it("has brand-700 as hover state (darker than 600)", () => {
      expect(colors.brand["700"]).toBe("#4338ca");
    });
  });

  describe("status token pairs (100/700)", () => {
    it.each(["success", "warning", "error"])(
      "%s has light (100) and dark (700) shades",
      (family) => {
        expect(colors[family]["100"]).toMatch(/^#[0-9a-f]{6}$/i);
        expect(colors[family]["700"]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    );
  });

  describe("neutral scale", () => {
    it.each(["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"])(
      "has neutral-%s",
      (shade) => {
        expect(colors.neutral[shade]).toMatch(/^#[0-9a-f]{6}$/i);
      }
    );
  });

  describe("fontFamily", () => {
    const fontFamily = (config.theme?.extend as Record<string, unknown>)?.fontFamily as Record<
      string,
      string[]
    >;

    it("has sans fontFamily", () => {
      expect(fontFamily?.sans).toBeDefined();
      expect(Array.isArray(fontFamily.sans)).toBe(true);
    });

    it("sans uses CSS variable for Inter", () => {
      expect(fontFamily.sans[0]).toBe("var(--font-inter)");
    });

    it("sans has system-ui fallback", () => {
      expect(fontFamily.sans).toContain("system-ui");
    });
  });
});

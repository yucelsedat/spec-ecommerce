import * as productService from "@/services/product.service";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const mockProduct = (prisma as jest.Mocked<typeof prisma>).product as jest.Mocked<
  (typeof prisma)["product"]
>;

function makeDecimal(value: number) {
  return { toFixed: (d: number) => value.toFixed(d) };
}

beforeEach(() => jest.clearAllMocks());

// ─── US2: listActive ──────────────────────────────────────────────────────────

describe("productService.listActive", () => {
  it("returns products with inStock flag and pagination info", async () => {
    (mockProduct.findMany as jest.Mock).mockResolvedValue([
      { id: "p1", name: "Widget", price: makeDecimal(9.99), imageUrl: "img.png", stock: 5 },
      { id: "p2", name: "Gadget", price: makeDecimal(0), imageUrl: "img2.png", stock: 0 },
    ]);
    (mockProduct.count as jest.Mock).mockResolvedValue(2);

    const result = await productService.listActive(1, 20);

    expect(result.products).toHaveLength(2);
    expect(result.products[0]).toMatchObject({ id: "p1", price: "9.99", inStock: true });
    expect(result.products[1]).toMatchObject({ id: "p2", price: "0.00", inStock: false });
    expect(result.pagination).toEqual({ page: 1, limit: 20, total: 2 });
  });

  it("clamps limit to a maximum of 100", async () => {
    (mockProduct.findMany as jest.Mock).mockResolvedValue([]);
    (mockProduct.count as jest.Mock).mockResolvedValue(0);

    await productService.listActive(1, 999);

    expect(mockProduct.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100 })
    );
  });
});

// ─── US2: getById ─────────────────────────────────────────────────────────────

describe("productService.getById", () => {
  it("returns full product detail for an active product", async () => {
    (mockProduct.findFirst as jest.Mock).mockResolvedValue({
      id: "p1",
      name: "Widget",
      description: "A fine widget",
      price: makeDecimal(9.99),
      imageUrl: "img.png",
      stock: 3,
      categories: [],
    });

    const result = await productService.getById("p1");

    expect(result).toMatchObject({
      id: "p1",
      name: "Widget",
      description: "A fine widget",
      price: "9.99",
      inStock: true,
    });
  });

  it("throws ProductNotFoundError for a deleted or missing product", async () => {
    (mockProduct.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(productService.getById("nonexistent")).rejects.toThrow(
      productService.ProductNotFoundError
    );
  });
});

// ─── US5: create (admin) ──────────────────────────────────────────────────────

describe("productService.create", () => {
  const validInput = {
    name: "New Item",
    description: "Desc",
    price: "19.99",
    imageUrl: "img.png",
    stock: 10,
  };

  it("creates a product when called with ADMIN role", async () => {
    (mockProduct.create as jest.Mock).mockResolvedValue({
      id: "p-new",
      ...validInput,
      price: makeDecimal(19.99),
      categories: [],
    });

    const result = await productService.create("ADMIN", validInput);

    expect(result).toMatchObject({ id: "p-new", name: "New Item", price: "19.99" });
    expect(mockProduct.create).toHaveBeenCalledTimes(1);
  });

  it("throws ForbiddenError when called with CUSTOMER role", async () => {
    await expect(productService.create("CUSTOMER", validInput)).rejects.toThrow(
      productService.ForbiddenError
    );
    expect(mockProduct.create).not.toHaveBeenCalled();
  });
});

// ─── US5: update (admin) ──────────────────────────────────────────────────────

describe("productService.update", () => {
  it("updates an existing product and increments version", async () => {
    (mockProduct.findFirst as jest.Mock).mockResolvedValue({ id: "p1" });
    (mockProduct.update as jest.Mock).mockResolvedValue({
      id: "p1",
      name: "Updated",
      description: "Desc",
      price: makeDecimal(29.99),
      imageUrl: "img.png",
      stock: 5,
      categories: [],
    });

    const result = await productService.update("ADMIN", "p1", { price: "29.99" });

    expect(result.price).toBe("29.99");
    expect(mockProduct.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ version: { increment: 1 } }),
      })
    );
  });

  it("throws ProductNotFoundError when updating a nonexistent product", async () => {
    (mockProduct.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(productService.update("ADMIN", "bad-id", { price: "5.00" })).rejects.toThrow(
      productService.ProductNotFoundError
    );
  });

  it("throws ForbiddenError for non-admin", async () => {
    await expect(productService.update("CUSTOMER", "p1", {})).rejects.toThrow(
      productService.ForbiddenError
    );
  });
});

// ─── US5: softDelete (admin) ──────────────────────────────────────────────────

describe("productService.softDelete", () => {
  it("soft-deletes (sets deletedAt) without removing the record", async () => {
    (mockProduct.findFirst as jest.Mock).mockResolvedValue({ id: "p1" });
    (mockProduct.update as jest.Mock).mockResolvedValue({});

    await productService.softDelete("ADMIN", "p1");

    expect(mockProduct.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      })
    );
  });

  it("throws ProductNotFoundError when product is already deleted or missing", async () => {
    (mockProduct.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(productService.softDelete("ADMIN", "bad-id")).rejects.toThrow(
      productService.ProductNotFoundError
    );
  });

  it("throws ForbiddenError for non-admin", async () => {
    await expect(productService.softDelete("CUSTOMER", "p1")).rejects.toThrow(
      productService.ForbiddenError
    );
  });
});

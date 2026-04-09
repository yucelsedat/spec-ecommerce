import * as cartService from "@/services/cart.service";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    cart: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    cartItem: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
    product: {
      findFirst: jest.fn(),
    },
  },
}));

const db = prisma as jest.Mocked<typeof prisma>;

function makeDecimal(value: number) {
  return { toFixed: (d: number) => value.toFixed(d) };
}

function makeCartRow(cartId: string, items: { id: string; quantity: number; product: object }[] = []) {
  return { id: cartId, items };
}

beforeEach(() => jest.clearAllMocks());

// ─── US3: getOrCreateCart ─────────────────────────────────────────────────────

describe("cartService.getOrCreateCart", () => {
  it("returns an existing cart with computed totals", async () => {
    (db.cart.findUnique as jest.Mock).mockResolvedValue(
      makeCartRow("cart-1", [
        {
          id: "ci-1",
          quantity: 2,
          product: {
            id: "p1",
            name: "Widget",
            price: makeDecimal(10),
            imageUrl: "img.png",
            stock: 5,
            deletedAt: null,
          },
        },
      ])
    );

    const result = await cartService.getOrCreateCart("user-1");

    expect(result.id).toBe("cart-1");
    expect(result.items).toHaveLength(1);
    expect(result.items[0].subtotal).toBe("20.00");
    expect(result.total).toBe("20.00");
  });

  it("creates a new cart when none exists", async () => {
    (db.cart.findUnique as jest.Mock).mockResolvedValue(null);
    (db.cart.create as jest.Mock).mockResolvedValue(makeCartRow("cart-new"));

    const result = await cartService.getOrCreateCart("user-new");

    expect(db.cart.create).toHaveBeenCalledWith(expect.objectContaining({ data: { userId: "user-new" } }));
    expect(result.items).toHaveLength(0);
    expect(result.total).toBe("0.00");
  });
});

// ─── US3: addItem ─────────────────────────────────────────────────────────────

describe("cartService.addItem", () => {
  it("adds a product to the cart when it is in stock", async () => {
    (db.product.findFirst as jest.Mock).mockResolvedValue({
      id: "p1",
      name: "Widget",
      stock: 10,
      deletedAt: null,
    });
    (db.cart.findUnique as jest.Mock).mockResolvedValueOnce({ id: "cart-1" }); // first call for ensure-cart
    (db.cartItem.findUnique as jest.Mock).mockResolvedValue(null);
    (db.cartItem.upsert as jest.Mock).mockResolvedValue({});
    (db.cart.findUniqueOrThrow as jest.Mock).mockResolvedValue(
      makeCartRow("cart-1", [
        {
          id: "ci-1",
          quantity: 1,
          product: {
            id: "p1",
            name: "Widget",
            price: makeDecimal(9.99),
            imageUrl: "img.png",
            stock: 9,
            deletedAt: null,
          },
        },
      ])
    );

    const result = await cartService.addItem("user-1", { productId: "p1", quantity: 1 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].productName).toBe("Widget");
    expect(db.cartItem.upsert).toHaveBeenCalledTimes(1);
  });

  it("throws OutOfStockError when requested quantity exceeds stock", async () => {
    (db.product.findFirst as jest.Mock).mockResolvedValue({
      id: "p1",
      name: "Widget",
      stock: 2,
      deletedAt: null,
    });

    await expect(
      cartService.addItem("user-1", { productId: "p1", quantity: 5 })
    ).rejects.toThrow(cartService.OutOfStockError);
  });

  it("throws ProductNotFoundError when product is deleted or missing", async () => {
    (db.product.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(
      cartService.addItem("user-1", { productId: "bad-id", quantity: 1 })
    ).rejects.toThrow(cartService.ProductNotFoundError);
  });

  it("throws OutOfStockError when combined quantity exceeds stock (item already in cart)", async () => {
    (db.product.findFirst as jest.Mock).mockResolvedValue({
      id: "p1",
      name: "Widget",
      stock: 3,
      deletedAt: null,
    });
    (db.cart.findUnique as jest.Mock).mockResolvedValueOnce({ id: "cart-1" });
    // Already has quantity 2 in cart, trying to add 2 more (total 4 > stock 3)
    (db.cartItem.findUnique as jest.Mock).mockResolvedValue({ quantity: 2 });

    await expect(
      cartService.addItem("user-1", { productId: "p1", quantity: 2 })
    ).rejects.toThrow(cartService.OutOfStockError);
  });
});

// ─── US3: removeItem ──────────────────────────────────────────────────────────

describe("cartService.removeItem", () => {
  it("removes the cart item and returns updated cart", async () => {
    (db.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
    (db.cartItem.findFirst as jest.Mock).mockResolvedValue({ id: "ci-1", cartId: "cart-1" });
    (db.cartItem.delete as jest.Mock).mockResolvedValue({});
    (db.cart.findUniqueOrThrow as jest.Mock).mockResolvedValue(makeCartRow("cart-1"));

    const result = await cartService.removeItem("user-1", "ci-1");

    expect(db.cartItem.delete).toHaveBeenCalledWith({ where: { id: "ci-1" } });
    expect(result.items).toHaveLength(0);
  });

  it("throws CartItemNotFoundError when item does not belong to user's cart", async () => {
    (db.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
    (db.cartItem.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(
      cartService.removeItem("user-1", "wrong-item-id")
    ).rejects.toThrow(cartService.CartItemNotFoundError);
  });

  it("throws CartItemNotFoundError when user has no cart", async () => {
    (db.cart.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      cartService.removeItem("user-1", "ci-1")
    ).rejects.toThrow(cartService.CartItemNotFoundError);
  });
});

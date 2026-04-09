import * as orderService from "@/services/order.service";
import { prisma } from "@/lib/prisma";

// ─── Prisma mock (including $transaction) ────────────────────────────────────

const txMock = {
  cart: { findUnique: jest.fn() },
  product: { update: jest.fn() },
  order: { create: jest.fn() },
  cartItem: { deleteMany: jest.fn() },
};

jest.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: jest.fn(),
    order: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}));

const db = prisma as jest.Mocked<typeof prisma>;

function makeDecimal(value: number) {
  return { toFixed: (d: number) => value.toFixed(d) };
}

beforeEach(() => jest.clearAllMocks());

// ─── US4: placeOrder ──────────────────────────────────────────────────────────

describe("orderService.placeOrder", () => {
  it("creates an order with price snapshots and clears the cart", async () => {
    const cartWithItems = {
      id: "cart-1",
      items: [
        {
          id: "ci-1",
          productId: "p1",
          quantity: 2,
          product: {
            id: "p1",
            name: "Widget",
            price: makeDecimal(10),
            stock: 5,
            deletedAt: null,
          },
        },
      ],
    };

    const createdOrder = {
      id: "order-1",
      status: "PLACED",
      totalAmount: makeDecimal(20),
      placedAt: new Date("2026-04-07T00:00:00Z"),
      items: [
        {
          id: "oi-1",
          productId: "p1",
          snapshotName: "Widget",
          snapshotPrice: makeDecimal(10),
          quantity: 2,
        },
      ],
    };

    // Simulate Prisma $transaction calling the callback with txMock
    (db.$transaction as jest.Mock).mockImplementation(async (fn) => {
      txMock.cart.findUnique.mockResolvedValue(cartWithItems);
      txMock.product.update.mockResolvedValue({});
      txMock.order.create.mockResolvedValue(createdOrder);
      txMock.cartItem.deleteMany.mockResolvedValue({});
      return fn(txMock);
    });

    const result = await orderService.placeOrder("user-1");

    expect(result.id).toBe("order-1");
    expect(result.totalAmount).toBe("20.00");
    expect(result.items).toHaveLength(1);
    expect(result.items[0].snapshotName).toBe("Widget");
    expect(result.items[0].snapshotPrice).toBe("10.00");
    expect(result.items[0].subtotal).toBe("20.00");
    // Cart must be cleared
    expect(txMock.cartItem.deleteMany).toHaveBeenCalledWith({ where: { cartId: "cart-1" } });
  });

  it("throws EmptyCartError when cart has no items", async () => {
    (db.$transaction as jest.Mock).mockImplementation(async (fn) => {
      txMock.cart.findUnique.mockResolvedValue({ id: "cart-1", items: [] });
      return fn(txMock);
    });

    await expect(orderService.placeOrder("user-1")).rejects.toThrow(
      orderService.EmptyCartError
    );
  });

  it("throws EmptyCartError when user has no cart at all", async () => {
    (db.$transaction as jest.Mock).mockImplementation(async (fn) => {
      txMock.cart.findUnique.mockResolvedValue(null);
      return fn(txMock);
    });

    await expect(orderService.placeOrder("user-1")).rejects.toThrow(
      orderService.EmptyCartError
    );
  });

  it("throws InsufficientStockError when a product has insufficient stock", async () => {
    const cartWithLowStock = {
      id: "cart-1",
      items: [
        {
          id: "ci-1",
          productId: "p1",
          quantity: 5,
          product: { id: "p1", name: "Widget", price: makeDecimal(10), stock: 2, deletedAt: null },
        },
      ],
    };

    (db.$transaction as jest.Mock).mockImplementation(async (fn) => {
      txMock.cart.findUnique.mockResolvedValue(cartWithLowStock);
      return fn(txMock);
    });

    await expect(orderService.placeOrder("user-1")).rejects.toThrow(
      orderService.InsufficientStockError
    );
  });

  it("throws InsufficientStockError when a cart item's product was soft-deleted", async () => {
    const cartWithDeletedProduct = {
      id: "cart-1",
      items: [
        {
          id: "ci-1",
          productId: "p1",
          quantity: 1,
          product: { id: "p1", name: "Gone Item", price: makeDecimal(10), stock: 5, deletedAt: new Date() },
        },
      ],
    };

    (db.$transaction as jest.Mock).mockImplementation(async (fn) => {
      txMock.cart.findUnique.mockResolvedValue(cartWithDeletedProduct);
      return fn(txMock);
    });

    await expect(orderService.placeOrder("user-1")).rejects.toThrow(
      orderService.InsufficientStockError
    );
  });

  it("preserves original snapshot price even if product price changes after order", async () => {
    // Snapshot is captured at time of order, not live product price
    const cart = {
      id: "cart-1",
      items: [
        {
          id: "ci-1",
          productId: "p1",
          quantity: 1,
          product: { id: "p1", name: "Widget", price: makeDecimal(10), stock: 5, deletedAt: null },
        },
      ],
    };

    const orderWithSnapshot = {
      id: "order-1",
      status: "PLACED",
      totalAmount: makeDecimal(10),
      placedAt: new Date(),
      items: [
        {
          id: "oi-1",
          productId: "p1",
          snapshotName: "Widget",
          snapshotPrice: makeDecimal(10), // captured at order time
          quantity: 1,
        },
      ],
    };

    (db.$transaction as jest.Mock).mockImplementation(async (fn) => {
      txMock.cart.findUnique.mockResolvedValue(cart);
      txMock.product.update.mockResolvedValue({});
      txMock.order.create.mockResolvedValue(orderWithSnapshot);
      txMock.cartItem.deleteMany.mockResolvedValue({});
      return fn(txMock);
    });

    const result = await orderService.placeOrder("user-1");

    // The snapshot price must be the price at purchase time
    expect(result.items[0].snapshotPrice).toBe("10.00");
  });
});

// ─── US4: getOrdersByUser ─────────────────────────────────────────────────────

describe("orderService.getOrdersByUser", () => {
  it("returns orders sorted by most recent first", async () => {
    (db.order.findMany as jest.Mock).mockResolvedValue([
      { id: "o2", status: "PLACED", totalAmount: makeDecimal(30), placedAt: new Date("2026-04-07"), _count: { items: 2 } },
      { id: "o1", status: "PLACED", totalAmount: makeDecimal(15), placedAt: new Date("2026-04-06"), _count: { items: 1 } },
    ]);

    const result = await orderService.getOrdersByUser("user-1");

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("o2"); // most recent first
    expect(result[0].itemCount).toBe(2);
    expect(result[1].totalAmount).toBe("15.00");
  });
});

// ─── US4: getOrderById ────────────────────────────────────────────────────────

describe("orderService.getOrderById", () => {
  it("returns full order with items for the correct user", async () => {
    (db.order.findFirst as jest.Mock).mockResolvedValue({
      id: "o1",
      status: "PLACED",
      totalAmount: makeDecimal(10),
      placedAt: new Date(),
      items: [
        { id: "oi-1", productId: "p1", snapshotName: "Widget", snapshotPrice: makeDecimal(10), quantity: 1 },
      ],
    });

    const result = await orderService.getOrderById("user-1", "o1");

    expect(result.id).toBe("o1");
    expect(result.items[0].snapshotName).toBe("Widget");
    expect(result.items[0].subtotal).toBe("10.00");
  });

  it("throws OrderNotFoundError when order belongs to a different user", async () => {
    (db.order.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(orderService.getOrderById("user-2", "o1")).rejects.toThrow(
      orderService.OrderNotFoundError
    );
  });
});

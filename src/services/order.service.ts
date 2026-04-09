import { prisma } from "@/lib/prisma";
import type { OrderConfirmationDTO, OrderSummaryDTO, OrderItemSnapshot } from "@/lib/validation/order.schemas";

// ─── Admin DTOs ───────────────────────────────────────────────────────────────

export interface AdminOrderSummaryDTO {
  id: string;
  userEmail: string;
  status: string;
  totalAmount: string;
  itemCount: number;
  placedAt: string;
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export class EmptyCartError extends Error {
  constructor() {
    super("Cannot place an order with an empty cart");
    this.name = "EmptyCartError";
  }
}

export class InsufficientStockError extends Error {
  constructor(productName: string) {
    super(`Insufficient stock for "${productName}"`);
    this.name = "InsufficientStockError";
  }
}

export class OrderNotFoundError extends Error {
  constructor() {
    super("Order not found");
    this.name = "OrderNotFoundError";
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toDecimalString(value: unknown): string {
  if (typeof value === "string") return parseFloat(value).toFixed(2);
  if (typeof value === "number") return value.toFixed(2);
  if (value && typeof (value as { toFixed?: unknown }).toFixed === "function") {
    return (value as { toFixed: (d: number) => string }).toFixed(2);
  }
  return "0.00";
}

// ─── T046 — placeOrder (atomic transaction) ───────────────────────────────────

export async function placeOrder(userId: string): Promise<OrderConfirmationDTO> {
  return prisma.$transaction(async (tx) => {
    // Load cart with items + products
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) throw new EmptyCartError();

    // Validate stock for every item
    for (const item of cart.items) {
      if (item.product.deletedAt !== null || item.product.stock < item.quantity) {
        throw new InsufficientStockError(item.product.name);
      }
    }

    // Decrement stock
    for (const item of cart.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // Compute total
    const totalAmount = cart.items.reduce((sum, item) => {
      const price = parseFloat(toDecimalString(item.product.price));
      return sum + price * item.quantity;
    }, 0);

    // Create order + snapshots
    const order = await tx.order.create({
      data: {
        userId,
        totalAmount: totalAmount.toFixed(2),
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            snapshotName: item.product.name,
            snapshotPrice: toDecimalString(item.product.price),
            quantity: item.quantity,
          })),
        },
      },
      include: { items: true },
    });

    // Clear cart
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    const orderItems: OrderItemSnapshot[] = order.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      snapshotName: i.snapshotName,
      snapshotPrice: toDecimalString(i.snapshotPrice),
      quantity: i.quantity,
      subtotal: (parseFloat(toDecimalString(i.snapshotPrice)) * i.quantity).toFixed(2),
    }));

    return {
      id: order.id,
      status: order.status,
      totalAmount: toDecimalString(order.totalAmount),
      placedAt: order.placedAt,
      items: orderItems,
    };
  });
}

// ─── T047 — getOrdersByUser ────────────────────────────────────────────────────

export async function getOrdersByUser(userId: string): Promise<OrderSummaryDTO[]> {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { placedAt: "desc" },
    include: { _count: { select: { items: true } } },
  });

  return orders.map((o) => ({
    id: o.id,
    status: o.status,
    totalAmount: toDecimalString(o.totalAmount),
    placedAt: o.placedAt,
    itemCount: o._count.items,
  }));
}

// ─── Admin: getAllOrders ──────────────────────────────────────────────────────

export async function getAllOrders(): Promise<AdminOrderSummaryDTO[]> {
  const orders = await prisma.order.findMany({
    take: 50,
    orderBy: { placedAt: "desc" },
    include: {
      user: { select: { email: true } },
      _count: { select: { items: true } },
    },
  });

  return orders.map((o) => ({
    id: o.id,
    userEmail: o.user.email,
    status: o.status,
    totalAmount: toDecimalString(o.totalAmount),
    itemCount: o._count.items,
    placedAt: o.placedAt.toISOString(),
  }));
}

// ─── Admin: updateOrderStatus ─────────────────────────────────────────────────

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<AdminOrderSummaryDTO> {
  const order = await prisma.order.findFirst({
    where: { id: orderId },
    include: { user: { select: { email: true } }, _count: { select: { items: true } } },
  });

  if (!order) throw new OrderNotFoundError();

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status },
    include: { user: { select: { email: true } }, _count: { select: { items: true } } },
  });

  return {
    id: updated.id,
    userEmail: updated.user.email,
    status: updated.status,
    totalAmount: toDecimalString(updated.totalAmount),
    itemCount: updated._count.items,
    placedAt: updated.placedAt.toISOString(),
  };
}

// ─── Admin: getOrderByIdAdmin ─────────────────────────────────────────────────

export async function getOrderByIdAdmin(orderId: string): Promise<OrderConfirmationDTO> {
  const order = await prisma.order.findFirst({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) throw new OrderNotFoundError();

  const orderItems: OrderItemSnapshot[] = order.items.map((i) => ({
    id: i.id,
    productId: i.productId,
    snapshotName: i.snapshotName,
    snapshotPrice: toDecimalString(i.snapshotPrice),
    quantity: i.quantity,
    subtotal: (parseFloat(toDecimalString(i.snapshotPrice)) * i.quantity).toFixed(2),
  }));

  return {
    id: order.id,
    status: order.status,
    totalAmount: toDecimalString(order.totalAmount),
    placedAt: order.placedAt,
    items: orderItems,
  };
}

// ─── cancelOrder ─────────────────────────────────────────────────────────────

export class OrderNotCancellableError extends Error {
  constructor() {
    super("Order cannot be cancelled in its current status");
    this.name = "OrderNotCancellableError";
  }
}

export async function cancelOrder(userId: string, orderId: string): Promise<OrderConfirmationDTO> {
  const order = await prisma.order.findFirst({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order || order.userId !== userId) throw new OrderNotFoundError();
  if (order.status !== "PLACED") throw new OrderNotCancellableError();

  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } }),
    ...order.items
      .filter((item) => item.productId !== null)
      .map((item) =>
        prisma.product.update({
          where: { id: item.productId! },
          data: { stock: { increment: item.quantity } },
        })
      ),
  ]);

  const updated = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: true },
  });

  const orderItems: OrderItemSnapshot[] = updated.items.map((i) => ({
    id: i.id,
    productId: i.productId,
    snapshotName: i.snapshotName,
    snapshotPrice: toDecimalString(i.snapshotPrice),
    quantity: i.quantity,
    subtotal: (parseFloat(toDecimalString(i.snapshotPrice)) * i.quantity).toFixed(2),
  }));

  return {
    id: updated.id,
    status: updated.status,
    totalAmount: toDecimalString(updated.totalAmount),
    placedAt: updated.placedAt,
    items: orderItems,
  };
}

// ─── T048 — getOrderById ───────────────────────────────────────────────────────

export async function getOrderById(userId: string, orderId: string): Promise<OrderConfirmationDTO> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true },
  });

  if (!order) throw new OrderNotFoundError();

  const orderItems: OrderItemSnapshot[] = order.items.map((i) => ({
    id: i.id,
    productId: i.productId,
    snapshotName: i.snapshotName,
    snapshotPrice: toDecimalString(i.snapshotPrice),
    quantity: i.quantity,
    subtotal: (parseFloat(toDecimalString(i.snapshotPrice)) * i.quantity).toFixed(2),
  }));

  return {
    id: order.id,
    status: order.status,
    totalAmount: toDecimalString(order.totalAmount),
    placedAt: order.placedAt,
    items: orderItems,
  };
}

import { prisma } from "@/lib/prisma";
import type { AddCartItemInput } from "@/lib/validation/cart.schemas";

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CartItemDTO {
  id: string;
  productId: string;
  productName: string;
  productPrice: string;
  imageUrl: string;
  quantity: number;
  stock: number;
  subtotal: string;
  inStock: boolean;
  unavailable: boolean; // product was soft-deleted
}

export interface CartDTO {
  id: string;
  items: CartItemDTO[];
  total: string;
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export class CartItemNotFoundError extends Error {
  constructor() {
    super("Cart item not found");
    this.name = "CartItemNotFoundError";
  }
}

export class OutOfStockError extends Error {
  constructor(productName: string) {
    super(`"${productName}" is out of stock`);
    this.name = "OutOfStockError";
  }
}

export class ProductNotFoundError extends Error {
  constructor() {
    super("Product not found");
    this.name = "ProductNotFoundError";
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildCartDTO(cart: {
  id: string;
  items: {
    id: string;
    quantity: number;
    product: {
      id: string;
      name: string;
      price: { toFixed: (d: number) => string } | string;
      imageUrl: string;
      stock: number;
      deletedAt: Date | null;
    };
  }[];
}): CartDTO {
  const items: CartItemDTO[] = cart.items.map((item) => {
    const price = typeof item.product.price === "string"
      ? parseFloat(item.product.price)
      : parseFloat(item.product.price.toFixed(10));
    const subtotal = (price * item.quantity).toFixed(2);
    return {
      id: item.id,
      productId: item.product.id,
      productName: item.product.name,
      productPrice: price.toFixed(2),
      imageUrl: item.product.imageUrl,
      quantity: item.quantity,
      stock: item.product.stock,
      subtotal,
      inStock: item.product.stock > 0,
      unavailable: item.product.deletedAt !== null,
    };
  });

  const total = items
    .filter((i) => !i.unavailable)
    .reduce((sum, i) => sum + parseFloat(i.subtotal), 0)
    .toFixed(2);

  return { id: cart.id, items, total };
}

const cartItemSelect = {
  id: true,
  quantity: true,
  product: {
    select: {
      id: true,
      name: true,
      price: true,
      imageUrl: true,
      stock: true,
      deletedAt: true,
    },
  },
} as const;

// ─── Service functions ─────────────────────────────────────────────────────────

export async function getOrCreateCart(userId: string): Promise<CartDTO> {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true, items: { select: cartItemSelect } },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      select: { id: true, items: { select: cartItemSelect } },
    });
  }

  return buildCartDTO(cart);
}

export async function addItem(
  userId: string,
  input: AddCartItemInput
): Promise<CartDTO> {
  const product = await prisma.product.findFirst({
    where: { id: input.productId, deletedAt: null },
  });

  if (!product) throw new ProductNotFoundError();
  if (product.stock < input.quantity) throw new OutOfStockError(product.name);

  // Ensure cart exists
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }

  // Check if item already in cart — if so verify combined quantity fits stock
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId: input.productId } },
  });

  const newQty = (existing?.quantity ?? 0) + input.quantity;
  if (product.stock < newQty) throw new OutOfStockError(product.name);

  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: input.productId } },
    create: { cartId: cart.id, productId: input.productId, quantity: input.quantity },
    update: { quantity: newQty },
  });

  const updated = await prisma.cart.findUniqueOrThrow({
    where: { userId },
    select: { id: true, items: { select: cartItemSelect } },
  });

  return buildCartDTO(updated);
}

export async function updateItemQuantity(
  userId: string,
  cartItemId: string,
  quantity: number
): Promise<CartDTO> {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) throw new CartItemNotFoundError();

  const item = await prisma.cartItem.findFirst({
    where: { id: cartItemId, cartId: cart.id },
  });
  if (!item) throw new CartItemNotFoundError();

  const product = await prisma.product.findFirst({
    where: { id: item.productId, deletedAt: null },
  });
  if (!product) throw new ProductNotFoundError();
  if (product.stock < quantity) throw new OutOfStockError(product.name);

  await prisma.cartItem.update({
    where: { id: cartItemId },
    data: { quantity },
  });

  const updated = await prisma.cart.findUniqueOrThrow({
    where: { userId },
    select: { id: true, items: { select: cartItemSelect } },
  });

  return buildCartDTO(updated);
}

export async function removeItem(userId: string, cartItemId: string): Promise<CartDTO> {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) throw new CartItemNotFoundError();

  const item = await prisma.cartItem.findFirst({
    where: { id: cartItemId, cartId: cart.id },
  });
  if (!item) throw new CartItemNotFoundError();

  await prisma.cartItem.delete({ where: { id: cartItemId } });

  const updated = await prisma.cart.findUniqueOrThrow({
    where: { userId },
    select: { id: true, items: { select: cartItemSelect } },
  });

  return buildCartDTO(updated);
}

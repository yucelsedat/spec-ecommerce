import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { CreateProductInput, UpdateProductInput } from "@/lib/validation/product.schemas";

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface ProductListItem {
  id: string;
  name: string;
  price: string;
  imageUrl: string;
  stock: number;
  inStock: boolean;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface ProductDetail extends ProductListItem {
  description: string;
  categories: ProductCategory[];
}

export interface ProductListResult {
  products: ProductListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export class ProductNotFoundError extends Error {
  constructor(id: string) {
    super(`Product not found: ${id}`);
    this.name = "ProductNotFoundError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

// ─── Read operations (public) ──────────────────────────────────────────────────

export async function listActive(
  page = 1,
  limit = 20
): Promise<ProductListResult> {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const skip = (safePage - 1) * safeLimit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        price: true,
        imageUrl: true,
        stock: true,
      },
      skip,
      take: safeLimit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.count({ where: { deletedAt: null } }),
  ]);

  return {
    products: products.map((p) => ({
      ...p,
      price: p.price.toFixed(2),
      inStock: p.stock > 0,
    })),
    pagination: { page: safePage, limit: safeLimit, total },
  };
}

export async function getById(id: string): Promise<ProductDetail> {
  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      imageUrl: true,
      stock: true,
      categories: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!product) {
    throw new ProductNotFoundError(id);
  }

  return {
    ...product,
    price: product.price.toFixed(2),
    inStock: product.stock > 0,
  };
}

// ─── Write operations (admin only) ────────────────────────────────────────────

export async function create(
  role: string,
  data: CreateProductInput
): Promise<ProductDetail> {
  if (role !== "ADMIN") throw new ForbiddenError();

  const product = await prisma.product.create({
    data: {
      name: data.name,
      description: data.description,
      price: data.price,
      imageUrl: data.imageUrl,
      stock: data.stock,
      ...(data.categoryIds !== undefined && {
        categories: { connect: data.categoryIds.map((id) => ({ id })) },
      }),
    },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      imageUrl: true,
      stock: true,
      categories: { select: { id: true, name: true, slug: true } },
    },
  });

  revalidatePath("/");
  revalidatePath("/products");

  return {
    ...product,
    price: product.price.toFixed(2),
    inStock: product.stock > 0,
  };
}

export async function update(
  role: string,
  id: string,
  data: UpdateProductInput
): Promise<ProductDetail> {
  if (role !== "ADMIN") throw new ForbiddenError();

  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ProductNotFoundError(id);

  const { categoryIds, ...fields } = data;

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...fields,
      version: { increment: 1 },
      ...(categoryIds !== undefined && {
        categories: { set: categoryIds.map((cid) => ({ id: cid })) },
      }),
    },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      imageUrl: true,
      stock: true,
      categories: { select: { id: true, name: true, slug: true } },
    },
  });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${id}`);

  return {
    ...product,
    price: product.price.toFixed(2),
    inStock: product.stock > 0,
  };
}

export async function softDelete(role: string, id: string): Promise<void> {
  if (role !== "ADMIN") throw new ForbiddenError();

  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) throw new ProductNotFoundError(id);

  await prisma.product.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/");
  revalidatePath("/products");
}

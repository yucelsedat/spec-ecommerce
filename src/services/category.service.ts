import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { CreateCategoryInput, UpdateCategoryInput } from "@/lib/validation/category.schemas";

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CategorySummaryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
}

export interface CategoryDetailDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryCarouselProduct {
  id: string;
  name: string;
  price: string;
  imageUrl: string;
  stock: number;
  inStock: boolean;
}

export interface CategoryWithProductsDTO {
  id: string;
  name: string;
  slug: string;
  products: CategoryCarouselProduct[];
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export class CategoryNotFoundError extends Error {
  constructor(id: string) {
    super(`Category not found: ${id}`);
    this.name = "CategoryNotFoundError";
  }
}

export class CategorySlugConflictError extends Error {
  constructor(slug: string) {
    super(`Slug already exists: ${slug}`);
    this.name = "CategorySlugConflictError";
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// ─── Read operations ───────────────────────────────────────────────────────────

export async function listAll(): Promise<CategorySummaryDTO[]> {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { products: true } },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    productCount: c._count.products,
  }));
}

export async function getById(id: string): Promise<CategoryDetailDTO> {
  const category = await prisma.category.findUnique({ where: { id } });

  if (!category) throw new CategoryNotFoundError(id);

  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export async function getActiveWithProducts(
  limit = 10
): Promise<CategoryWithProductsDTO[]> {
  const categories = await prisma.category.findMany({
    where: { products: { some: { deletedAt: null } } },
    orderBy: { name: "asc" },
    include: {
      products: {
        where: { deletedAt: null },
        take: limit,
        select: {
          id: true,
          name: true,
          price: true,
          imageUrl: true,
          stock: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    products: c.products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price.toFixed(2),
      imageUrl: p.imageUrl,
      stock: p.stock,
      inStock: p.stock > 0,
    })),
  }));
}

// ─── Category page products ────────────────────────────────────────────────────

export interface CategoryPageProductDTO {
  id: string;
  name: string;
  price: string;
  imageUrl: string;
  stock: number;
}

export async function getProductsBySlug(slug: string): Promise<CategoryPageProductDTO[]> {
  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      categories: { some: { slug } },
    },
    select: {
      id: true,
      name: true,
      price: true,
      imageUrl: true,
      stock: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price.toFixed(2),
    imageUrl: p.imageUrl,
    stock: p.stock,
  }));
}

// ─── Write operations ──────────────────────────────────────────────────────────

export async function create(
  role: string,
  data: CreateCategoryInput
): Promise<CategoryDetailDTO> {
  if (role !== "ADMIN") throw new Error("Forbidden");

  const slug = data.slug ?? generateSlug(data.name);

  try {
    const category = await prisma.category.create({
      data: { name: data.name, slug, description: data.description ?? null },
    });

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      throw new CategorySlugConflictError(slug);
    }
    throw e;
  }
}

export async function update(
  role: string,
  id: string,
  data: UpdateCategoryInput
): Promise<CategoryDetailDTO> {
  if (role !== "ADMIN") throw new Error("Forbidden");

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new CategoryNotFoundError(id);

  const slug =
    data.slug !== undefined
      ? data.slug
      : data.name !== undefined
      ? generateSlug(data.name)
      : undefined;

  try {
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(slug !== undefined && { slug }),
        ...(data.description !== undefined && { description: data.description }),
      },
    });

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      throw new CategorySlugConflictError(slug ?? data.slug ?? "");
    }
    throw e;
  }
}

export async function hardDelete(role: string, id: string): Promise<void> {
  if (role !== "ADMIN") throw new Error("Forbidden");

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new CategoryNotFoundError(id);

  await prisma.category.delete({ where: { id } });

  revalidatePath("/");
}

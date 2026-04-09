import { prisma } from "@/lib/prisma";

export interface SearchProductDTO {
  id: string;
  name: string;
  price: string;
  imageUrl: string;
}

export interface SearchCategoryDTO {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export interface SearchResultDTO {
  products: SearchProductDTO[];
  categories: SearchCategoryDTO[];
}

export async function search(q: string, limit = 5): Promise<SearchResultDTO> {
  if (!q || q.trim().length < 2) {
    return { products: [], categories: [] };
  }

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        deletedAt: null,
        name: { contains: q },
      },
      select: { id: true, name: true, price: true, imageUrl: true },
      take: limit,
    }),
    prisma.category.findMany({
      where: {
        name: { contains: q },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: { select: { products: true } },
      },
      take: 3,
    }),
  ]);

  return {
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price.toFixed(2),
      imageUrl: p.imageUrl,
    })),
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      productCount: c._count.products,
    })),
  };
}

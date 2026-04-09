import { notFound } from "next/navigation";
import Link from "next/link";
import { listAll, getProductsBySlug } from "@/services/category.service";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;

  const categories = await listAll();
  const category = categories.find((c) => c.slug === slug);

  if (!category) {
    notFound();
  }

  const products = await getProductsBySlug(slug);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">{category.name}</h1>
      <p className="mt-1 text-sm text-gray-500">{products.length} products</p>

      {products.length === 0 ? (
        <p className="mt-8 text-gray-500">No products in this category yet.</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="group rounded-lg border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="aspect-square overflow-hidden bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
              <div className="p-4">
                <p className="font-medium text-gray-900 line-clamp-2">{product.name}</p>
                <p className="mt-1 text-sm font-semibold text-blue-600">${product.price}</p>
                {product.stock === 0 && (
                  <p className="mt-1 text-xs text-red-500">Out of stock</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

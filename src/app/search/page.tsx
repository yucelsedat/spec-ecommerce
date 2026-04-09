import Link from "next/link";
import { search } from "@/services/search.service";

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const results = query ? await search(query, 20) : { products: [], categories: [] };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">
        {query ? `Search results for "${query}"` : "Search"}
      </h1>

      {query && results.products.length === 0 && results.categories.length === 0 && (
        <p className="mt-6 text-gray-500">No results found for &ldquo;{query}&rdquo;.</p>
      )}

      {results.categories.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-gray-800">Categories</h2>
          <ul className="flex flex-wrap gap-2">
            {results.categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  {cat.name} ({cat.productCount})
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.products.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-gray-800">Products</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {results.products.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="rounded-lg border border-gray-200 bg-white p-4 hover:shadow-md transition-shadow"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="mb-3 h-40 w-full rounded object-cover"
                />
                <p className="font-medium text-gray-900">{product.name}</p>
                <p className="mt-1 text-sm text-gray-500">${product.price}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

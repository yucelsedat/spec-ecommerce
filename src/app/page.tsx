import { getActiveWithProducts } from "@/services/category.service";
import { CategoryCarousel } from "@/components/product/CategoryCarousel";

export const revalidate = 60;

export default async function CataloguePage() {
  const categories = await getActiveWithProducts();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Products</h1>

      {categories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-16 text-center text-gray-500">
          <p className="text-lg">No products available yet.</p>
          <p className="mt-1 text-sm">Check back soon!</p>
        </div>
      ) : (
        categories.map((category) => (
          <CategoryCarousel key={category.id} category={category} />
        ))
      )}
    </div>
  );
}

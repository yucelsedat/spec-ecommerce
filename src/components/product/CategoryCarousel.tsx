import { ProductCard } from "./ProductCard";
import type { CategoryWithProductsDTO } from "@/services/category.service";

interface CategoryCarouselProps {
  category: CategoryWithProductsDTO;
}

export function CategoryCarousel({ category }: CategoryCarouselProps) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-xl font-bold text-gray-900">{category.name}</h2>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {category.products.map((product) => (
          <div key={product.id} className="w-52 shrink-0">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

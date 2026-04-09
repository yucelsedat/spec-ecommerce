import Link from "next/link";
import Image from "next/image";
import { StockBadge } from "./StockBadge";
import type { ProductListItem } from "@/services/product.service";

interface ProductCardProps {
  product: ProductListItem;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Link
      href={`/products/${product.id}`}
      className="group block rounded-lg border border-gray-200 bg-white shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <div className="relative aspect-square overflow-hidden rounded-t-lg bg-gray-100">
        <Image
          src={product.imageUrl?.trim() ? product.imageUrl : "/placeholder-product.png"}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition group-hover:scale-105"
        />
      </div>

      <div className="p-4">
        <h2 className="mb-1 truncate text-sm font-medium text-gray-900 group-hover:text-blue-600">
          {product.name}
        </h2>

        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-gray-900">
            ${product.price}
          </span>
          <StockBadge stock={product.stock} />
        </div>
      </div>
    </Link>
  );
}

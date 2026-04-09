import { notFound } from "next/navigation";
import Image from "next/image";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { getById, ProductNotFoundError } from "@/services/product.service";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { StockBadge } from "@/components/product/StockBadge";
import { AddToCartButton } from "@/components/product/AddToCartButton";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;

  let product;
  try {
    product = await getById(id);
  } catch (err) {
    if (err instanceof ProductNotFoundError) notFound();
    throw err;
  }

  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  const isAuthenticated = !!session.user;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-100">
        <Image
          src={product.imageUrl?.trim() ? product.imageUrl : "/placeholder-product.png"}
          alt={product.name}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
          priority
        />
      </div>

      {/* Details */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-2xl font-bold text-gray-900">
              ${product.price}
            </span>
            <StockBadge stock={product.stock} />
          </div>
        </div>

        <p className="text-gray-600 leading-relaxed">{product.description}</p>

        <div className="mt-auto pt-4 border-t border-gray-200">
          <AddToCartButton
            productId={product.id}
            inStock={product.inStock}
            isAuthenticated={isAuthenticated}
          />
        </div>
      </div>
    </div>
  );
}

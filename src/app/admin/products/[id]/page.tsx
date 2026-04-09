"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ProductForm } from "@/components/product/ProductForm";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import type { ProductDetail } from "@/services/product.service";

// Protected by middleware — ADMIN only.
export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      try {
        const res = await fetch(`/api/products/${id}`);
        if (!res.ok) {
          setError("Product not found.");
          return;
        }
        const data = (await res.json()) as ProductDetail;
        setProduct(data);
      } catch {
        setError("Failed to load product.");
      } finally {
        setIsLoading(false);
      }
    }
    void loadProduct();
  }, [id]);

  async function handleDelete() {
    if (
      !confirm(
        "Are you sure you want to delete this product? This action cannot be undone."
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/admin/products");
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Failed to delete product.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner className="h-8 w-8" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link
          href="/admin/products"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Products
        </Link>
        <div
          className="mt-4 rounded-md bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error ?? "Product not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/admin/products"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to Products
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            Edit Product
          </h1>
        </div>
        <Button
          variant="danger"
          onClick={handleDelete}
          isLoading={isDeleting}
        >
          Delete Product
        </Button>
      </div>

      {error && (
        <div
          className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <ProductForm product={product} />
      </div>
    </div>
  );
}

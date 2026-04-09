import Link from "next/link";
import { ProductForm } from "@/components/product/ProductForm";

// Protected by middleware — ADMIN only.
export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link
          href="/admin/products"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Products
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">
          Create New Product
        </h1>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <ProductForm />
      </div>
    </div>
  );
}

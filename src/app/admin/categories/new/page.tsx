import Link from "next/link";
import { CategoryForm } from "@/components/admin/CategoryForm";

export default function NewCategoryPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link
          href="/admin/categories"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Categories
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">
          Create Category
        </h1>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <CategoryForm />
      </div>
    </div>
  );
}

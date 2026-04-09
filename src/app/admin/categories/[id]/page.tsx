"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import type { CategoryDetailDTO } from "@/services/category.service";

export default function EditCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [category, setCategory] = useState<CategoryDetailDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadCategory() {
      try {
        const res = await fetch(`/api/admin/categories/${id}`);
        if (!res.ok) {
          setError("Category not found.");
          return;
        }
        const data = (await res.json()) as CategoryDetailDTO;
        setCategory(data);
      } catch {
        setError("Failed to load category.");
      } finally {
        setIsLoading(false);
      }
    }
    void loadCategory();
  }, [id]);

  async function handleDelete() {
    if (
      !confirm(
        `Delete category "${category?.name}"? Products in this category will not be deleted.`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/admin/categories");
        router.refresh();
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Failed to delete category.");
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

  if (error || !category) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link
          href="/admin/categories"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Categories
        </Link>
        <div
          className="mt-4 rounded-md bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error ?? "Category not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/admin/categories"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to Categories
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            Edit Category
          </h1>
        </div>
        <Button variant="danger" onClick={handleDelete} isLoading={isDeleting}>
          Delete Category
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
        <CategoryForm category={category} />
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { ProductDetail } from "@/services/product.service";
import type { CategorySummaryDTO } from "@/services/category.service";

interface FieldErrors {
  name?: string[];
  description?: string[];
  price?: string[];
  imageUrl?: string[];
  stock?: string[];
}

interface ProductFormProps {
  /** If provided the form operates in edit mode. */
  product?: ProductDetail;
}

export function ProductForm({ product }: ProductFormProps) {
  const router = useRouter();
  const isEdit = !!product;

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [categories, setCategories] = useState<CategorySummaryDTO[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    product?.categories?.map((c) => c.id) ?? []
  );

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/admin/categories");
        if (res.ok) {
          const data = (await res.json()) as CategorySummaryDTO[];
          setCategories(data);
        }
      } catch {
        // Categories are optional; form still works without them
      }
    }
    void loadCategories();
  }, []);

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const body = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      price: formData.get("price") as string,
      imageUrl: formData.get("imageUrl") as string,
      stock: parseInt(formData.get("stock") as string, 10),
      categoryIds: selectedCategoryIds,
    };

    const url = isEdit
      ? `/api/products/${product.id}`
      : "/api/products";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data: unknown = await res.json();

      if (!res.ok) {
        const errorData = data as { errors?: { fieldErrors?: FieldErrors }; error?: string };
        if (errorData.errors?.fieldErrors) {
          setFieldErrors(errorData.errors.fieldErrors);
        } else {
          setFormError(errorData.error ?? "An error occurred. Please try again.");
        }
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      setFormError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError && (
        <div
          className="rounded-md bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {formError}
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700"
        >
          Product Name
        </label>
        <div className="mt-1">
          <Input
            id="name"
            name="name"
            type="text"
            defaultValue={product?.name}
            placeholder="e.g. Running Shoes"
            error={fieldErrors.name?.[0]}
            required
            maxLength={200}
          />
          <ErrorMessage message={fieldErrors.name?.[0]} />
        </div>
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700"
        >
          Description
        </label>
        <div className="mt-1">
          <textarea
            id="description"
            name="description"
            rows={4}
            defaultValue={product?.description}
            placeholder="Describe the product…"
            maxLength={2000}
            className={`block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              fieldErrors.description
                ? "border-red-500 focus:ring-red-500"
                : "border-gray-300"
            }`}
          />
          <ErrorMessage message={fieldErrors.description?.[0]} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="price"
            className="block text-sm font-medium text-gray-700"
          >
            Price (USD)
          </label>
          <div className="mt-1">
            <Input
              id="price"
              name="price"
              type="text"
              inputMode="decimal"
              defaultValue={product?.price}
              placeholder="0.00"
              error={fieldErrors.price?.[0]}
              required
              pattern="^\d+(\.\d{1,2})?$"
            />
            <ErrorMessage message={fieldErrors.price?.[0]} />
          </div>
        </div>

        <div>
          <label
            htmlFor="stock"
            className="block text-sm font-medium text-gray-700"
          >
            Stock Quantity
          </label>
          <div className="mt-1">
            <Input
              id="stock"
              name="stock"
              type="number"
              defaultValue={product?.stock}
              placeholder="0"
              min={0}
              step={1}
              error={fieldErrors.stock?.[0]}
              required
            />
            <ErrorMessage message={fieldErrors.stock?.[0]} />
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="imageUrl"
          className="block text-sm font-medium text-gray-700"
        >
          Image URL
        </label>
        <div className="mt-1">
          <Input
            id="imageUrl"
            name="imageUrl"
            type="url"
            defaultValue={product?.imageUrl}
            placeholder="https://example.com/product.jpg"
            error={fieldErrors.imageUrl?.[0]}
            required
          />
          <ErrorMessage message={fieldErrors.imageUrl?.[0]} />
        </div>
      </div>

      {categories.length > 0 && (
        <div>
          <p className="block text-sm font-medium text-gray-700">
            Categories{" "}
            <span className="text-xs text-gray-400">(optional)</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <label
                key={cat.id}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors ${
                  selectedCategoryIds.includes(cat.id)
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={selectedCategoryIds.includes(cat.id)}
                  onChange={() => toggleCategory(cat.id)}
                />
                {cat.name}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push("/admin/products")}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? "Save Changes" : "Create Product"}
        </Button>
      </div>
    </form>
  );
}
